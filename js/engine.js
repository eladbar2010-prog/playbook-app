/* Play engine core: call text -> full play (positions, motion, paths, assignments).
 * Pipeline: parse call -> place personnel in the formation (RT, mirrored for LT)
 *           -> apply motion -> concept rule (the team's rules/*.js) -> fake motion + safety fill.
 * Concept rules register in PB.engine.rules and use the helpers in PB.engine.kit.
 * Shared by every team: player ids, call words, field limits and speeds come from the team
 * config (PB.team) and the team's data (PB.data); nothing here names a team's players.
 */
(function (PB) {
  'use strict';
  const D = PB.data;
  const TEAM = PB.team;
  const CALL = TEAM.call || { sides: {} }; // call words: sides (RT/LT ...), the "near" word, default side

  const ORDER = TEAM.order;        // drawing order of the players
  const MAX_X = TEAM.engine.maxX;  // keep paths inside the sidelines
  const MIN_Y = TEAM.engine.minY, MAX_Y = TEAM.engine.maxY; // and inside the drawn field
  const MOTION_SPEED = TEAM.engine.motionSpeed; // yards per second for normal motion
  // Players who can go in motion: everyone but the quarterback and the linemen.
  const MOVERS = TEAM.positions.filter(id => id !== TEAM.qb && (TEAM.linemen || []).indexOf(id) < 0);

  // ---- Small helpers --------------------------------------------------------
  const sgn = v => (v > 0 ? 1 : v < 0 ? -1 : 0);
  const clampX = x => Math.max(-MAX_X, Math.min(MAX_X, x));
  const clampY = y => Math.max(MIN_Y, Math.min(MAX_Y, y));
  const pt = (x, y, t) => (t === undefined ? { x, y } : { x, y, t });
  const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const pathLength = pts => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);

  // The side word as drawn (+1, e.g. RT) or mirrored (-1, x -> -x), from the team's call words.
  const sideSign = side => CALL.sides[side] || 1;
  const mirrorSide = side => Object.keys(CALL.sides).find(k => CALL.sides[k] === -sideSign(side));

  /* Give every point a time t in [t0, t1]. Points that already have t keep it;
   * the others are spaced by distance so the player moves at an even speed. */
  function timePath(raw, t0, t1) {
    const out = [];
    raw.forEach(p => {
      const last = out[out.length - 1];
      if (last && dist(last, p) < 0.01) { if (p.t !== undefined) last.t = p.t; return; }
      out.push({ x: p.x, y: p.y, t: p.t });
    });
    if (out[0].t === undefined) out[0].t = t0 === undefined ? 0 : t0;
    const end = out[out.length - 1];
    if (end.t === undefined) end.t = t1 === undefined ? 1 : t1;
    for (let i = 0; i < out.length - 1;) {
      let j = i + 1;
      while (out[j].t === undefined) j++;
      let total = 0;
      for (let k = i; k < j; k++) total += dist(out[k], out[k + 1]);
      let acc = 0;
      for (let k = i + 1; k < j; k++) {
        acc += dist(out[k - 1], out[k]);
        out[k].t = out[i].t + (out[j].t - out[i].t) * (total ? acc / total : 0);
      }
      i = j;
    }
    return out;
  }

  // ---- Parser ---------------------------------------------------------------
  /* "GOAT LT Z BUS 21 ISO" ->
   * { formation:'GOAT', near:false, side:'LT', motion:{player:'Z',type:'BUS'}, number:'21', concept:'ISO' }
   * Motion may come before or after the number/concept. "48 X JET" -> concept JET (implied by 4x). */
  function parseCall(text) {
    const tokens = String(text).trim().toUpperCase().split(/\s+/);
    const r = { text, formation: null, near: false, side: CALL.defaultSide, motion: null, number: null, concept: null };
    const rest = [];
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (!r.formation && D.formations[tk]) r.formation = tk;
      else if (tk === CALL.near) r.near = true;
      else if (CALL.sides[tk]) r.side = tk;
      else if (MOVERS.indexOf(tk) >= 0 && D.motions[tokens[i + 1]]) { r.motion = { player: tk, type: tokens[i + 1] }; i++; }
      else if (/^\d{2,3}$/.test(tk)) r.number = tk;
      else rest.push(tk);
    }
    r.concept = rest.length ? rest.join(' ') : null;
    if (!r.concept && r.number && r.number.length === 2) r.concept = D.numbering.impliedConcept[r.number[0]] || null;
    return r;
  }

  // Inverse of parseCall: parts -> call text.
  function composeCall(c) {
    return [c.formation, c.near ? CALL.near : null, c.side,
      c.motion ? c.motion.player + ' ' + c.motion.type : null, c.number, c.concept]
      .filter(Boolean).join(' ');
  }

  // ---- Personnel + formation ---------------------------------------------------
  function placePlayers(play, form, pers) {
    const c = play.parsed, m = sideSign(c.side), B = D.base, P = {};
    const variant = (form.variants && form.variants[play.personnel]) || {};
    const spots = Object.assign({}, form.players, variant.players || {});
    const fSpot = { x: (c.near ? 1 : -1) * m * B.fSpot.x, y: B.fSpot.y }; // NEAR rule

    Object.keys(B.line).forEach(id => {
      P[id] = { id, group: 'line', x: B.line[id].x, y: B.line[id].y, attached: true };
    });
    // Backs with a fixed spot: 'always' ones (the QB) are on every play, the others with their personnel.
    const backs = B.backs;
    Object.keys(backs).forEach(id => {
      if (backs[id].always) P[id] = { id, group: 'back', x: backs[id].x, y: backs[id].y };
    });

    pers.players.forEach(id => {
      const f = spots[id];
      if (backs[id] && !backs[id].always) P[id] = { id, group: 'back', x: backs[id].x, y: backs[id].y };
      else if (id === B.fSpot.id || (f && f.fSpot)) P[id] = { id, group: 'back', fSpot: true, x: fSpot.x, y: fSpot.y };
      else if (!f) console.warn(`[engine] ${c.formation} has no spot for ${id}`);
      else P[id] = { id, group: 'rec', x: f.x * m, y: f.y, attached: !!f.attached, wing: !!f.wing };
    });
    Object.keys(spots).forEach(id => {
      if (!P[id]) console.warn(`[engine] ${id} is in ${c.formation} but not in ${play.personnel} personnel`);
    });

    play.strength = m;
    play.order = ORDER.filter(id => P[id]);
    play.order.forEach(id => { P[id].x0 = P[id].x; P[id].y0 = P[id].y; }); // pre-motion spot
    play.players = P;
  }

  // Outermost man on the line (lineman or attached end) on a side.
  function outermostOnLine(P, side, exclude) {
    let best = null;
    Object.values(P).forEach(p => {
      if (p.id === exclude || !p.attached || sgn(p.x) !== side) return;
      if (!best || Math.abs(p.x) > Math.abs(best.x)) best = p;
    });
    return best || { x: side * 4, y: -1 };
  }

  // ---- Motion (before the snap) ---------------------------------------------------
  function applyMotion(play) {
    const m = play.parsed.motion;
    if (!m) return;
    const def = D.motions[m.type], p = play.players[m.player];
    if (!def || !p) { console.warn(`[engine] motion ${m.player} ${m.type} skipped`); return; }

    const own = sgn(p.x) || 1;
    const side = def.end.side === 'other' ? -own : own;
    const end = def.end.anchor === 'end'
      ? pt(outermostOnLine(play.players, side, p.id).x + side * def.end.dx, def.end.y)
      : pt(side * def.end.dx, def.end.y);

    const pts = [pt(p.x, p.y)];
    if (def.path === 'deep') pts.push(pt(own * 3, def.deepY), pt(-own * 3, def.deepY));
    pts.push(end);

    play.motion = {
      player: m.player, type: m.type, kind: 'motion', end: 'none',
      pts: timePath(pts),
      duration: Math.max(1, pathLength(pts) / (MOTION_SPEED * def.speed))
    };
    p.x = end.x; p.y = end.y; // snap position: rules re-sort by alignment AFTER motion
    p.inBack = Math.abs(p.x) <= 5 && p.y <= -2.4; // ended in the backfield (BUS / JET / SUB)
    play.pre[m.player] = { key: 'asg.motion', params: { type: m.type, desc: '@motion.' + m.type } };
  }

  // ---- Defense (block targets) -------------------------------------------------------------
  // Default front from data/defense.js, mirrored for LT. Corners over the widest receiver (at the snap).
  function placeDefense(play) {
    const DEF = D.defense, m = play.strength, P = play.players;
    const out = {};
    DEF.order.forEach(id => {
      const d = DEF.players[id];
      let x = d.x * m;
      if (d.corner) {
        const side = d.corner * m;
        const wide = play.order.filter(k => P[k].group !== 'line' && sgn(P[k].x) === side && Math.abs(P[k].x) > 4.5);
        if (wide.length) x = wide.reduce((b, k) => (Math.abs(P[k].x) > Math.abs(b) ? P[k].x : b), 0);
      }
      out[id] = { id, kind: d.kind, x, y: d.y };
    });
    play.defense = out;
    play.defOrder = DEF.order.slice();
    play.unblocked = []; // [{ id, note }] defenders left alone on purpose
  }

  // ---- Kit: helpers shared by the concept rules -----------------------------------------
  const K = {
    D, sgn, pt, dist, clampX, outermostOnLine,

    // Path for a player. kind: route | block | carry | fake. end defaults to bar for blocks.
    setPath(play, id, kind, pts, t0, t1, end) {
      const safe = pts.map(p => ({ x: clampX(p.x), y: clampY(p.y), t: p.t }));
      play.paths[id] = { kind, end: end || (kind === 'block' ? 'bar' : 'arrow'), pts: timePath(safe, t0, t1) };
    },
    // cat = assignment category, used by the quiz: 'route' | 'block' | 'carry' | 'qb'
    assign(play, id, key, params, cat) { play.assign[id] = { key, params: params || null, cat }; },

    // TODO: real blocking rules come later. Every lineman / attached end blocks the man in front.
    genericBlock(play, id, cfg) {
      const p = play.players[id];
      K.setPath(play, id, 'block', [pt(p.x, p.y), pt(p.x, p.y + cfg.blockDepth)], 0, 0.25);
      K.assign(play, id, 'asg.block', null, 'block');
    },

    // Route from data/routes. s = play side (for 'cross' points and toward:'playSide'). opts.out overrides "outside".
    route(play, id, name, s, opts) {
      const def = D.routes[name], p = play.players[id];
      const out = (opts && opts.out) || (def.toward === 'playSide' && s) || sgn(p.x) || s;
      const pts = [pt(p.x, p.y)];
      // blockFirst: block for 1–2 seconds (a short bar is drawn there), then release into the route.
      if (def.blockFirst) pts.push(pt(p.x + out * 0.3, p.y + def.blockFirst.dy, def.blockFirst.t));
      def.pts.forEach(q => pts.push(pt(q.cross !== undefined ? s * q.cross : p.x + out * q.dx, q.y)));
      K.setPath(play, id, 'route', pts, 0, 1);
      if (def.blockFirst) play.paths[id].holdAt = 1;
      K.assign(play, id, 'route.' + name, null, 'route');
    },

    // Block toward a point (x, y).
    blockTo(play, id, to, key, params, t1, via) {
      const p = play.players[id];
      K.setPath(play, id, 'block', [pt(p.x, p.y)].concat(via || [], [to]), 0, t1 || 0.5);
      K.assign(play, id, key, params, 'block');
    },

    // The back on the F spot: F, or a receiver a formation variant puts there (fSpot).
    fBack(P) { return Object.keys(P).find(id => P[id].fSpot) || null; },

    // Receivers on a side (x * side > 0), outermost first. side 0 = all.
    receivers(play, side, filter) {
      const P = play.players;
      return play.order.filter(id => P[id].group === 'rec' && (!side || P[id].x * side > 0) && (!filter || filter(P[id])))
        .sort((a, b) => Math.abs(P[b].x) - Math.abs(P[a].x));
    },

    unassigned(play) { return play.order.filter(id => !play.assign[id]); }
  };

  const rules = {};

  // A motion marked fakeWithoutBall (JET) in a play where he doesn't get the ball is a fake:
  // he keeps running across.
  function jetFake(play) {
    const m = play.motion;
    if (!m || !D.motions[m.type].fakeWithoutBall || play.carrier === m.player) return;
    const p = play.players[m.player], across = -(sgn(p.x0) || 1);
    K.setPath(play, m.player, 'route', [pt(p.x, p.y), pt(across * 8, -3), pt(across * 13, 0)], 0, 0.5);
    K.assign(play, m.player, 'asg.jetFake', null, 'route');
  }

  // ---- Build -------------------------------------------------------------------------
  /* entry = { id, personnel, call, extra? } from data/calls.js */
  /* Team builders: a team whose plays are not written as calls (config.builder = name) registers
   * PB.engine.builders[name] = { build(entry, opts, kit), variants?(play, pos), routeChoices?(play, pos) }
   * in its rules files. opts = { defense } (the defense picked in the app / quiz). */
  const builders = {};
  const builder = () => (TEAM.builder ? builders[TEAM.builder] : null);

  function buildPlay(entry, opts) {
    const custom = builder();
    if (custom) return custom.build(entry, opts || {}, K);
    const parsed = parseCall(entry.call);
    const form = D.formations[parsed.formation];
    if (!form) throw new Error('unknown formation in "' + entry.call + '"');
    const conceptDef = D.concepts[parsed.concept];
    if (!conceptDef) throw new Error('unknown concept "' + parsed.concept + '"');
    if (!rules[conceptDef.rule]) throw new Error('no rule for ' + parsed.concept);

    const personnel = entry.personnel || form.personnel[0];
    if (!form.personnel.includes(personnel)) console.warn(`[engine] call ${entry.id}: ${parsed.formation} is not used with ${personnel}`);
    const pers = D.personnel[personnel];
    if (!pers) throw new Error('unknown personnel ' + personnel);

    const play = {
      id: entry.id, extra: !!entry.extra, call: entry.call, personnel, parsed,
      conceptType: conceptDef.type,
      players: {}, order: [], motion: null, paths: {}, assign: {}, pre: {}, ball: null, carrier: null,
      side: 0 // play side (-1 left, 1 right); set by the concept rule
    };
    placePlayers(play, form, pers);
    applyMotion(play);
    placeDefense(play);
    rules[conceptDef.rule](play, conceptDef, K);
    jetFake(play);
    K.unassigned(play).forEach(id => K.genericBlock(play, id, conceptDef)); // safety net
    // Offensive line by slot + block targets for everyone (the team's rules/line.js).
    if (PB.engine.blocking) PB.engine.blocking(play, parsed.concept, conceptDef);
    return play;
  }

  // Only the formation (personnel + call words), without a concept: { players, order, strength }.
  function formation(entry) {
    const parsed = parseCall(entry.call), form = D.formations[parsed.formation];
    const play = { parsed, personnel: entry.personnel };
    placePlayers(play, form, D.personnel[entry.personnel]);
    return play;
  }

  PB.engine = { formation, parseCall, composeCall, buildPlay, sideSign, mirrorSide, timePath, rules, kit: K, builders, builder,
    nearPlayer: () => D.base.fSpot.id }; // the back the "near" word moves
})(window.PB = window.PB || {});
