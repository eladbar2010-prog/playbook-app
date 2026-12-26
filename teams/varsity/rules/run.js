/* Run concepts: DIVE, TRAP, ISO, POWER, COUNTER, PITCH, JET, OPTION/SPEED, TORO, BASH.
 * Run number: first digit = carrier (1 QB, 2 T, 3 F, 4 JET player), second = hole (odd = left).
 * A 9 in front (921, 932) = the same run with a pass option (TORO).
 */
(function (PB) {
  'use strict';
  const K = PB.engine.kit;
  const D = PB.data;
  const R = PB.engine.rules;
  const { pt, sgn } = K;

  // ---- Shared run helpers ---------------------------------------------------------
  function runInfo(play, option) {
    const P = play.players, call = play.parsed.number || '';
    // optionPrefix belongs to run + pass option calls only: 921 = option on 21.
    if (option && call[0] !== D.numbering.optionPrefix) throw new Error('not a run-option number: ' + call);
    const num = option ? call.slice(1) : call;
    const hole = num[1], holeX = D.numbering.holes[hole];
    if (num.length !== 2 || holeX === undefined) throw new Error('bad run number: ' + num);
    const dir = sgn(holeX);
    let carrier = D.numbering.carriers[num[0]];
    if (carrier === 'JET') carrier = play.motion && play.motion.type === 'JET' ? play.motion.player : null;
    else if (carrier === 'F') carrier = K.fBack(P);
    if (!carrier || !P[carrier]) throw new Error('ball carrier not on the field: ' + num);
    play.carrier = carrier;
    play.side = dir;
    play.hole = { x: holeX, dir, n: hole };
    const side = '@side.' + (dir < 0 ? 'left' : 'right');
    return {
      hole, holeX, dir, carrier, side,
      params: { hole, gap: '@gap.' + D.numbering.gaps[hole], side },
      awayTo: '@dirTo.' + (dir < 0 ? 'right' : 'left'),
      holeTo: '@dirTo.' + (dir < 0 ? 'left' : 'right')
    };
  }

  /* Carrier takes the handoff at the mesh, then runs `after` (points after the mesh).
   * opts: { meshT, mesh, before: points between start and mesh, key, qbFake: false } */
  function handoff(play, r, cfg, after, opts) {
    opts = opts || {};
    const P = play.players, qb = P.QB, cp = P[r.carrier];
    const meshT = opts.meshT || cfg.meshT;
    if (r.carrier === 'QB') { // 1x: the QB keeps it himself
      K.setPath(play, 'QB', 'carry', [pt(qb.x, qb.y)].concat(after));
      K.assign(play, 'QB', 'asg.qbKeep', r.params, 'carry');
      play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }];
      return;
    }
    const mesh = opts.mesh || (cp.y < qb.y - 1
      ? pt(qb.x + r.dir * 0.8, qb.y - 0.7)                  // deep back (T): behind the QB
      : pt((cp.x + qb.x) / 2 + r.dir * 0.5, qb.y - 0.3));   // F spot: beside the QB
    K.setPath(play, r.carrier, 'carry', [pt(cp.x, cp.y)].concat(opts.before || [], [pt(mesh.x, mesh.y, meshT)], after));
    K.assign(play, r.carrier, opts.key || 'asg.carry', r.params, 'carry');
    // QB: hand off at the mesh, then carry out a fake away from the hole.
    const hand = pt(qb.x + (mesh.x - qb.x) * 0.5, qb.y + (mesh.y - qb.y) * 0.5, meshT);
    K.setPath(play, 'QB', 'fake', [pt(qb.x, qb.y), hand, pt(-r.dir * cfg.fake.dx, cfg.fake.y)]);
    K.assign(play, 'QB', 'asg.qbHandoff', { carrier: r.carrier, dirTo: r.awayTo }, 'qb');
    play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }, { t: meshT, who: r.carrier }];
  }

  // Straight up through the hole.
  const throughHole = (r, cfg, drift) => [pt(r.holeX, -1.8), pt(r.holeX + r.dir * (drift || 0), cfg.carryDepth)];

  // A back fakes wide to the hole side.
  function fakeWide(play, id, r) {
    const p = play.players[id];
    K.setPath(play, id, 'fake', [pt(p.x, p.y), pt(r.dir * 4, p.y + 0.5), pt(r.dir * 9, -3.5)]);
    K.assign(play, id, 'asg.fakeWide', { dirTo: r.holeTo }, 'block');
  }

  // Lead through the hole on the linebacker.
  function lead(play, id, r, cfg) {
    const p = play.players[id];
    K.blockTo(play, id, pt(r.holeX - r.dir * 0.5, cfg.leadDepth || 4.5), 'asg.lead', { hole: r.hole }, cfg.leadT || 0.6,
      [pt(r.holeX - r.dir * 0.3, -2.2)]);
  }

  // Everyone not assigned yet: line/attached = block man in front, receivers = recRule, backs = edge.
  function finish(play, r, cfg, recRule) {
    const P = play.players;
    K.unassigned(play).forEach(id => {
      const p = P[id];
      if (p.attached) K.genericBlock(play, id, cfg);
      else if (p.group === 'rec') (recRule || stalk)(play, id, r, cfg);
      else K.blockTo(play, id, pt(r.dir * cfg.edge.dx, cfg.edge.y), 'asg.edgePlay');
    });
  }
  function stalk(play, id, r, cfg) {
    const p = play.players[id];
    K.blockTo(play, id, pt(p.x, p.y + cfg.stalkDepth), 'asg.stalk');
  }

  // Spare back that is not the carrier: the other one of T / F-spot / a motion man in the backfield.
  function otherBack(play, r) {
    const P = play.players;
    const cands = ['T', K.fBack(P), play.motion && P[play.motion.player].inBack ? play.motion.player : null];
    return cands.find(id => id && P[id] && id !== r.carrier && !play.assign[id]) || null;
  }

  // ---- Concepts ------------------------------------------------------------------------
  // DIVE: hit the hole fast and straight. F carries -> T fakes wide. Receivers block deep.
  R.dive = (play, cfg) => {
    const r = runInfo(play), P = play.players;
    handoff(play, r, cfg, throughHole(r, cfg), { key: 'asg.dive' });
    if (r.carrier !== 'T' && P.T) fakeWide(play, 'T', r);
    finish(play, r, cfg, (pl, id) => {
      const p = pl.players[id];
      K.blockTo(pl, id, pt(p.x - sgn(p.x) * 2, cfg.deepBlockY), 'asg.blockDeep', null, 0.6);
    });
  };

  // TRAP: the back-side guard pulls and traps (line jobs: data/ol-rules.js); other back fakes wide.
  R.trap = (play, cfg) => {
    const r = runInfo(play);
    handoff(play, r, cfg, throughHole(r, cfg));
    const ob = otherBack(play, r);
    if (ob) fakeWide(play, ob, r);
    finish(play, r, cfg);
  };

  // ISO: lead blocker (F, else BUS motion man) through the hole on the linebacker.
  R.iso = (play, cfg) => {
    const r = runInfo(play), P = play.players;
    handoff(play, r, cfg, throughHole(r, cfg, 1.5));
    const fb = K.fBack(P);
    const bus = play.motion && play.motion.type === 'BUS' ? play.motion.player : null;
    const l = fb && fb !== r.carrier ? fb : bus;
    if (l && l !== r.carrier) lead(play, l, r, cfg);
    finish(play, r, cfg);
  };

  // POWER: kick-out on the end (F, else CAB/BUS motion man); the back-side guard pulls (ol-rules).
  R.power = (play, cfg) => {
    const r = runInfo(play), P = play.players;
    handoff(play, r, cfg, throughHole(r, cfg, 1.5));
    const fb = K.fBack(P);
    const mot = play.motion && ['CAB', 'BUS'].includes(play.motion.type) ? play.motion.player : null;
    const kicker = fb && fb !== r.carrier ? fb : mot;
    if (kicker) {
      const end = K.outermostOnLine(P, r.dir, kicker);
      K.blockTo(play, kicker, pt(end.x + r.dir * 1.5, -0.3), 'asg.kickOut', { side: r.side }, 0.4);
    }
    finish(play, r, cfg);
  };

  // COUNTER: T steps away, cuts back; the back-side guard kicks out the end (ol-rules); F leads on the LB.
  R.counter = (play, cfg) => {
    const r = runInfo(play), P = play.players, cp = P[r.carrier];
    handoff(play, r, cfg, throughHole(r, cfg, 1), { key: 'asg.counterCarry', before: [pt(cp.x - r.dir * 1.5, cp.y + 0.3)] });
    const fb = K.fBack(P);
    if (fb && fb !== r.carrier) lead(play, fb, r, cfg);
    finish(play, r, cfg);
  };

  // PITCH: QB pitches to T running wide; the play-side guard pulls and leads (ol-rules); hole-side receivers crack.
  R.pitch = (play, cfg) => {
    const r = runInfo(play), P = play.players, cp = P[r.carrier], qb = P.QB, d = r.dir;
    K.setPath(play, r.carrier, 'carry', [pt(cp.x, cp.y), pt(d * 5, -6.5, 0.3), pt(d * 10, -3.5), pt(d * 12, 5)]);
    K.assign(play, r.carrier, 'asg.pitchCarry', { side: r.side }, 'carry');
    K.setPath(play, 'QB', 'route', [pt(qb.x, qb.y), pt(d * 1.2, -4.6), pt(d * 2.5, -4.6)], 0, 0.4);
    K.assign(play, 'QB', 'asg.qbPitch', { carrier: r.carrier, side: r.side }, 'qb');
    play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }, { t: 0.3, t0: 0.15, who: r.carrier }];
    finish(play, r, cfg, (pl, id) => {
      const p = pl.players[id];
      if (p.x * d > 0) K.blockTo(pl, id, pt(p.x - sgn(p.x) * 5, 3), 'asg.crack', null, 0.5); // crack inside
      else stalk(pl, id, r, cfg);
    });
  };

  // JET (4x): the JET motion man takes the handoff and runs around the edge; T fakes up the middle.
  R.jet = (play, cfg) => {
    const r = runInfo(play), P = play.players, qb = P.QB;
    handoff(play, r, cfg, [pt(r.holeX + r.dir * 2, -1.5), pt(r.holeX + r.dir * 4, 6)],
      { key: 'asg.jetCarry', mesh: pt(qb.x, qb.y + 0.8) });
    if (P.T && r.carrier !== 'T') {
      K.setPath(play, 'T', 'fake', [pt(P.T.x, P.T.y), pt(-r.dir * 0.8, -4.6), pt(-r.dir * 0.5, -1.6)], 0, 0.5, 'bar');
      K.assign(play, 'T', 'asg.jetT', null, 'block');
    }
    finish(play, r, cfg, (pl, id) => {
      const p = pl.players[id];
      if (p.x * r.dir > 0) K.blockTo(pl, id, pt(p.x + sgn(p.x) * 2, 3), 'asg.blockOut', null, 0.5);
      else stalk(pl, id, r, cfg);
    });
  };

  // OPTION / SPEED: QB attacks the edge. No F: T dives inside. With F: F dives, T runs the pitch path.
  R.option = (play, cfg) => {
    const r = runInfo(play), P = play.players, qb = P.QB, d = r.dir;
    K.setPath(play, 'QB', 'carry', [pt(qb.x, qb.y), pt(d * 3.5, -4), pt(d * 7, -2.5), pt(d * 9, 3)]);
    K.assign(play, 'QB', 'asg.optionQB', { side: r.side }, 'carry');
    play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }];
    const fb = K.fBack(P);
    const diver = fb || 'T';
    const dp = P[diver];
    K.setPath(play, diver, 'fake', [pt(dp.x, dp.y), pt(d * 2.5, -2.2), pt(d * 2.5, 0.5)], 0, 0.5, 'bar');
    K.assign(play, diver, 'asg.optionDive', { side: r.side }, 'block');
    if (fb && P.T) {
      K.setPath(play, 'T', 'route', [pt(P.T.x, P.T.y), pt(d * 7.5, -5.5), pt(d * 11, -3.5), pt(d * 13, 2)]);
      K.assign(play, 'T', 'asg.pitchPath', null, 'route');
    }
    finish(play, r, cfg);
  };

  /* TORO (9xx): TRAP with a pass option. The back runs, the QB reads the back-side linebacker (ol-rules: read)
   * and may pull the ball and throw. Routes by where they stand (data: cfg.option), the same on both sides:
   * the innermost one goes out to the flat (attached end: flat, slot: BUBBLE), everyone outside him slants;
   * a receiver alone on his side and a wing run a hitch. The other back swings away from the run. */
  R.toro = (play, cfg) => {
    const r = runInfo(play, true), P = play.players, qb = P.QB, O = cfg.option;
    handoff(play, r, cfg, throughHole(r, cfg), { key: 'asg.toroCarry' });
    const hand = play.paths.QB.pts[1];
    K.setPath(play, 'QB', 'fake', [pt(qb.x, qb.y), pt(hand.x, hand.y, cfg.meshT), pt(-r.dir * 1.4, qb.y - 1.4)], 0, 0.55);
    K.assign(play, 'QB', 'asg.toroQB', { carrier: r.carrier, def: '' }, 'qb'); // def: filled in by the read rule (line.js)
    const ob = otherBack(play, r);
    if (ob) {
      const b = P[ob];
      K.setPath(play, ob, 'route', [pt(b.x, b.y), pt(-r.dir * 6, b.y - 0.3), pt(-r.dir * 10, b.y + 0.4)]);
      K.assign(play, ob, 'asg.swing', { dirTo: r.awayTo }, 'route');
    }
    [-1, 1].forEach(s => {
      const list = K.receivers(play, s, p => !p.inBack && !play.assign[p.id]); // outermost first
      list.forEach((id, i) => {
        const p = P[id], inner = i === list.length - 1;
        K.route(play, id, p.wing ? O.wing : !inner ? O.outside : p.attached ? O.tight : list.length > 1 ? O.slot : O.alone, s);
      });
    });
    finish(play, r, cfg);
  };

  /* BASH (1x): the QB keeps it. C and the back-side tackle pull (ol-rules); T fakes the handoff on the play side
   * of the QB and fills the center's spot. The slot of two detached receivers fakes a BUBBLE; the next one cracks on the outside
   * linebacker, unless F (leading through the hole) or a play-side tight end already has him; the rest stalk. */
  R.bash = (play, cfg) => {
    const r = runInfo(play), P = play.players, qb = P.QB, d = r.dir;
    r.holeX = play.hole.x = d * cfg.aimX; // the tackle blocks down, so the hole opens inside his old spot
    K.setPath(play, 'QB', 'carry', [pt(qb.x, qb.y), pt(qb.x - d * 0.4, qb.y - 0.1, cfg.meshT + 0.06), pt(d * 1.4, -2.6),
      pt(r.holeX, 1.2), pt(r.holeX - d * 0.8, cfg.carryDepth)]);
    K.assign(play, 'QB', 'asg.bashQB', r.params, 'carry');
    play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }];
    if (P.T) {
      const c = P.C;
      K.setPath(play, 'T', 'fake', [pt(P.T.x, P.T.y), pt(qb.x + d * 1.1, qb.y - 0.2, cfg.meshT), pt(c.x, c.y + 0.4)], 0, 0.5, 'bar');
      K.assign(play, 'T', 'asg.bashT', { side: r.side }, 'block');
      play.assign.T.gap = true; // he blocks a spot, not a fixed defender
    }
    const fb = K.fBack(P);
    if (fb && !play.assign[fb]) lead(play, fb, r, cfg);
    [-1, 1].forEach(s => {
      const list = K.receivers(play, s, p => !p.attached && !p.inBack).reverse(); // innermost first
      if (list.length > 1 && !P[list[0]].wing) {
        const slot = list.shift();
        K.route(play, slot, 'bubble', s);
        K.assign(play, slot, 'asg.fakeBubble', null, 'route');
      }
      const taken = s === d && (fb || K.receivers(play, s, p => p.attached).length);
      const lb = play.defOrder.map(id => play.defense[id]).filter(q => q.kind === 'lb' && sgn(q.x) === s)
        .sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0];
      if (list.length && lb && !taken) K.blockTo(play, list[0], pt(lb.x + s, lb.y), 'asg.crack', null, 0.6);
    });
    finish(play, r, cfg);
  };
})(window.PB = window.PB || {});
