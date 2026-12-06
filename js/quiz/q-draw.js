/* Quiz type "Draw your route" — grades the IDEA, not the exact path.
 * Routes:  start direction (±35°), break depth (±4 yd, if the route has a break),
 *          direction after the break (±40°). Length after the break / end point don't matter.
 * Blocks:  the drawing must get within 4 yards of the block point.
 * Motion:  the drawing must reach the motion's end side first, then the route is graded from there.
 * Linemen: block direction only (inside / outside / up / pull), drawn in the box view.
 * Option routes (path.branches): every branch is a right answer.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const START_TOL = 35, AFTER_TOL = 40, DEPTH_TOL = 4, BLOCK_TOL = 4;
  const BREAK_MIN = 35;          // a turn smaller than this is not a "break"
  const DRAWN_BREAK_MIN = 25;    // same, for the (rounder) finger drawing
  const EXTRA_BREAK = 45;        // a straight route drawn with a turn this big is wrong

  // Motion (if any) + post-snap path, as plain points.
  function correctPath(play, pos) {
    const pts = [];
    const push = p => { const l = pts[pts.length - 1]; if (!l || U.dist(l, p) > 0.01) pts.push({ x: p.x, y: p.y }); };
    const pl = play.players[pos];
    push({ x: pl.x0, y: pl.y0 });
    if (play.motion && play.motion.player === pos) play.motion.pts.forEach(push);
    if (play.paths[pos]) play.paths[pos].pts.forEach(push);
    return pts;
  }

  // ---- Geometry ----------------------------------------------------------------------
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const ang = v => Math.atan2(v.y, v.x) * 180 / Math.PI;
  const angDiff = (a, b) => { const d = Math.abs(ang(a) - ang(b)) % 360; return d > 180 ? 360 - d : d; };
  const len = pts => pts.reduce((s, p, i) => (i ? s + U.dist(pts[i - 1], p) : 0), 0);

  // Ramer–Douglas–Peucker: keep only the corners of a wobbly finger line.
  function simplify(pts, eps) {
    if (pts.length < 3) return pts.slice();
    const a = pts[0], b = pts[pts.length - 1];
    let best = -1, idx = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], L = U.dist(a, b);
      const d = L ? Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / L : U.dist(a, p);
      if (d > best) { best = d; idx = i; }
    }
    if (best <= eps) return [a, b];
    return simplify(pts.slice(0, idx + 1), eps).slice(0, -1).concat(simplify(pts.slice(idx), eps));
  }

  // Biggest direction change at an inner corner: { i, turn } or null.
  function breakOf(pts, min) {
    let out = null;
    for (let i = 1; i < pts.length - 1; i++) {
      const turn = angDiff(sub(pts[i], pts[i - 1]), sub(pts[i + 1], pts[i]));
      if (!out || turn > out.turn) out = { i, turn };
    }
    return out && out.turn >= (min || BREAK_MIN) ? out : null;
  }

  /* Direction word relative to the player: back toward the line / upfield / upfield and inside or outside
   * (diagonal) / inside / outside. A direction check fails only when the angle is off AND the words differ,
   * so a reason never reads "you went X, the route goes X". */
  function dirWord(v, outSign) {
    if (v.y < -0.5 * Math.abs(v.x)) return '@dirw.back';
    const side = v.x * outSign > 0 ? 'out' : 'in';
    if (v.y > 2.4 * Math.abs(v.x)) return '@dirw.up';                                 // within ~23° of straight up
    if (v.y > 0.45 * Math.abs(v.x)) return side === 'out' ? '@dirw.upOut' : '@dirw.upIn'; // diagonal
    return '@dirw.' + side;
  }

  const fail = (key, params) => ({ result: 'wrong', why: { key, params: params || null } });
  const yd = n => String(Math.round(n));

  /* Linemen: only the DIRECTION of the block counts: inside / outside / up / pull (behind the line).
   * A pull = goes back behind the line and travels sideways; otherwise the overall direction
   * (start -> end) must be within LINE_TOL of the right one. */
  const LINE_TOL = 40;
  const isPull = (pts, s) => Math.min.apply(null, pts.map(p => p.y)) < s.y - 0.8 &&
    Math.max.apply(null, pts.map(p => Math.abs(p.x - s.x))) > 1.5;
  function lineWord(v, s, pos, pull) {
    if (pull) return v.x < 0 ? '@dirw.pullLeft' : '@dirw.pullRight'; // a pull to the wrong side is a wrong pull
    if (Math.abs(v.x) <= 0.45 * v.y) return '@dirw.up';
    if (pos === PB.team.center || !s.x) return v.x < 0 ? '@dirw.left' : '@dirw.right';
    return v.x * Math.sign(s.x) > 0 ? '@dirw.out' : '@dirw.in';
  }
  function gradeLine(drawn, play, pos) {
    const pl = play.players[pos], s = { x: pl.x0, y: pl.y0 };
    const C = play.paths[pos].pts;
    if (len(drawn) < 0.8) return fail('why.short');
    const cp = isPull(C, s), dp = isPull(drawn, s);
    const cv = sub(C[C.length - 1], s), dv = sub(drawn[drawn.length - 1], s);
    const words = { mine: lineWord(dv, s, pos, dp), right: lineWord(cv, s, pos, cp) };
    if (cp !== dp) return fail('why.lineDir', words);
    if (cp) return Math.sign(cv.x) === Math.sign(dv.x) ? { result: 'correct' } : fail('why.lineDir', words);
    if (words.mine === words.right) return { result: 'correct' }; // same direction word: the idea is right
    return angDiff(cv, dv) <= LINE_TOL ? { result: 'correct' } : fail('why.lineDir', words);
  }

  /* Grade a drawing against the play. Returns { result: 'correct' | 'wrong', why }
   * An option route: right if it matches one of its branches (else the first branch's reason). */
  function grade(drawn, play, pos) {
    const path = play.paths[pos];
    if (path && path.branches) {
      const stem = path.pts.slice(0, path.stemEnd);
      let first = null;
      for (const b of path.branches) {
        const g = gradeOne(drawn, Object.assign({}, play, { paths: Object.assign({}, play.paths, { [pos]: Object.assign({}, path, { pts: stem.concat(b), branches: null }) }) }), pos);
        if (g.result === 'correct') return g;
        first = first || g;
      }
      return first;
    }
    return gradeOne(drawn, play, pos);
  }
  function gradeOne(drawn, play, pos) {
    if (PB.quiz.isLine(pos)) return gradeLine(drawn, play, pos);
    const pl = play.players[pos];
    const path = play.paths[pos];
    const isBlock = path && path.end === 'bar';
    if (!isBlock && len(drawn) < 1.5) return fail('why.short');
    let d = drawn;
    let start = { x: pl.x0, y: pl.y0 };

    // Motion first: the drawing must reach the motion's end spot (correct side), then the route.
    if (play.motion && play.motion.player === pos) {
      const M = { x: pl.x, y: pl.y };
      let k = 0;
      d.forEach((p, i) => { if (U.dist(p, M) < U.dist(d[k], M)) k = i; });
      const sideOk = Math.sign(d[k].x - start.x) === Math.sign(M.x - start.x) || Math.abs(M.x - start.x) < 1;
      if (!sideOk || U.dist(d[k], M) > 6) return fail('why.motion');
      d = [M].concat(d.slice(k + 1));
      start = M;
      if (!isBlock && len(d) < 1.5) return fail('why.short');
    }
    if (!path) return { result: 'correct' };

    // Blocks: get to the target area (a short block may be just a tap).
    if (isBlock) {
      const target = path.pts[path.pts.length - 1];
      const off = Math.min.apply(null, d.map(p => U.dist(p, target)));
      return off <= BLOCK_TOL ? { result: 'correct' } : fail('why.block', { d: yd(off) });
    }

    // Routes / carries: compare the shape.
    const outSign = Math.sign(start.x) || 1;
    const C = simplify(path.pts, 0.5), cb = breakOf(C);
    // Smooth the finger line, but never more than the route's own short parts (STOPS hook, COUNTER step).
    const keyLen = cb ? Math.min(U.dist(C[0], C[cb.i]), U.dist(C[cb.i], C[cb.i + 1])) : 3;
    // Finger corners are rounder than drawn routes: a smaller turn counts as a cut in the drawing.
    const Dd = simplify(d, Math.max(0.4, Math.min(1.2, keyLen * 0.4))), db = breakOf(Dd, DRAWN_BREAK_MIN);
    const cFirst = sub(cb ? C[cb.i] : C[C.length - 1], C[0]);
    const dFirst = sub(db ? Dd[db.i] : Dd[Dd.length - 1], Dd[0]);
    const sw = { mine: dirWord(dFirst, outSign), right: dirWord(cFirst, outSign) };
    if (angDiff(cFirst, dFirst) > START_TOL && sw.mine !== sw.right) {
      return fail('why.start', sw);
    }
    if (!cb) return db && db.turn > EXTRA_BREAK ? fail('why.extraBreak') : { result: 'correct' };
    if (!db) return fail('why.noBreak', { c: yd(C[cb.i].y) });
    if (Math.abs(Dd[db.i].y - C[cb.i].y) > DEPTH_TOL) return fail('why.depth', { d: yd(Dd[db.i].y), c: yd(C[cb.i].y) });
    const cAfter = sub(C[cb.i + 1], C[cb.i]);
    const dAfter = sub(Dd[Dd.length - 1], Dd[db.i]);
    const aw = { mine: dirWord(dAfter, outSign), right: dirWord(cAfter, outSign) };
    if (angDiff(cAfter, dAfter) > AFTER_TOL && aw.mine !== aw.right) {
      return fail('why.after', aw);
    }
    return { result: 'correct' };
  }

  function create() { return { drawn: null }; }

  function render(q, body, api) {
    const play = api.play;
    const pl = play.players[q.pos];
    const start = { x: pl.x0, y: pl.y0 };
    const correct = correctPath(play, q.pos);
    const path = play.paths[q.pos];

    body.innerHTML =
      `<div class="qz-side top"><p class="qz-prompt">${U.esc(t('quiz.draw.prompt', { pos: q.pos }))}</p>` +
      `<p class="qz-legend" hidden>${U.esc(t('quiz.draw.legend'))}</p>` +
      '<div class="draw-actions">' +
        `<button type="button" class="btn" data-d="clear">${U.esc(t('quiz.draw.clear'))}</button>` +
        `<button type="button" class="btn primary" data-d="check">${U.esc(t('quiz.draw.check'))}</button>` +
      '</div></div>' +
      '<div class="qz-main"><div class="field qz-field drawable"></div></div>';

    const el = body.querySelector('.qz-field');
    const field = new PB.Field(el);
    field.render(play, { showPaths: false, focus: q.pos, targets: false, view: PB.quiz.viewFor(q.pos), fill: true });

    const btnClear = body.querySelector('[data-d="clear"]');
    const btnCheck = body.querySelector('[data-d="check"]');
    const redraw = () => {
      field.clearOverlay();
      if (q.result) {
        if (path && path.branches) { // option: every branch is right
          const stem = path.pts.slice(0, path.stemEnd);
          path.branches.forEach(b => field.addOverlay(PB.Field.pathMarkup(stem.concat(b), 'route', 'arrow', 'ov-correct')));
        } else field.addOverlay(PB.Field.pathMarkup(correct, 'route', path && path.end === 'bar' ? 'bar' : 'arrow', 'ov-correct'));
      }
      if (q.drawn && q.drawn.length > 1) field.addOverlay(PB.Field.pathMarkup(q.drawn, 'route', 'arrow', 'ov-mine'));
      field.drawTargets(q.result ? q.pos : null); // reveal: ring the defender he blocks
      const done = !!q.result;
      btnClear.disabled = done || !q.drawn;
      btnCheck.disabled = done || !q.drawn || q.drawn.length < 2;
      body.querySelector('.draw-actions').hidden = done;
      body.querySelector('.qz-legend').hidden = !done;
    };

    // Drawing with pointer events (touch + mouse). touch-action:none in CSS stops page scroll.
    let drawing = false;
    el.addEventListener('pointerdown', e => {
      if (q.result) return;
      const p = field.toYards(e.clientX, e.clientY);
      if (!p) return;
      e.preventDefault();
      drawing = true;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      q.drawn = [start, p]; // always starts from your player
      redraw();
    });
    el.addEventListener('pointermove', e => {
      if (!drawing) return;
      e.preventDefault();
      const p = field.toYards(e.clientX, e.clientY);
      if (p && U.dist(q.drawn[q.drawn.length - 1], p) > 0.25) { q.drawn.push(p); redraw(); }
    });
    const end = () => { drawing = false; };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);

    btnClear.addEventListener('click', () => { q.drawn = null; redraw(); });
    btnCheck.addEventListener('click', () => {
      if (!q.drawn || q.result) return;
      const g = grade(q.drawn, play, q.pos);
      api.finish(g.result, g.result === 'wrong' ? g.why : null);
      redraw();
    });
    redraw();
  }

  PB.quiz.register('draw', { create, render, grade, correctPath });
})(window.PB = window.PB || {});
