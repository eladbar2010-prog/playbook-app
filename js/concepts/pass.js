/* Pass concepts: STOPS, SWORDS, OUTS, SPRINT OUT, BUBBLE, BOOT.
 * Routes follow the team's SLOT ORDER rule (see CLAUDE.md): the concept's route runners are
 * sorted by where they stand at the snap (after motion), from the play-side sideline across,
 * and get the routes listed in js/data/concepts.js (slots) in that order. Never by letter.
 * QB, T and the line are handled here; T always blocks (or fakes, then blocks).
 */
(function (PB) {
  'use strict';
  const K = PB.engine.kit;
  const D = PB.data;
  const R = PB.engine.rules;
  const { pt, sgn } = K;

  function passInfo(play, series) {
    const num = play.parsed.number, info = D.numbering.pass[num];
    if (!info || (series && info.series !== series)) throw new Error(`number ${num} is not a ${series} call`);
    return info;
  }

  // Detached receivers on a side, innermost first: not attached, not a wing, not a back after motion.
  function detached(play, slots, side) {
    const P = play.players;
    return slots.runners.filter(id => {
      const p = P[id];
      return p && p.group === 'rec' && !p.attached && !p.wing && !p.inBack && sgn(p.x) === side;
    }).sort((a, b) => Math.abs(P[a].x) - Math.abs(P[b].x));
  }

  // Play side from the slot data: 'number' (sprint / boot direction), 'twoDetached', or 0 = symmetric.
  function playSide(play, slots) {
    if (slots.playSide === 'number') return passInfo(play).dir;
    if (slots.playSide === 'twoDetached') {
      const L = detached(play, slots, -1).length, R = detached(play, slots, 1).length;
      if ((L >= 2 && R >= 2) || L === R) return play.strength; // both sides have two: strength side
      return L > R ? -1 : 1;
    }
    return 0;
  }

  // Route runners sorted from the play-side sideline (symmetric: from the left sideline).
  function slotList(play, slots, s) {
    const P = play.players, from = s || -1;
    return slots.runners.filter(id => P[id] && !play.assign[id]).sort((a, b) => P[b].x * from - P[a].x * from);
  }

  /* The slot-order rule. Returns the runners that got a route. */
  function assignSlots(play, slots) {
    const P = play.players, s = playSide(play, slots);
    if (s) play.side = s;
    const list = slotList(play, slots, s);
    const own = id => sgn(P[id].x) || 1;
    const done = [];
    // byPlayer: the data's version of this route for the player's type (BOOT: TE block-and-release, receiver whip).
    const kind = id => (P[id].attached ? 'attached' : P[id].group === 'rec' && !P[id].inBack ? 'receiver' : 'back');
    const give = (id, name, side) => {
      const alt = slots.byPlayer && slots.byPlayer[name] && slots.byPlayer[name][kind(id)];
      K.route(play, id, alt || name, side);
      done.push(id);
    };
    if (slots.order) {
      // attachedRoutes: the first attached end on each side takes that side's route (BOOT: play side
      // flat, other side crosser); the other runners take the remaining routes in slot order.
      let order = slots.order.slice(), rest = list;
      if (slots.attachedRoutes) {
        [['play', s], ['back', -s]].forEach(([k, side]) => {
          const name = slots.attachedRoutes[k], id = rest.find(i => P[i].attached && sgn(P[i].x) === side);
          if (!name || !id) return;
          give(id, name, s);
          rest = rest.filter(i => i !== id);
          order.splice(order.indexOf(name), 1);
        });
      }
      rest.forEach((id, i) => { if (order[i]) give(id, order[i], s); });
    } else if (slots.each) {
      list.forEach(id => give(id, slots.each, own(id)));
    } else if (slots.ends) {
      list.forEach((id, i) => give(id, i === 0 || i === list.length - 1 ? slots.ends : slots.between, own(id)));
    } else if (slots.innermost) {
      // Innermost detached receiver runs it; the next one out blocks the defender over him.
      const [inner, outer] = detached(play, slots, s);
      if (inner) give(inner, slots.innermost, s);
      if (inner && outer && slots.nextOut) {
        K.blockTo(play, outer, pt(P[inner].x + s * 2, 3), slots.nextOut, null, 0.45);
      }
    }
    return { done, side: s };
  }

  // QB drops back ~2 yards.
  function qbDrop(play, key) {
    const qb = play.players.QB;
    K.setPath(play, 'QB', 'route', [pt(qb.x, qb.y), pt(qb.x, qb.y - 2)], 0, 0.35);
    K.assign(play, 'QB', key || 'asg.qbDrop', null, 'qb');
    play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }];
  }

  // Backs without a route: stay in and protect the QB. T protects the side away from the call
  // (the other side); F protects his own side, or the call side when T is already on his.
  function protect(play) {
    const P = play.players, fb = K.fBack(P), tSide = -play.strength;
    const tProtects = P.T && !play.assign.T;
    if (tProtects) K.blockTo(play, 'T', pt(tSide * 2.5, -3.2), 'asg.protect', null, 0.4);
    if (fb && P[fb] && !play.assign[fb]) {
      let fs = sgn(P[fb].x) || -tSide;
      if (tProtects && fs === tSide) fs = -tSide;
      K.blockTo(play, fb, pt(fs * 2.5, -3.2), 'asg.protect', null, 0.4);
    }
  }

  const finishLine = (play, cfg) => K.unassigned(play).forEach(id => K.genericBlock(play, id, cfg));

  // ---- Concepts ------------------------------------------------------------------------
  // STOPS / SWORDS / OUTS: QB drops back, routes by slot order, T (and F if not a runner) protect.
  R.dropback = (play, cfg) => {
    passInfo(play);
    qbDrop(play);
    assignSlots(play, cfg.slots);
    protect(play);
    finishLine(play, cfg);
  };

  // SPRINT OUT: QB sprints to the call side; T edge-blocks on that side.
  R.sprintOut = (play, cfg) => {
    const P = play.players, s = passInfo(play, 'sprint').dir, qb = P.QB;
    K.setPath(play, 'QB', 'route', [pt(qb.x, qb.y)].concat(cfg.qbPath.map(q => pt(qb.x + s * q.dx, q.y))), 0, 0.7);
    K.assign(play, 'QB', 'asg.sprintQB', { dirTo: '@dirTo.' + (s < 0 ? 'left' : 'right') }, 'qb');
    play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }];
    assignSlots(play, cfg.slots);
    if (P.T) {
      // Outside the last man on the line on the sprint side (attached TE/H, else the tackle).
      const last = K.outermostOnLine(P, s, null);
      K.blockTo(play, 'T', pt(last.x + s * cfg.edge.outside, cfg.edge.y), 'asg.edgeSprint', null, 0.45);
    }
    protect(play);
    finishLine(play, cfg);
  };

  // BUBBLE: goes to the side with two detached receivers. The inner one runs the bubble, the outer
  // one blocks for him; every other receiver blocks the nearest defender, T and F block the edge
  // on the bubble side, the line run-blocks forward.
  R.bubble = (play, cfg) => {
    passInfo(play, 'bubble');
    const P = play.players, qb = P.QB;
    const res = assignSlots(play, cfg.slots), s = res.side, bubble = res.done[0];
    play.order.forEach(id => {
      const p = P[id];
      if (play.assign[id] || p.group !== 'rec' || p.attached) return;
      K.blockTo(play, id, pt(p.x - sgn(p.x) * cfg.blockInDx, 2.5), 'asg.blockNear', null, 0.45);
    });
    K.setPath(play, 'QB', 'route', [pt(qb.x, qb.y), pt(qb.x, qb.y - 0.8)], 0, 0.25);
    K.assign(play, 'QB', 'asg.qbBubble', null, 'qb');
    play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }].concat(bubble ? [{ t: 0.5, t0: 0.3, who: bubble }] : []);
    // T: short protection block right next to the QB, on the side away from the bubble (the QB's back
    // is turned to it when he throws). The F-spot back takes the edge on the bubble side.
    if (P.T && !play.assign.T) K.blockTo(play, 'T', pt(qb.x - s * cfg.tProtect.dx, qb.y + cfg.tProtect.dy), 'asg.protect', null, 0.3);
    const fb = K.fBack(P);
    if (fb && P[fb] && !play.assign[fb]) K.blockTo(play, fb, pt(s * cfg.edge.dx, cfg.edge.y), 'asg.edgePlay', null, 0.5);
    finishLine(play, cfg);
  };

  // BOOT (621 boot right / 622 boot left): fake 21/22, QB boots the other way. T fakes, then blocks.
  R.boot = (play, cfg) => {
    const info = passInfo(play, 'boot'), P = play.players, s = info.dir;
    const holeX = D.numbering.holes[info.fakeHole], fd = sgn(holeX), qb = P.QB;

    K.setPath(play, 'QB', 'route', [pt(qb.x, qb.y), pt(fd * 0.6, -4.4, cfg.meshT), pt(s * 2, -6.5),
      pt(s * 5.5, -6.6), pt(s * cfg.qbEnd.dx, cfg.qbEnd.y)], 0, 0.75);
    K.assign(play, 'QB', 'asg.bootQB', { dirTo: '@dirTo.' + (s < 0 ? 'left' : 'right') }, 'qb');
    play.ball = [{ t: 0, who: 'C' }, { t: 0.08, who: 'QB' }];
    if (P.T) {
      K.setPath(play, 'T', 'fake', [pt(P.T.x, P.T.y), pt(fd * 0.8, -4.7, cfg.meshT), pt(holeX, -1.8)], 0, 0.45, 'bar');
      K.assign(play, 'T', 'asg.bootFakeT', { hole: info.fakeHole }, 'block');
    }
    assignSlots(play, cfg.slots);
    protect(play);
    finishLine(play, cfg);
  };

  PB.pass = { assignSlots, slotList, playSide }; // for tests
})(window.PB = window.PB || {});
