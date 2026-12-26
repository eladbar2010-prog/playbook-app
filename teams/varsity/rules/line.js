/* Blocking: offensive line jobs by SLOT (rules in teams/varsity/data/ol-rules.js) + "who do I block" targets.
 * Runs after the concept rule (engine.buildPlay calls PB.engine.blocking). Order:
 *   1. defenders left alone on purpose (leave / read) and the lead blocker's man (lead);
 *   2. every block of a back / receiver / TE gets the nearest defender (data/defense.js) as target,
 *      and the path is aimed at him when he is close to where the block ends;
 *   3. attached TEs with their own rule (te.play / te.back);
 *   4. the five linemen: double teams, pulls, rules with a fixed target, then everyone else;
 *   5. attached TEs without a rule copy the tackle next to them;
 *   6. late blocks (pass protection, edge) and the T's fixed target (tTarget).
 * Every assignment with a target stores { target, then?, blockType? } for the box view and the quiz.
 * Nothing here knows a formation or a call: everything comes from the rules table.
 */
(function (PB) {
  'use strict';
  const K = PB.engine.kit;
  const D = PB.data;
  const { pt, sgn, dist } = K;

  const LINE = ['LT', 'LG', 'C', 'RG', 'RT'];
  const SLOTS = ['PST', 'PSG', 'C', 'BSG', 'BST'];
  const STOP = 0.9;       // a block ends this far in front of the defender
  const AIM_MAX = 3.5;    // a back / receiver block is re-aimed only if a defender is this close to its end
  const TARGET_MAX = 7;   // ... and gets a target only if one is this close
  const ORDER = ['C', 'PST', 'PSG', 'BSG', 'BST']; // the rest, after doubles, pulls and fixed targets

  const slotsFor = s => (s > 0
    ? { PST: 'RT', PSG: 'RG', C: 'C', BSG: 'LG', BST: 'LT' }
    : { PST: 'LT', PSG: 'LG', C: 'C', BSG: 'RG', BST: 'RT' });
  const isLine = id => LINE.includes(id);
  const dirTo = s => '@dirTo.' + (s < 0 ? 'left' : 'right');

  // ---- Choosing defenders --------------------------------------------------------------
  function makeCtx(play, s) {
    return { play, s, sd: s, taken: new Set(), left: new Set(play.unblocked.map(u => u.id)), fixed: new Set() };
  }
  const defList = (c, kind) => c.play.defOrder.map(id => c.play.defense[id]).filter(d => !kind || d.kind === kind);
  const isFree = (c, d) => !c.taken.has(d.id) && !c.left.has(d.id);
  // Nearest by lateral distance first (the line works side to side), depth second.
  function pick(c, kind, from, ok) {
    let best = null, bd = Infinity;
    defList(c, kind).forEach(d => {
      if (!isFree(c, d) || (c.dlOnly && d.kind !== 'dl') || (ok && !ok(d))) return;
      const v = Math.abs(d.x - from.x) + 0.15 * Math.abs(d.y - from.y);
      if (v < bd) { bd = v; best = d; }
    });
    return best;
  }
  const dx = (d, l) => d.x - l.x;
  const sideOf = (c, l) => sgn(l.x) || c.s;
  const holeX = c => (c.play.hole ? c.play.hole.x : c.s * 3);
  // The outermost defender of a kind on a side (free ones only, unless free === false).
  function outer(c, kind, side, free) {
    return defList(c, kind).filter(d => sgn(d.x) === side && (free === false ? !c.left.has(d.id) : isFree(c, d)))
      .sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0] || null;
  }

  // Target selectors from the rules table (see ol-rules.js). Unknown names = a defender label.
  const SEL = {
    end: (c, l) => outer(c, 'dl', sideOf(c, l)),
    playEnd: c => outer(c, 'dl', c.s),
    playLB: c => outer(c, 'lb', c.s),
    backLB: c => outer(c, 'lb', -c.s),
    // The closest linebacker; if all are taken, the closest one anyway (a TE may help).
    nearLB: (c, l) => pick(c, 'lb', l, d => Math.abs(dx(d, l)) <= 5) ||
      defList(c, 'lb').filter(d => !c.left.has(d.id)).sort((a, b) => dist(a, l) - dist(b, l))[0] || null,
    holeLB: c => pick(c, 'lb', { x: holeX(c), y: 5 }),
    // The linebacker at the hole; when a play-side TE already climbs to him: the safety behind.
    nextMan: c => (blockingTEs(c.play, c).some(id => sgn(c.play.players[id].x) === c.s) &&
      pick(c, 'db', { x: holeX(c), y: 11 }, d => sgn(d.x) === c.s && d.y > 8)) || SEL.holeLB(c)
  };
  function select(c, name, l) {
    if (!name) return null;
    if (SEL[name]) return SEL[name](c, l);
    const d = c.play.defense[name];
    return d && isFree(c, d) ? d : null;
  }

  // One finder per block type: the defender this blocker takes when the rule names nobody.
  const FIND = {
    drive: (c, l) => pick(c, 'dl', l, d => Math.abs(dx(d, l)) <= 2.5) || pick(c, 'lb', l, d => Math.abs(dx(d, l)) <= 4),
    down: (c, l) => pick(c, 'dl', l, d => dx(d, l) * -c.s >= -0.5 && Math.abs(dx(d, l)) <= 4) ||
                    pick(c, 'lb', l, d => dx(d, l) * -c.s >= -0.5 && Math.abs(dx(d, l)) <= 5),
    // The man on his play-side shoulder; a back-side man only a little inside him; then a linebacker.
    reach: (c, l) => pick(c, 'dl', l, d => dx(d, l) * c.s >= -1 && Math.abs(dx(d, l)) <= 4) ||
                     pick(c, 'dl', l, d => dx(d, l) * c.s >= -2 && Math.abs(dx(d, l)) <= 4) ||
                     pick(c, 'lb', l, d => dx(d, l) * c.s >= -1.5 && Math.abs(dx(d, l)) <= 5),
    seal: (c, l) => pick(c, 'dl', l, d => Math.abs(dx(d, l)) <= 3) || pick(c, 'lb', l, d => Math.abs(dx(d, l)) <= 4),
    hinge: (c, l) => FIND.seal(c, l),
    climb: (c, l) => pick(c, 'lb', l, d => Math.abs(dx(d, l)) <= 5),
    // The man in the gap on the slide side (c.sd = slide direction).
    slide: (c, l) => pick(c, 'dl', l, d => dx(d, l) * c.sd >= -0.5 && dx(d, l) * c.sd <= 2.6) ||
                     pick(c, 'lb', l, d => dx(d, l) * c.sd >= -1.5 && dx(d, l) * c.sd <= 3.5)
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
  // The rule's target, else what its type finds, else the fallback. A climb that lands on a DL is a drive.
  function resolve(c, r, l, type) {
    let t = select(c, r.target, l);
    if (r.of) { const o = c.at(r.of); t = t || pick(c, 'dl', o, d => Math.abs(d.x - o.x) <= 3.5); }
    if (!t) return findWithFallback(c, type, l);
    return [t, type === 'climb' && t.kind === 'dl' ? 'drive' : type];
  }
  // Where a puller goes: the rule's target, else his default man.
  const PULL_TO = {
    trap: c => defList(c, 'dl').filter(d => isFree(c, d) && d.x * c.s > 0).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0],
    hole: c => SEL.holeLB(c),
    kick: c => outer(c, 'dl', c.s) || outer(c, 'lb', c.s),
    lead: c => outer(c, 'lb', c.s)
  };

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
    else if (type === 'hinge') { const o = sgn(l.x) || -s; pts = [L, pt(l.x + o * 1, l.y - 0.9)]; t1 = 0.3; }
    else if (type === 'climb') { pts = [L, pt(l.x + (t.x - l.x) * 0.3, 1.5), near(pt(l.x, 1.5), t, STOP)]; t1 = 0.55; }
    else if (type === 'slide') { pts = [L, pt(l.x + s * 1, l.y - 1)]; t1 = 0.3; }
    else if (type === 'double') {
      const side = sgn(l.x - t.x) || 1;
      pts = [L, pt(t.x + side * 0.8, t.y - 0.8, extra.then ? 0.3 : undefined)];
      if (extra.then) { pts.push(near(pts[1], extra.then, STOP)); t1 = 0.7; }
    } else if (type === 'pull') {
      pts = [L, pt(l.x, -2.2), pt(extra.ax, -2.2), pt(t.x - s * 0.9, t.y - 0.6)];
      t1 = 0.6;
    } else pts = [L, near(L, t, STOP)]; // drive, down
    K.setPath(play, id, 'block', pts, 0, t1);
  }

  function give(play, id, type, t, s, params, extra) {
    extra = extra || {};
    draw(play, id, type, t, s, extra);
    const key = type === 'pull' ? 'ol.pull.' + extra.to
      : extra.help ? 'ol.help'
      : extra.both ? 'ol.doubleBoth'
      : type === 'double' ? (extra.then ? 'ol.double' : 'ol.doubleStay')
      : type === 'drive' && extra.run ? 'ol.driveRun' : 'ol.' + type;
    K.assign(play, id, key, Object.assign({ def: t.id }, params), 'block');
    Object.assign(play.assign[id], { target: t.id, blockType: type, then: extra.then ? extra.then.id : undefined });
  }

  // A back / receiver block that must take this defender: target + path end at him.
  function aimAt(play, c, id, d) {
    const a = play.assign[id], path = play.paths[id];
    a.target = d.id;
    a.params = Object.assign({}, a.params, { def: d.id });
    c.taken.add(d.id); c.fixed.add(id);
    if (path && path.kind === 'block') {
      const end = path.pts[path.pts.length - 1], prev = path.pts[path.pts.length - 2];
      path.pts[path.pts.length - 1] = Object.assign(near(prev, d, STOP), { t: end.t });
    }
  }

  /* ---- Backs, receivers, tight ends with a block: aim at the closest defender ----------------
   * Before the line: lead, kick-out, stalk, crack ... (the line works around them).
   * After the line (late): pass protection and edge blocks of the backs take whoever is left.
   * Wide receivers block defensive backs / linebackers, never a down lineman. */
  const LATE = ['asg.protect', 'asg.edgeSprint', 'asg.edgePlay'];
  function aimOthers(play, c, late) {
    play.order.forEach(id => {
      const a = play.assign[id], path = play.paths[id], p = play.players[id];
      if (isLine(id) || c.fixed.has(id) || !a || a.cat !== 'block' || !path || path.end !== 'bar' || a.key === 'asg.block' || a.gap) return;
      if (LATE.includes(a.key) !== !!late) return;
      const wide = p.group === 'rec' && !p.attached;
      const end = path.pts[path.pts.length - 1], max = wide ? 10 : TARGET_MAX;
      const closest = ok => {
        let b = null, v0 = Infinity;
        defList(c).forEach(d => { const v = dist(end, d); if (ok(d) && v < v0 && v <= max) { v0 = v; b = d; } });
        return b && { d: b, v: v0 };
      };
      // Late blocks (pass protection, edge) take a defender nobody else has, if one is close enough.
      const hit = (late && closest(d => isFree(c, d) && d.kind !== 'db')) ||
        closest(d => !(wide && d.kind === 'dl') && !c.left.has(d.id));
      if (!hit) return;
      const best = hit.d, bd = hit.v;
      a.target = best.id;
      if (path.kind !== 'block' || bd > AIM_MAX) return; // a fake / a far block keeps its drawing
      if (best.kind !== 'db') c.taken.add(best.id);
      const prev = path.pts[path.pts.length - 2];
      path.pts[path.pts.length - 1] = Object.assign(near(prev, best, STOP), { t: end.t });
    });
  }

  // ---- 1. Left alone on purpose, lead blocker ---------------------------------------------------
  function leaveAndLead(play, rules, c) {
    [['leave', 'def.leftKick'], ['read', 'def.read']].forEach(([opt, note]) => {
      if (!rules[opt]) return;
      const d = rules[opt] === 'playEnd' ? outer(c, 'dl', c.s, false)
        : rules[opt] === 'backLB' ? outer(c, 'lb', -c.s, false) : play.defense[rules[opt]];
      if (!d || c.left.has(d.id)) return;
      c.left.add(d.id);
      play.unblocked.push(opt === 'read' ? { id: d.id, note, read: true } : { id: d.id, note });
      // A QB text that names the man he reads.
      const qp = opt === 'read' && play.assign.QB && play.assign.QB.params;
      if (qp && qp.def !== undefined) qp.def = d.id;
      // Left for the kick-out: the kicker (F, or a motion man) takes him.
      const kicker = opt === 'leave' && play.order.find(k => play.assign[k] && play.assign[k].key === 'asg.kickOut');
      if (kicker) aimAt(play, c, kicker, d);
    });
    if (rules.lead) {
      const id = play.order.find(k => play.assign[k] && play.assign[k].key === 'asg.lead');
      const d = id && (select(c, rules.lead, play.players[id]) || SEL.nearLB(c, play.players[id]));
      if (d) aimAt(play, c, id, d);
    }
  }

  // Attached tight ends that only block (no route).
  const blockingTEs = (play, c) => play.order.filter(id => {
    const p = play.players[id], a = play.assign[id];
    return !isLine(id) && p.attached && a && a.key === 'asg.block' && !c.fixed.has(id);
  });
  const teOnSide = (play, side) => play.order.some(id => {
    const p = play.players[id];
    return !isLine(id) && p.attached && sgn(p.x) === side;
  });

  // ---- 3. Tight ends with their own rule ----------------------------------------------------
  // Phase 'early' (before the line): blocks on a down lineman. Phase 'late' (after the line): climbs,
  // so the linemen keep the linebacker the diagram gives them.
  function tightEndRules(play, rules, c, phase) {
    if (!rules.te) return;
    blockingTEs(play, c).forEach(id => {
      const p = play.players[id], r = rules.te[sgn(p.x) === c.s ? 'play' : 'back'];
      if (!r || (phase !== 'all' && (r.type === 'climb') !== (phase === 'late'))) return;
      // A TE may share a man: on a pass play with every down lineman taken, the one closest to him.
      let [t, type] = resolve(c, r, p, r.type);
      if (c.dlOnly && (!t || t.kind !== 'dl')) {
        t = defList(c, 'dl').filter(d => !c.left.has(d.id)).sort((a, b) => dist(a, p) - dist(b, p))[0];
        type = r.type;
      }
      c.taken.add(t.id); c.fixed.add(id);
      give(play, id, type, t, c.s, { dirTo: dirTo(c.s) });
    });
  }

  // ---- 4. The line --------------------------------------------------------------------------
  function lineJobs(play, rules, c) {
    const s = c.s, S = slotsFor(s), P = play.players;
    const at = c.at = slot => P[S[slot]];
    // The slot's rule; ifTE replaces it when an attached TE stands on his side.
    const ruleOf = slot => {
      const r = rules[slot];
      return r && r.ifTE && teOnSide(play, sideOf(c, at(slot))) ? r.ifTE : r;
    };
    const done = new Set();
    const finishSlot = (slot, type, t, params, extra) => {
      c.taken.add(t.id);
      give(play, S[slot], type, t, type === 'slide' ? c.sd : s, Object.assign({ dirTo: dirTo(type === 'slide' ? c.sd : s) }, params), extra);
      done.add(slot);
    };

    // Double teams: both on the same DL (the one nearest the pair, ties to the play side);
    // the climber (the rule with climb) then takes a linebacker.
    const doubles = () => SLOTS.forEach(slot => {
      const r = ruleOf(slot);
      if (!r || r.type !== 'double' || !(r.climb || r.stay) || done.has(slot) || done.has(r.mate)) return;
      const a = at(slot), b = at(r.mate), mx = (a.x + b.x) / 2;
      const dl = defList(c, 'dl').filter(d => isFree(c, d) && Math.abs(d.x - mx) <= 3.5)
        .sort((p, q) => (Math.abs(p.x - mx) - p.x * s * 0.01) - (Math.abs(q.x - mx) - q.x * s * 0.01))[0];
      if (!dl) return; // nobody to double: each falls back below
      c.taken.add(dl.id);
      const lb = r.stay ? null : select(c, r.climb, a) || SEL.nearLB(c, a);
      if (lb) c.taken.add(lb.id);
      finishSlot(slot, 'double', dl, { mate: S[r.mate], lb: lb ? lb.id : '' }, { then: lb, both: r.stay });
      finishSlot(r.mate, 'double', dl, { mate: S[slot], lb: lb ? lb.id : '' }, { both: r.stay });
    });
    // Pulls first (a puller with a fixed man keeps him), then the double teams (the climber takes the next one).
    SLOTS.forEach(slot => {
      const r = ruleOf(slot);
      if (!r || r.type !== 'pull' || done.has(slot)) return;
      let t = select(c, r.target, at(slot));
      if (r.to === 'kick' && !t) t = PULL_TO.kick(c);
      t = t || PULL_TO[r.to](c) || findWithFallback(c, 'drive', at(slot))[0];
      const ax = { trap: t.x - s * 1.2, hole: holeX(c), kick: t.x - s * 1.8, lead: at('PST').x + s * 3 }[r.to];
      finishSlot(slot, 'pull', t, { hole: play.hole ? play.hole.n : '' }, { to: r.to, ax });
    });
    doubles();
    // Rules with a fixed target first, then everyone else, center first.
    const rest = slot => {
      const r = ruleOf(slot);
      if (!r || done.has(slot)) return;
      const type = r.type === 'double' || r.type === 'pull' ? 'drive' : r.type;
      const [t, used] = resolve(c, r, at(slot), type);
      finishSlot(slot, used, t, {}, { run: r.run });
    };
    // Pass plays: a lineman whose own block finds no down lineman waits until everyone else has one.
    const open = [];
    const restPass = slot => {
      const r = ruleOf(slot);
      if (!r || done.has(slot)) return;
      const type = r.type === 'double' || r.type === 'pull' ? 'drive' : r.type;
      const t = select(c, r.target, at(slot)) || (FIND[type] && FIND[type](c, at(slot)));
      if (t) finishSlot(slot, type, t, {}, { run: r.run });
      else if (!open.includes(slot)) open.push(slot);
    };
    const fixedFirst = ORDER.filter(slot => rules[slot] && (ruleOf(slot).target || ruleOf(slot).of));
    if (!c.pass) { fixedFirst.forEach(rest); ORDER.forEach(rest); return S; }
    fixedFirst.forEach(restPass); ORDER.forEach(restPass);
    /* Nobody in his gap: a sliding lineman blocks his gap; anyone else takes a free down lineman
     * in front of him, else helps the teammate next to him on his man. Never a linebacker. */
    open.forEach(slot => {
      const r = ruleOf(slot), l = at(slot);
      if (r.type === 'slide') { giveGap(play, S[slot], c.sd); done.add(slot); return; }
      const t = FIND.drive(c, l);
      if (t) { finishSlot(slot, 'drive', t, {}, { run: r.run }); return; }
      const mate = LINE.filter(id => id !== S[slot] && play.assign[id] && play.defense[play.assign[id].target])
        .sort((a, b) => Math.abs(P[a].x - l.x) - Math.abs(P[b].x - l.x))[0];
      if (!mate) { giveGap(play, S[slot], c.sd); done.add(slot); return; }
      const d = play.defense[play.assign[mate].target];
      give(play, S[slot], 'double', d, s, { mate }, { help: true });
      done.add(slot);
    });
    return S;
  }

  // A sliding lineman with no down lineman in his gap: he slides and blocks whoever comes through it.
  function giveGap(play, id, sd) {
    const l = play.players[id];
    K.setPath(play, id, 'block', [pt(l.x, l.y), pt(l.x + sd * 1, l.y - 1)], 0, 0.3);
    K.assign(play, id, 'ol.slideGap', { dirTo: dirTo(sd) }, 'block');
    Object.assign(play.assign[id], { blockType: 'slide', gap: true });
  }

  /* ---- Pass plays: one check for every pass concept ----------------------------------------
   * A lineman may not go downfield (ineligible man downfield): his target is a down lineman (or his
   * gap), and his path never ends more than 1 yard past the line of scrimmage. */
  const PASS_MAX_Y = 1;
  function passGuard(play) {
    LINE.forEach(id => {
      const a = play.assign[id], path = play.paths[id];
      if (!a) return;
      if (a.target && play.defense[a.target].kind !== 'dl') throw new Error(`pass play: ${id} blocks ${a.target}, not a down lineman`);
      if (a.then) throw new Error(`pass play: ${id} climbs to ${a.then}`);
      if (path) path.pts.forEach(q => { if (q.y > PASS_MAX_Y) q.y = PASS_MAX_Y; });
    });
  }

  // ---- 5. Attached tight ends without a rule: same block as the tackle next to them -------------
  function tightEnds(play, c, S) {
    blockingTEs(play, c).forEach(id => {
      const p = play.players[id];
      const tackle = play.assign[sgn(p.x) === c.s ? S.PST : S.BST];
      let type = tackle && tackle.blockType;
      if (!type || type === 'double' || type === 'pull' || type === 'hinge') type = 'drive';
      // His own man, else the man in front of him; if nobody is left near him, help the tackle on his man.
      let t = FIND[type](c, p);
      if (!t && (t = FIND.drive(c, p))) type = 'drive';
      if (!t && tackle && play.defense[tackle.target] && Math.abs(play.defense[tackle.target].x - p.x) <= 4.5) {
        t = play.defense[tackle.target];
        if (type === 'climb' && t.kind === 'dl') type = 'drive';
      }
      if (!t) [t, type] = findWithFallback(c, type, p);
      c.taken.add(t.id);
      const ts = type === 'slide' ? c.sd : c.s;
      give(play, id, type, t, ts, { dirTo: dirTo(ts) });
    });
  }

  // ---- 6. The T's fixed target ---------------------------------------------------------------
  function tBlock(play, rules, c) {
    if (!rules.tTarget || !play.players.T) return;
    const a = play.assign.T;
    if (!a || a.cat !== 'block') return;
    const d = select(c, rules.tTarget, play.players.T) || outer(c, 'dl', c.s, false);
    if (d) aimAt(play, c, 'T', d);
  }

  function blocking(play, conceptName) {
    const all = D.olRules, rules = all.concepts[conceptName];
    if (!rules) return;
    const slideRule = SLOTS.map(k => rules[k]).find(r => r && r.type === 'slide');
    let s = play.side || play.strength;
    let sd = s;
    if (slideRule) {
      if (slideRule.dir === 'away') sd = -s;
      else { s = all.slideToward === 'away' ? -play.strength : play.strength; sd = s; }
    }
    play.olSide = s;
    const c = makeCtx(play, s);
    c.sd = sd;
    const cd = D.concepts[conceptName];
    c.pass = !!(cd && cd.type === 'pass');
    leaveAndLead(play, rules, c);
    tBlock(play, rules, c);
    aimOthers(play, c, false);
    if (!c.pass) tightEndRules(play, rules, c, 'early');
    c.dlOnly = c.pass; // pass plays: the line (and the TEs' own rules) take down linemen only
    const S = lineJobs(play, rules, c);
    tightEndRules(play, rules, c, c.pass ? 'all' : 'late');
    c.dlOnly = false;
    if (c.pass) passGuard(play);
    tightEnds(play, c, S);
    aimOthers(play, c, true);
  }

  PB.engine.blocking = blocking;
  PB.line = { LINE, isLine, slotsFor };
})(window.PB = window.PB || {});
