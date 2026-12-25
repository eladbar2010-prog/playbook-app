/* Builds one defense: call (front + stunt + blitz + cover) against an offensive look.
 * Data: data/defense-book.js. Result = a play object js/field.js can draw (players, defense, zones, defPaths),
 * plus jobs[id] = { all } | { run?, pass } (texts), trips, blitzOff, cover.
 * Registered as PB.engine.defenseBook, used by js/defense.js and js/defense-quiz.js.
 */
(function (PB) {
  'use strict';
  const B = PB.data.defenseBook;
  const E = PB.engine, K = E.kit;
  const byId = (list, id) => list.find(x => x.id === id);

  /* Offensive plays this defense has a drawing for: call -> { look, side }, or null (formations without one). */
  function lookFor(play) {
    const look = play.parsed && B.looks.find(l => l.id === play.parsed.formation && l.personnel === play.personnel);
    return look && !play.parsed.near ? { look: look.id, side: play.parsed.side, trips: !!look.trips } : null;
  }

  /* The offensive play on top of this defense. Its blocks are written against the offense's own front, so each
   * block moves with its target to the nearest defender here (drawing only). */
  function withOffense(result, play) {
    const D = result.defense, paths = {};
    Object.keys(play.paths).forEach(id => {
      const p = play.paths[id], a = play.assign[id] || {}, old = p.kind === 'block' && play.defense[a.then || a.target];
      paths[id] = p;
      if (!old) return;
      const near = Object.values(D).reduce((b, d) => (K.dist(d, old) < K.dist(b, old) ? d : b));
      const pts = p.pts.slice(), e = pts[pts.length - 1];
      pts[pts.length - 1] = Object.assign({}, e, { x: e.x + near.x - old.x, y: e.y + near.y - old.y });
      paths[id] = Object.assign({}, p, { pts });
    });
    return Object.assign(result, { players: play.players, order: play.order, paths, motion: play.motion, ball: play.ball, carrier: play.carrier, offense: play.call });
  }

  /* opts.raw: ignore the trips rule (the quiz uses it for wrong answers).
   * opts.play: an offensive play (engine.buildPlay) to show against this defense; lookId / side = lookFor(play). */
  function build(callId, lookId, side, opts) {
    const call = byId(B.calls, callId), look = byId(B.looks, lookId);
    const form = E.formation({ personnel: look.personnel, call: look.id + ' ' + side });
    const k = E.sideSign(side) * look.strong;           // +1: strong side on the right
    const trips = !!look.trips && !(opts && opts.raw);
    const cover = trips ? 'STUBBY' : call.cover;
    const blitz = trips ? null : call.blitz || null;
    const front = B.fronts[call.front], stunt = B.stunts[call.stunt] || {};
    const P = form.players;

    const ends = { 'end+': k > 0 ? 'LE' : 'RE', 'end-': k > 0 ? 'RE' : 'LE' };
    const cornerOf = s => (s > 0 ? 'LC' : 'RC');
    const edge = look.swap ? 'S' : 'J', inside = look.swap ? 'J' : 'S'; // strong side linebackers
    const sideWord = s => (s * k > 0 ? '@dside.strong' : '@dside.weak');
    const screen = s => (s > 0 ? '@dscreen.right' : '@dscreen.left');
    const where = s => ({ side: sideWord(s), screen: screen(s) });

    const D = {}, paths = {}, zones = [], jobs = {};
    const put = (id, x, y) => { D[id] = { id, kind: B.kinds[id], label: B.labels[id] || id, x, y }; };
    const path = (id, pts, t0, t1, end) => { paths[id] = { pts: E.timePath([K.pt(D[id].x, D[id].y)].concat(pts), t0, t1), end: end || 'arrow' }; };
    const gap = g => ({ s: g[0] === '+' ? k : -k, name: g[1] });
    const gapText = g => Object.assign({ gap: '@gap.' + (gap(g).name === 'D' ? 'EDGE' : gap(g).name) }, where(gap(g).s));
    const gapPoint = (g, y) => K.pt(gap(g).s * B.gapX[gap(g).name], y);

    // ---- Alignment
    Object.keys(front.align).forEach(r => put(ends[r] || r, front.align[r] * k, 1));
    Object.keys(look.align).forEach(id => put(id, look.align[id][0] * k, look.align[id][1]));
    const recs = s => K.receivers(form, s);             // outermost first
    [-1, 1].forEach(s => {
      const wide = P[recs(s)[0]];
      const tight = wide.attached || wide.wing;
      put(cornerOf(s), wide.x + (tight ? s * B.tightCorner.x : 0), tight ? B.tightCorner.y : look.corner);
    });

    // ---- Line: gap, or the stunt
    const taken = [];
    Object.keys(front.gaps).forEach(r => {
      const id = ends[r] || r, st = stunt[r], g = st ? st.gap : front.gaps[r];
      taken.push(g);
      path(id, (st && st.via || []).map(p => K.pt(p[0] * k, p[1])).concat(gapPoint(g, -2.5)), st && st.delay ? 0.08 : 0, st && st.delay ? 0.5 : 0.32);
      jobs[id] = { all: { key: st ? st.key : 'dj.gap', params: gapText(g) } };
    });

    // ---- Linebackers: the free inside gap on their side; the outside ones keep the edge
    const free = sign => ['A', 'B', 'C'].map(n => sign + n).filter(g => taken.indexOf(g) < 0);
    const lbGap = { [edge]: '+D', W: '-D' };
    [[inside, '+'], ['M', '-']].forEach(([id, sign]) => {
      const f = free(sign);
      if (f.length !== 1) throw new Error(callId + ': free gaps on ' + sign + ': ' + f.join(','));
      lbGap[id] = f[0];
    });
    const runJob = id => (gap(lbGap[id]).name === 'D'
      ? { key: 'dr.edge', params: where(gap(lbGap[id]).s) } : { key: 'dr.gap', params: gapText(lbGap[id]) });
    const pass = (id, key, params, run) => { jobs[id] = Object.assign(run === false ? {} : { run: runJob(id) }, { pass: { key, params: params || null } }); };

    if (blitz) {
      path(blitz, [gapPoint(lbGap[blitz], 1.2), gapPoint(lbGap[blitz], -3)], 0, 0.4);
      jobs[blitz] = { all: { key: 'dj.blitz', params: gapText(lbGap[blitz]) } };
    }

    // ---- Cover
    const zone = (id, name, s) => {
      const z = B.zones[name];
      zones.push({ id, x: z.x * s, y: z.y, rx: z.rx, ry: z.ry });
      path(id, [K.pt(z.x * s, z.y)], 0, 0.6);
    };
    // Man: he goes to his man (for a back: up to the line, he comes to him).
    // With a play on the field: to where his man is at the snap (after motion), never past the line.
    const man = (id, who, cushion) => {
      const o = opts && opts.play ? opts.play.players[who] : P[who], d = D[id];
      const to = o.group === 'back' ? K.pt(d.x * 0.6, 1.8) : (() => {
        const L = K.dist(d, o), f = Math.max(0.15, (L - (cushion || 2.6)) / L);
        return K.pt(d.x + (o.x - d.x) * f, Math.max(1.2, d.y + (o.y - d.y) * f));
      })();
      path(id, [to], 0, 0.4);
    };

    if (cover === 'C3') {
      [-1, 1].forEach(s => {
        const c = cornerOf(s);
        zone(c, 'deepSide', s);
        pass(c, 'dp.deepThird', where(s), false);
      });
      zone('FS', 'deepMid', 1);
      pass('FS', 'dp.deepMiddle', null, false);
      zone(edge, 'flat', k); pass(edge, 'dp.flat', where(k));
      zone('W', 'flat', -k); pass('W', 'dp.flat', where(-k));
      // Two inside linebackers share the hooks; when one blitzes, the other has the whole middle.
      [[inside, k], ['M', -k]].forEach(([id, s]) => {
        if (id === blitz) return;
        const alone = blitz === inside || blitz === 'M';
        zone(id, alone ? 'middle' : 'hook', s);
        if (alone) pass(id, 'dp.middle'); else pass(id, 'dp.hook', where(s));
      });
    } else if (cover === 'C1') {
      [[k, ['', 'J']], [-k, ['', 'W']]].forEach(([s, ids]) => {
        ids[0] = cornerOf(s);
        ids.forEach((id, i) => {
          const who = recs(s)[i];
          if (!who) return; // only with opts.raw: trips have one receiver on the weak side
          man(id, who);
          pass(id, 'dp.man', { who }, i > 0);
        });
      });
      man('M', 'T'); pass('M', 'dp.manT');
      zone('FS', 'deepMid', 1); pass('FS', 'dp.free', null, false);
      if (blitz !== 'S') throw new Error(callId + ': COVER 1 without the S blitz is not in the drawings');
    } else { // STUBBY, against trips
      const r = recs(k), lone = recs(-k)[0];
      man(cornerOf(k), r[0]); pass(cornerOf(k), 'dp.man', { who: r[0] }, false);
      man(cornerOf(-k), lone); pass(cornerOf(-k), 'dp.man', { who: lone }, false);
      man('J', r[1]); pass('J', 'dp.stubbyJ', { two: r[1], three: r[2] }, false);
      man('FS', r[2], 8); pass('FS', 'dp.stubbyFS', { two: r[1], three: r[2] }, false);
      path('S', [K.pt(k * 4.5, 6)], 0, 0.4); pass('S', 'dp.stubbyS');
      man('M', 'T'); pass('M', 'dp.manT');
      path('W', [K.pt(-k * 5, 7), K.pt(-k * 4, 13)], 0, 0.9);
      pass('W', 'dp.stubbyW', null, false);
    }

    const result = {
      id: callId, call: call.text, look: look.id, side, strong: k, trips, cover, blitz, blitzOff: trips && !!call.blitz,
      players: P, order: form.order, paths: {}, assign: {}, pre: {}, motion: null, ball: null,
      defense: D, defOrder: B.order.slice(), unblocked: [], zones, defPaths: paths, jobs
    };
    return opts && opts.play ? withOffense(result, opts.play) : result;
  }

  E.defenseBook = {
    calls: B.calls, looks: B.looks, covers: B.covers, lookFor, positions: B.order,
    label: id => B.labels[id] || id,
    kind: id => B.kinds[id],
    isBox: id => B.box.indexOf(id) >= 0,
    build
  };
})(window.PB = window.PB || {});
