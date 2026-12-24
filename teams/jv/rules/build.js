/* JV play builder (config builder: 'routes'). A play = formation + one route per player + a defense.
 *   offense: every route from data/routes.js, drawn from the player's spot ('in' = toward the middle,
 *            'out' = toward the sideline, or the play's left / right). Q drops to 6.5 yards
 *            (SHORTY: Q on the line, side snap, quick throw; a play's qbRoute replaces the drop).
 *            The ball goes to the Q, or down the play's `pitches` chain. S snaps, then runs his route.
 *   defense: data/defense.js, everyone `depth` yards off the ball. MAN = fixed man; zone = the first
 *            receiver who enters the zone (from the routes' timing), else he keeps dropping; R rushes the QB.
 *            play.cover[def] = offensive id or null, play.coverKind[def] = 'man' | 'zone' | 'rush'.
 * Also gives the quiz its wrong pictures (variants) and the route choices (routeChoices).
 */
(function (PB) {
  'use strict';
  const D = PB.data;
  const T = PB.team;
  const E = PB.engine;
  const K = E.kit;
  const { pt, sgn, dist } = K;
  const DEF = D.defense, TM = D.timing;

  const specOf = s => (typeof s === 'string' ? { r: s } : s);
  const len = pts => pts.reduce((a, p, i) => (i ? a + dist(pts[i - 1], p) : 0), 0);
  // Position along timed points at time u.
  function along(pts, u) {
    if (u <= pts[0].t) return pts[0];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (u <= b.t) { const k = b.t > a.t ? (u - a.t) / (b.t - a.t) : 1; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; }
    }
    return pts[pts.length - 1];
  }

  /* Route points from a spot. Returns { pts, branches?, stemEnd?, kind, handoff? } (branches start at the stem end). */
  function routeShape(p, spec) {
    const def = D.routes[spec.r];
    if (!def) throw new Error('unknown route ' + spec.r);
    const own = sgn(p.x) || 1;
    const s = spec.dir ? (spec.dir === 'left' ? -1 : 1) : def.side === 'in' ? -own : own;
    const at = q => pt(p.x + s * q.dx, p.y + q.dy, q.t);
    const pts = [pt(p.x, p.y)].concat(def.pts.map(at));
    const out = { pts, kind: def.kind || 'route', side: s };
    if (def.branches) {
      out.stemEnd = pts.length - 1;
      out.branches = def.branches.map(b => [pts[pts.length - 1]].concat(b.map(at)));
    }
    if (def.handoff !== undefined) out.handoff = def.handoff + 1;
    return out;
  }

  // Path with timing: the route starts at the snap and takes routeYards per whole play.
  function setRoute(play, id, shape) {
    const main = shape.branches ? shape.pts.concat(shape.branches[0].slice(1)) : shape.pts;
    const t1 = Math.min(1, TM.snap + len(main) / TM.routeYards);
    K.setPath(play, id, shape.kind, main, TM.snap, t1);
    const path = play.paths[id];
    if (shape.branches) { path.branches = shape.branches; path.stemEnd = shape.stemEnd; }
    return path;
  }

  // ---- Offense ----------------------------------------------------------------------------
  function placeOffense(play, form) {
    const P = {};
    Object.keys(form.players).forEach(id => {
      const f = form.players[id];
      P[id] = { id, group: id === T.qb ? 'back' : 'rec', x: f.x, y: f.y, x0: f.x, y0: f.y };
    });
    play.players = P;
    play.order = T.order.filter(id => P[id]);
    play.strength = 1;
  }

  function offense(play, entry) {
    const P = play.players, q = P[T.qb];
    const onLine = q.y > -1; // SHORTY: Q on the line, quick throw
    const qEnd = onLine ? pt(q.x, q.y + D.qb.quick.dy) : pt(q.x, D.qb.drop.y);
    Object.keys(entry.routes).forEach(id => {
      const spec = specOf(entry.routes[id]);
      const shape = routeShape(P[id], spec);
      const path = setRoute(play, id, shape);
      play.spec[id] = spec;
      K.assign(play, id, 'route.' + spec.r, { dirTo: '@dirTo.' + (shape.side < 0 ? 'left' : 'right') }, shape.kind === 'carry' ? 'carry' : 'route');
      if (shape.handoff) { // takes the ball from the Q here
        play.carrier = id;
        play.handoff = { id, t: path.pts[shape.handoff].t };
      }
    });
    const qPts = entry.qbRoute ? routeShape(q, specOf(entry.qbRoute)).pts : [pt(q.x, q.y), qEnd];
    K.setPath(play, T.qb, 'route', qPts, TM.snap, TM.qbDrop);
    K.assign(play, T.qb, entry.qb || 'qb.drop', null, 'qb');
    play.pre[T.center] = { key: entry.snap || 'asg.snap', params: null };
    play.qbEnd = qPts[qPts.length - 1];
    play.ball = [{ t: 0, who: T.center }].concat(entry.pitches
      ? entry.pitches.map((b, i) => ({ t: b.t, t0: i ? b.t - 0.05 : TM.snap, who: b.to }))
      : [{ t: TM.snap, who: T.qb }]);
    if (play.handoff) play.ball.push({ t: play.handoff.t, t0: play.handoff.t - 0.05, who: play.handoff.id });
  }

  // ---- Defense ----------------------------------------------------------------------------
  // First receiver (not the QB) whose path enters the zone: { id, t, at } or null.
  function firstInto(play, z) {
    let best = null;
    play.order.forEach(id => {
      if (id === T.qb || !play.paths[id]) return;
      const pts = play.paths[id].pts;
      for (let u = 0; u <= 1.0001; u += 0.01) {
        const p = along(pts, u);
        const k = Math.pow((p.x - z.x) / z.rx, 2) + Math.pow((p.y - z.y) / z.ry, 2);
        if (k <= 1) { if (!best || u < best.t) best = { id, t: u, at: p }; break; }
      }
    });
    return best;
  }

  function defense(play, name) {
    const set = DEF.sets[name];
    if (!set) throw new Error('unknown defense ' + name);
    const P = play.players, out = {}, y = DEF.depth;
    play.defenseName = name;
    play.cover = {}; play.coverKind = {}; play.zones = []; play.defPaths = {};
    // Alignment: man defenders on their man, the others on their spot; R moves if his spot is taken.
    DEF.order.forEach(id => {
      const d = set[id];
      let x = d.man ? P[d.man].x0 : d.x;
      if (d.rush) {
        const taken = xx => DEF.order.some(o => o !== id && out[o] && Math.abs(out[o].x - xx) < 2.2) ||
          DEF.order.some(o => o !== id && !out[o] && set[o] && !set[o].rush && Math.abs((set[o].man ? P[set[o].man].x0 : set[o].x) - xx) < 2.2);
        x = [d.x].concat(DEF.rushSpots).find(xx => !taken(xx));
      }
      out[id] = { id, kind: d.rush ? 'rush' : 'db', x, y, label: DEF.labels[id] };
    });
    play.defense = out;
    play.defOrder = DEF.order.slice();
    play.unblocked = [];

    DEF.order.forEach(id => {
      const d = set[id], me = out[id], start = pt(me.x, me.y, 0);
      if (d.man) {
        // Man: stays with his man (a step deeper), the whole play.
        const pts = [start].concat(play.paths[d.man].pts.slice(1).map(p => pt(p.x, Math.max(1, p.y + 1.2), p.t)));
        play.defPaths[id] = { kind: 'def', pts: E.timePath(pts) };
        play.cover[id] = d.man; play.coverKind[id] = 'man';
        K.assign(play, id, 'dasg.man', { who: d.man }, 'cover');
      } else if (d.rush) {
        const q = play.qbEnd;
        play.defPaths[id] = { kind: 'def', pts: E.timePath([start, pt(q.x + 0.8 * (sgn(me.x - q.x) || 1), q.y + 1.3, 0.6)]) };
        play.cover[id] = T.qb; play.coverKind[id] = 'rush';
        K.assign(play, id, 'dasg.rush', null, 'cover');
      } else {
        const z = DEF.zones[d.zone];
        play.zones.push({ id, x: z.x, y: z.y, rx: z.rx, ry: z.ry });
        const hit = firstInto(play, z);
        const center = pt(z.x, z.y, 0.3);
        const pts = [start, center];
        if (hit) pts.push(pt(hit.at.x, hit.at.y + 0.8, Math.min(1, Math.max(0.35, hit.t + 0.1))));
        else pts.push(pt(z.x, z.y + DEF.keepDropping, 1));
        play.defPaths[id] = { kind: 'def', pts: E.timePath(pts) };
        play.cover[id] = hit ? hit.id : null; play.coverKind[id] = 'zone';
        K.assign(play, id, hit ? 'dasg.zone' : 'dasg.zoneNone', { zone: '@zone.' + d.zone, who: hit ? hit.id : '' }, 'cover');
      }
    });
  }

  // ---- Build ------------------------------------------------------------------------------------
  function build(entry, opts) {
    const form = D.formations[entry.formation];
    if (!form) throw new Error('unknown formation ' + entry.formation);
    const play = {
      id: entry.id, extra: !!entry.extra, call: entry.call, entry, parsed: { formation: entry.formation },
      conceptType: 'pass', players: {}, order: [], motion: null, paths: {}, assign: {}, pre: {}, spec: {},
      ball: null, carrier: null, side: 0
    };
    placeOffense(play, form);
    offense(play, entry);
    defense(play, (opts && opts.defense) || T.defenses[0]);
    return play;
  }

  // ---- Quiz helpers ---------------------------------------------------------------------------------
  const sig = pts => pts.map(p => `${Math.round(p.x)},${Math.round(p.y)}`).join(';');
  // Other routes for this player (same direction rule as his own), each a different shape.
  function others(play, pos) {
    const spec = play.spec[pos], p = play.players[pos], mine = routeShape(p, spec);
    const seen = new Set([sig(mine.pts.concat(...(mine.branches || [])))]);
    const list = [];
    PB.util.shuffle(D.routeQuiz).forEach(r => {
      if (r === spec.r) return;
      const s2 = Object.assign({}, spec, { r });
      const sh = routeShape(p, s2), k = sig(sh.pts);
      if (seen.has(k)) return;
      seen.add(k);
      list.push({ spec: s2, shape: sh });
    });
    return list;
  }

  // "Which drawing is right?": the same play with this player's route changed (3 pictures).
  function variants(play, pos) {
    if (!play.spec[pos]) return null;
    const alt = others(play, pos).slice(0, 3).map(o => {
      const entry = Object.assign({}, play.entry, { routes: Object.assign({}, play.entry.routes, { [pos]: o.spec }) });
      return build(entry, { defense: play.defenseName });
    });
    return alt.length === 3 ? alt : null;
  }

  // "What's your route?": his route + 3 others, each { label, pts, branches?, stemEnd?, kind, ok }.
  function routeChoices(play, pos) {
    const spec = play.spec[pos];
    if (!spec) return null;
    const p = play.players[pos];
    const item = (s, sh, ok) => ({ label: PB.t('rname.' + s.r), pts: sh.pts, branches: sh.branches, stemEnd: sh.stemEnd, kind: sh.kind, ok });
    const list = [item(spec, routeShape(p, spec), true)];
    others(play, pos).slice(0, 3).forEach(o => list.push(item(o.spec, o.shape, false)));
    return list;
  }

  E.builders.routes = { build, variants, routeChoices };
})(window.PB = window.PB || {});
