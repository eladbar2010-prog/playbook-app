/* Builds one defense: { front, stunt, blitz, cover } ('' = none) against an offensive look.
 * Data: data/defense-book.js. Result = a play object js/field.js can draw (players, defense, zones, defPaths),
 * plus jobs[id] = { all } | { run?, pass } (texts), trips, blitzOff, cover.
 * Without a cover only the box plays: gaps for the line and the linebackers, nothing for the secondary.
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
  function build(set, lookId, side, opts) {
    const look = byId(B.looks, lookId);
    const form = E.formation({ personnel: look.personnel, call: look.id + ' ' + side });
    const k = E.sideSign(side) * look.strong;           // +1: strong side on the right
    const trips = !!look.trips && !(opts && opts.raw);
    const cover = trips && set.cover ? 'STUBBY' : set.cover;
    const front = byId(B.fronts, set.front), stunt = (byId(B.stunts, set.stunt) || {}).moves || {};
    const blitz = !trips && set.blitz ? byId(B.blitzes, set.blitz).who : [];
    const P = form.players;

    const cornerOf = s => (s > 0 ? 'LC' : 'RC');
    const edge = look.swap ? 'S' : 'J', inside = look.swap ? 'J' : 'S'; // strong side linebackers
    const sideWord = s => (s * k > 0 ? '@dside.strong' : '@dside.weak');
    const screen = s => (s > 0 ? '@dscreen.right' : '@dscreen.left');
    const where = s => ({ side: sideWord(s), screen: screen(s) });
    const label = id => B.labels[id] || id;

    const D = {}, paths = {}, zones = [], jobs = {};
    const put = (id, x, y) => { D[id] = { id, kind: B.kinds[id], label: label(id), x, y }; };
    const path = (id, pts, t0, t1, end) => { paths[id] = { pts: E.timePath([K.pt(D[id].x, D[id].y)].concat(pts), t0, t1), end: end || 'arrow' }; };
    const gap = g => ({ s: g[0] === '+' ? k : -k, name: g.slice(1) });
    const gapText = g => Object.assign({ gap: '@gap.' + (gap(g).name === 'D' ? 'EDGE' : gap(g).name) }, where(gap(g).s));
    const gapPoint = (g, y) => K.pt(gap(g).s * (B.gapX[gap(g).name] || 2), y); // 'AB' = on the guard

    // ---- Alignment
    Object.keys(front.align).forEach(id => put(id, front.align[id] * k, 1));
    Object.keys(look.align).forEach(id => put(id, look.align[id][0] * k, look.align[id][1]));
    const recs = s => K.receivers(form, s);             // outermost first
    [-1, 1].forEach(s => {
      const wide = P[recs(s)[0]];
      const tight = wide.attached || wide.wing;
      put(cornerOf(s), wide.x + (tight ? s * B.tightCorner.x : 0), tight ? B.tightCorner.y : look.corner);
    });

    // ---- Line: gap, or the stunt
    const taken = [], twoGap = {};
    Object.keys(front.gaps).forEach(id => {
      const move = stunt[id], st = move && look.trips && move.trips || move, g = st ? st.gap : front.gaps[id], two = gap(g).name === 'AB';
      taken.push(g);
      if (two) twoGap[g[0]] = id;
      path(id, (st && st.via || []).map(p => K.pt(p[0] * k, p[1])).concat(gapPoint(g, two ? 0 : -3.4)), st && st.delay ? 0.08 : 0, st && st.delay ? 0.5 : 0.32);
      jobs[id] = { all: { key: st ? st.key : two ? 'dj.two' : 'dj.gap',
        params: Object.assign(st && st.mate ? { mate: label(st.mate) } : {}, gapText(g)) } };
    });

    // ---- Linebackers: the gaps the line leaves open, from the strong side to the weak side
    const slots = sign => (twoGap[sign] ? ['D', 'C', 'AB'] : ['D', 'C', 'B', 'A']).map(n => sign + n);
    const free = slots('+').concat(slots('-').reverse()).filter(g => gap(g).name === 'AB' || taken.indexOf(g) < 0);
    const lbs = [edge, inside, 'M', 'W'], lbGap = {};
    if (free.length !== lbs.length) throw new Error('open gaps: ' + free.join(','));
    lbs.forEach((id, i) => { lbGap[id] = free[i]; });
    const runJob = id => {
      const g = lbGap[id], n = gap(g).name;
      return n === 'D' ? { key: 'dr.edge', params: where(gap(g).s) }
        : n === 'AB' ? { key: 'dr.two', params: Object.assign({ mate: label(twoGap[g[0]]) }, where(gap(g).s)) }
          : { key: 'dr.gap', params: gapText(g) };
    };
    const pass = (id, key, params, run) => { jobs[id] = Object.assign(run === false ? {} : { run: runJob(id) }, { pass: { key, params: params || null } }); };

    blitz.forEach(id => {
      const g = lbGap[id], n = gap(g).name;
      path(id, [gapPoint(g, 1.2), n === 'D' ? K.pt(gap(g).s * 4.5, -3.5) : gapPoint(g, -3)], 0, 0.4);
      jobs[id] = { all: n === 'D' ? { key: 'dj.blitzEdge', params: where(gap(g).s) }
        : n === 'AB' ? { key: 'dj.blitzTwo', params: Object.assign({ mate: label(twoGap[g[0]]) }, where(gap(g).s)) }
          : { key: 'dj.blitz', params: gapText(g) } };
    });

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

    const back = lbs.filter(id => blitz.indexOf(id) < 0);   // linebackers who stay in coverage
    if (!cover) {
      back.forEach(id => { path(id, [gapPoint(lbGap[id], 1.4)], 0, 0.4); jobs[id] = { all: runJob(id) }; });
      ['RC', 'LC', 'FS'].forEach(id => { jobs[id] = { all: { key: 'dj.noCover', params: null } }; });
    } else if (cover === 'C3') {
      [-1, 1].forEach(s => {
        const c = cornerOf(s);
        zone(c, 'deepSide', s);
        pass(c, 'dp.deepThird', where(s), false);
      });
      zone('FS', 'deepMid', 1);
      pass('FS', 'dp.deepMiddle', null, false);
      // Short zones for whoever stays: the outermost two have the flats, the rest the hooks (one man: the middle).
      back.forEach((id, i) => {
        const s = i < back.length / 2 && i !== back.length - 1 ? k : -k, flat = i === 0 || i === back.length - 1;
        if (flat) { zone(id, 'flat', s); pass(id, 'dp.flat', where(s)); }
        else if (back.length === 3) { zone(id, 'middle', 1); pass(id, 'dp.middle'); }
        else { zone(id, 'hook', s); pass(id, 'dp.hook', where(s)); }
      });
    } else if (cover === 'C1') {
      // J / W have the second receiver on their side. S and M drop to the hooks, each on his own side; when the
      // back goes out, the one on that side takes him. When J / W blitzes, S / M takes over his man.
      // One of the two left (any blitz): he has the short middle, and the back on both sides.
      const out = blitz[0];
      const has = { strong: out === 'J' ? 'S' : 'J', weak: out === 'W' ? 'M' : 'W' };
      [[k, has.strong], [-k, has.weak]].forEach(([s, lb]) => {
        [cornerOf(s), lb].forEach((id, i) => {
          const who = recs(s)[i];
          if (!who) return; // only with opts.raw: trips have one receiver on the weak side
          man(id, who);
          pass(id, 'dp.man', { who }, i > 0);
        });
      });
      const hooks = [['S', k], ['M', -k]].filter(([id]) => id !== out && id !== has.strong && id !== has.weak);
      hooks.forEach(([id, s]) => {
        const two = hooks.length === 2;
        zone(id, two ? 'hook' : 'middle', two ? s : 1);
        pass(id, two ? 'dp.hookBack' : 'dp.middleBack', two ? where(s) : null);
        jobs[id].pass.like = two ? 'dp.hook' : 'dp.middle'; // the same zone in COVER 3: never a wrong answer in the quiz
      });
      zone('FS', 'deepMid', 1); pass('FS', 'dp.free', null, false);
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
      id: callText(set), call: callText(set), set, look: look.id, side, strong: k, trips, cover, blitz, blitzOff: trips && !!set.blitz,
      players: P, order: form.order, paths: {}, assign: {}, pre: {}, motion: null, ball: null,
      defense: D, defOrder: B.order.slice(), unblocked: [], zones, defPaths: paths, jobs
    };
    return opts && opts.play ? withOffense(result, opts.play) : result;
  }

  // The call as the coach says it: front, stunt, blitz, cover ("OVER TANK MIKE COVER 3").
  const word = (list, id) => { const x = byId(list, id); return x ? x.text || x.id.replace(/_/g, ' ') : ''; };
  const callText = set => [word(B.fronts, set.front), word(B.stunts, set.stunt), word(B.blitzes, set.blitz), word(B.covers, set.cover)]
    .filter(Boolean).join(' ');
  const allowed = set => ((byId(B.blitzes, set.blitz) || {}).not || []).indexOf(set.cover) < 0;

  // Every row of the defense screen: { id, part, text, set (what it starts with), trips }.
  const rows = {
    cover: B.covers.map(c => ({ id: 'cover-' + c.id, part: 'cover', text: c.text, trips: !!c.trips, set: Object.assign({}, B.base, { cover: c.id }) })),
    front: B.fronts.map(f => ({ id: 'base-' + f.id, part: 'front', text: word(B.fronts, f.id), set: Object.assign({}, B.base, { front: f.id }) })),
    stunt: B.stunts.map(s => ({ id: 'stunt-' + s.id, part: 'stunt', text: word(B.stunts, s.id), set: Object.assign({}, B.base, { front: s.front, stunt: s.id }) })),
    blitz: B.blitzes.map(b => ({ id: 'blitz-' + b.id, part: 'blitz', text: word(B.blitzes, b.id),
      set: Object.assign({}, B.base, { blitz: b.id }, b.front ? { front: b.front } : null, b.stunt ? { stunt: b.stunt } : null) }))
  };
  const names = {
    cover: B.covers.filter(c => !c.trips), front: B.fronts, stunt: B.stunts, blitz: B.blitzes
  };
  // Choices of one picker: [{ id, text }].
  const choices = part => names[part].map(x => ({ id: x.id, text: word(names[part], x.id) }));

  E.defenseBook = {
    looks: B.looks, look: trips => (trips ? B.tripsLook : B.look), base: B.base, rows, choices, callText, allowed, lookFor,
    isMan: cover => !!(byId(B.covers, cover) || {}).man,
    positions: B.order,
    label: id => B.labels[id] || id,
    kind: id => B.kinds[id],
    isBox: id => B.box.indexOf(id) >= 0,
    build
  };
})(window.PB = window.PB || {});
