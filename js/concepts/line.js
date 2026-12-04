/* Blocking: offensive line jobs by SLOT (rules in js/data/ol-rules.js) + "who do I block" targets.
 * Runs after the concept rule (engine.buildPlay calls PB.engine.blocking):
 *   1. every block of a back / receiver / TE gets the nearest defender (data/defense.js) as target,
 *      and the path is aimed at him when he is close to where the block ends;
 *   2. the five linemen get their slot job, a target defender, and a drawing per block type;
 *   3. attached tight ends without a route copy the tackle next to them.
 * Every assignment with a target stores { target, then?, blockType? } for the box view and the quiz.
 */
(function (PB) {
  'use strict';
  const K = PB.engine.kit;
  const D = PB.data;
  const { pt, sgn, dist } = K;

  const LINE = ['LT', 'LG', 'C', 'RG', 'RT'];
  const STOP = 0.9;       // a block ends this far in front of the defender
  const AIM_MAX = 3.5;    // a back / receiver block is re-aimed only if a defender is this close to its end
  const TARGET_MAX = 7;   // ... and gets a target only if one is this close
  const ORDER = ['C', 'PST', 'PSG', 'BSG', 'BST']; // after doubles and pulls

  const slotsFor = s => (s > 0
    ? { PST: 'RT', PSG: 'RG', C: 'C', BSG: 'LG', BST: 'LT' }
    : { PST: 'LT', PSG: 'LG', C: 'C', BSG: 'RG', BST: 'RT' });
  const isLine = id => LINE.includes(id);

  // ---- Choosing defenders --------------------------------------------------------------
  function makeCtx(play, s) {
    return { play, s, taken: new Set(), left: new Set(play.unblocked.map(u => u.id)) };
  }
  const defList = (c, kind) => c.play.defOrder.map(id => c.play.defense[id]).filter(d => !kind || d.kind === kind);
  const isFree = (c, d) => !c.taken.has(d.id) && !c.left.has(d.id);
  // Nearest by lateral distance first (the line works side to side), depth second.
  function pick(c, kind, from, ok) {
    let best = null, bd = Infinity;
    defList(c, kind).forEach(d => {
      if (!isFree(c, d) || (ok && !ok(d))) return;
      const v = Math.abs(d.x - from.x) + 0.15 * Math.abs(d.y - from.y);
      if (v < bd) { bd = v; best = d; }
    });
    return best;
  }
  const dx = (d, l) => d.x - l.x;

  // One finder per block type: the defender this lineman takes (null = nobody fits).
  const FIND = {
    drive: (c, l) => pick(c, 'dl', l, d => Math.abs(dx(d, l)) <= 2.5) || pick(c, 'lb', l, d => Math.abs(dx(d, l)) <= 4),
    down: (c, l) => pick(c, 'dl', l, d => dx(d, l) * -c.s >= -0.5 && Math.abs(dx(d, l)) <= 4) ||
                    pick(c, 'lb', l, d => dx(d, l) * -c.s >= -0.5 && Math.abs(dx(d, l)) <= 5),
    // The man on his play-side shoulder; a back-side man only a little inside him; then a linebacker.
    reach: (c, l) => pick(c, 'dl', l, d => dx(d, l) * c.s >= -1 && Math.abs(dx(d, l)) <= 4) ||
                     pick(c, 'dl', l, d => dx(d, l) * c.s >= -2 && Math.abs(dx(d, l)) <= 4) ||
                     pick(c, 'lb', l, d => dx(d, l) * c.s >= -1.5 && Math.abs(dx(d, l)) <= 5),
    seal: (c, l) => pick(c, 'dl', l, d => Math.abs(dx(d, l)) <= 3) || pick(c, 'lb', l, d => Math.abs(dx(d, l)) <= 4),
    climb: (c, l) => pick(c, 'lb', l, d => Math.abs(dx(d, l)) <= 5),
    slide: (c, l) => pick(c, 'dl', l, d => dx(d, l) * c.s >= -0.5 && dx(d, l) * c.s <= 2.6) ||
                     pick(c, 'lb', l, d => dx(d, l) * c.s >= -1.5 && dx(d, l) * c.s <= 3.5)
  };
  /* Never leave a blocker without a man: his type, then "the man in front" (drive), then anyone close.
   * Returns [defender, the block type actually used]. */
  function findWithFallback(c, type, l) {
    const own = FIND[type] && FIND[type](c, l);
    if (own) return [own, type];
    const drive = FIND.drive(c, l);
    if (drive) return [drive, 'drive'];
    const any = pick(c, null, l, d => d.kind !== 'db') ||
      defList(c).filter(d => !c.left.has(d.id) && d.kind !== 'db')
        .sort((a, b) => Math.abs(a.x - l.x) - Math.abs(b.x - l.x))[0];
    return [any, type === 'climb' && any.kind === 'dl' ? 'drive' : type];
  }
  const holeX = c => (c.play.hole ? c.play.hole.x : c.s * 3);
  const PULL_TO = {
    trap: c => defList(c, 'dl').filter(d => isFree(c, d) && d.x * c.s > 0).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0],
    holeLB: c => pick(c, 'lb', { x: holeX(c), y: 5 }),
    playEnd: c => playEnd(c),
    lead: c => defList(c, 'lb').filter(d => isFree(c, d) && d.x * c.s > 0).sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0]
  };
  function playEnd(c) {
    return defList(c, 'dl').filter(d => d.x * c.s > 0).sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0] || null;
  }

  // ---- Drawing ---------------------------------------------------------------------------
  const near = (from, t, k) => {
    const d = dist(from, t) || 1;
    return pt(t.x - (t.x - from.x) / d * k, t.y - (t.y - from.y) / d * k);
  };
  function draw(play, id, type, t, s, extra) {
    const l = play.players[id], L = pt(l.x, l.y);
    let pts, t1 = 0.35;
    if (type === 'reach') pts = [L, pt(l.x + s * 1, l.y + 0.2), pt(t.x + s * 0.7, t.y - 0.7)];
    else if (type === 'seal') pts = [L, pt(l.x + s * 0.7, l.y + 0.5), pt(t.x + s * 0.8, t.y - 0.3)];
    else if (type === 'climb') { pts = [L, pt(l.x + (t.x - l.x) * 0.3, 1.5), near(pt(l.x, 1.5), t, STOP)]; t1 = 0.55; }
    else if (type === 'slide') { pts = [L, pt(l.x + s * 1, l.y - 1)]; t1 = 0.3; }
    else if (type === 'double') {
      const side = sgn(l.x - t.x) || 1;
      pts = [L, pt(t.x + side * 0.8, t.y - 0.8, extra.then ? 0.3 : undefined)];
      if (extra.then) { pts.push(near(pts[1], extra.then, STOP)); t1 = 0.7; }
    } else if (type === 'pull') {
      const ax = extra.ax;
      pts = [L, pt(l.x, -2.2), pt(ax, -2.2), pt(t.x - s * 0.9, t.y - 0.6)];
      t1 = 0.6;
    } else pts = [L, near(L, t, STOP)]; // drive, down
    K.setPath(play, id, 'block', pts, 0, t1);
  }

  function give(play, id, type, t, s, params, extra) {
    extra = extra || {};
    draw(play, id, type, t, s, extra);
    const key = type === 'pull' ? 'ol.pull.' + extra.to : type === 'double' ? (extra.then ? 'ol.double' : 'ol.doubleStay') : 'ol.' + type;
    K.assign(play, id, key, Object.assign({ def: t.id }, params), 'block');
    Object.assign(play.assign[id], { target: t.id, blockType: type, then: extra.then ? extra.then.id : undefined });
  }

  /* ---- 1. Backs, receivers, tight ends with a block: aim at the closest defender ----------------
   * Before the line: lead, kick-out, stalk, crack ... (the line works around them).
   * After the line (late): pass protection and edge blocks of the backs take whoever is left.
   * Wide receivers block defensive backs / linebackers, never a down lineman. */
  const LATE = ['asg.protect', 'asg.edgeSprint', 'asg.edgePlay'];
  function aimOthers(play, c, late) {
    play.order.forEach(id => {
      const a = play.assign[id], path = play.paths[id], p = play.players[id];
      if (isLine(id) || !a || a.cat !== 'block' || !path || path.end !== 'bar' || a.key === 'asg.block') return;
      if (LATE.includes(a.key) !== !!late) return;
      const wide = p.group === 'rec' && !p.attached;
      const end = path.pts[path.pts.length - 1], max = wide ? 10 : TARGET_MAX;
      const closest = ok => {
        let b = null, v0 = Infinity;
        defList(c).forEach(d => { const v = dist(end, d); if (ok(d) && v < v0 && v <= max) { v0 = v; b = d; } });
        return b && { d: b, v: v0 };
      };
      // Late blocks (pass protection, edge) take a defender nobody else has, if one is close enough.
      const hit = (late && closest(d => isFree(c, d) && d.kind !== 'db')) || closest(d => !(wide && d.kind === 'dl'));
      if (!hit) return;
      const best = hit.d, bd = hit.v;
      a.target = best.id;
      if (path.kind !== 'block' || bd > AIM_MAX) return; // a fake / a far block keeps its drawing
      if (best.kind !== 'db') c.taken.add(best.id);
      const prev = path.pts[path.pts.length - 2];
      path.pts[path.pts.length - 1] = Object.assign(near(prev, best, STOP), { t: end.t });
    });
  }

  // ---- 2. The line --------------------------------------------------------------------------
  function lineJobs(play, rules, c) {
    const s = c.s, S = slotsFor(s), P = play.players;
    const at = slot => P[S[slot]];
    if (rules.leave === 'playEnd') {
      const e = playEnd(c);
      if (e && !c.left.has(e.id)) { c.left.add(e.id); play.unblocked.push({ id: e.id, note: 'def.leftKick' }); }
    }
    const done = new Set();
    // Double teams first: both on the same DL, the climber then takes a linebacker.
    Object.keys(S).forEach(slot => {
      const r = rules[slot];
      if (!r || r.type !== 'double' || done.has(slot) || !r.climb) return;
      const mate = r.mate, a = at(slot), b = at(mate);
      const mid = pt((a.x + b.x) / 2, 1);
      const dl = pick(c, 'dl', mid, d => Math.abs(d.x - mid.x) <= 3.5);
      if (!dl) return; // nobody to double: each falls back below
      c.taken.add(dl.id);
      const lb = r.climb === 'playLB' ? pick(c, 'lb', { x: holeX(c), y: 5 }) : pick(c, 'lb', a);
      if (lb) c.taken.add(lb.id);
      give(play, S[slot], 'double', dl, s, { mate: S[mate], lb: lb ? lb.id : '' }, { then: lb });
      give(play, S[mate], 'double', dl, s, { mate: S[slot] }, {});
      done.add(slot); done.add(mate);
    });
    // Pulls next.
    Object.keys(S).forEach(slot => {
      const r = rules[slot];
      if (!r || r.type !== 'pull' || done.has(slot)) return;
      const t = PULL_TO[r.to](c) || findWithFallback(c, 'drive', at(slot))[0];
      c.taken.add(t.id);
      const pst = at('PST');
      const ax = { trap: t.x - s * 1.2, holeLB: holeX(c), playEnd: t.x - s * 1.8, lead: pst.x + s * 3 }[r.to];
      give(play, S[slot], 'pull', t, s, { hole: play.hole ? play.hole.n : '' }, { to: r.to, ax });
      done.add(slot);
    });
    // Everyone else, center first.
    ORDER.forEach(slot => {
      const r = rules[slot];
      if (!r || done.has(slot)) return;
      const l = at(slot);
      let type = r.type === 'double' || r.type === 'pull' ? 'drive' : r.type;
      let t = r.of ? pick(c, 'dl', at(r.of), d => Math.abs(d.x - at(r.of).x) <= 3.5) : null;
      if (!t) [t, type] = findWithFallback(c, type, l);
      c.taken.add(t.id);
      give(play, S[slot], type, t, s, { dirTo: '@dirTo.' + (s < 0 ? 'left' : 'right') });
      done.add(slot);
    });
    return S;
  }

  // ---- 3. Attached tight ends without a route: same block as the tackle next to them -------------
  function tightEnds(play, c, S) {
    const P = play.players;
    play.order.forEach(id => {
      const p = P[id], a = play.assign[id];
      if (isLine(id) || !p.attached || !a || a.key !== 'asg.block') return;
      const tackle = play.assign[sgn(p.x) === c.s ? S.PST : S.BST];
      let type = tackle && tackle.blockType;
      if (!type || type === 'double' || type === 'pull') type = 'drive';
      // His own man, else the man in front of him; if nobody is left near him, help the tackle on his man.
      let t = FIND[type](c, p);
      if (!t && (t = FIND.drive(c, p))) type = 'drive';
      if (!t && tackle && play.defense[tackle.target] && Math.abs(play.defense[tackle.target].x - p.x) <= 4.5) {
        t = play.defense[tackle.target];
        if (type === 'climb' && t.kind === 'dl') type = 'drive';
      }
      if (!t) [t, type] = findWithFallback(c, type, p);
      c.taken.add(t.id);
      give(play, id, type, t, c.s, { dirTo: '@dirTo.' + (c.s < 0 ? 'left' : 'right') });
    });
  }

  function blocking(play, conceptName) {
    const all = D.olRules, rules = all.concepts[conceptName];
    if (!rules) return;
    const slide = Object.keys(rules).some(k => rules[k] && rules[k].type === 'slide');
    let s = play.side || play.strength;
    if (slide) s = all.slideToward === 'away' ? -play.strength : play.strength;
    play.olSide = s;
    const c = makeCtx(play, s);
    aimOthers(play, c, false);
    const S = lineJobs(play, rules, c);
    tightEnds(play, c, S);
    aimOthers(play, c, true);
  }

  PB.engine.blocking = blocking;
  PB.line = { LINE, isLine, slotsFor };
})(window.PB = window.PB || {});
