/* Quiz type "Which picture is right?" — the call text + 4 diagrams
 * (portrait: one column, full width, the page scrolls; landscape: 2x2).
 * Wrong pictures are real engine builds of a changed call:
 *   mirrored side (RT<->LT), another concept in the same formation,
 *   another formation with the same concept (fallback: another play number).
 * All 4 must look different (first by the quizzed player's own picture, then overall).
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const D = PB.data;
  const E = PB.engine;

  const r1 = n => Math.round(n);
  function sigOf(play, ids) {
    return ids.map(id => {
      const p = play.players[id];
      if (!p) return id + ':-';
      let s = `${id}:${r1(p.x0)},${r1(p.y0)}`;
      if (play.motion && play.motion.player === id) s += 'm' + play.motion.pts.map(q => `${r1(q.x)},${r1(q.y)}`).join(';');
      if (play.paths[id]) s += 'p' + play.paths[id].pts.map(q => `${r1(q.x)},${r1(q.y)}`).join(';');
      return s;
    }).join('|');
  }
  const sigPos = (play, pos) => sigOf(play, [pos]);
  const sigAll = play => sigOf(play, play.order);

  function variants(play, pos) {
    const c = play.parsed;
    const groups = { mirror: [], concept: [], formation: [], number: [] };
    const seen = new Set([play.call]);
    const base = () => ({ formation: c.formation, near: c.near, side: c.side,
      motion: c.motion ? { player: c.motion.player, type: c.motion.type } : null, number: c.number, concept: c.concept });

    const tryAdd = (group, parts) => {
      const form = D.formations[parts.formation];
      // Keep the call's personnel if this formation is used with it, else the formation's default.
      const persName = form.personnel.includes(play.personnel) ? play.personnel : form.personnel[0];
      const pers = D.personnel[persName].players;
      if (parts.motion && !pers.includes(parts.motion.player)) parts.motion = null;
      if (parts.near && !pers.includes(E.nearPlayer())) parts.near = false;
      const call = E.composeCall(parts);
      if (seen.has(call)) return;
      seen.add(call);
      try {
        const v = E.buildPlay({ id: play.id, extra: play.extra, personnel: persName, call });
        if (v.players[pos]) groups[group].push(v);
      } catch (e) { /* that combination can't be built (e.g. no F for a 3x run) */ }
    };

    tryAdd('mirror', Object.assign(base(), { side: E.mirrorSide(c.side) }));
    Object.keys(D.concepts).filter(k => k !== c.concept).forEach(k =>
      (D.concepts[k].sampleNumbers || []).forEach(n => tryAdd('concept', Object.assign(base(), { concept: k, number: n }))));
    Object.keys(D.formations).filter(f => f !== c.formation).forEach(f =>
      tryAdd('formation', Object.assign(base(), { formation: f })));
    (D.concepts[c.concept].sampleNumbers || []).forEach(n => tryAdd('number', Object.assign(base(), { number: n })));

    const chosen = [];
    const take = (list, sigFn, sigs) => {
      while (list.length && chosen.length < 3) {
        const v = list.shift(), s = sigFn(v);
        if (!sigs.has(s)) { sigs.add(s); chosen.push(v); return true; }
      }
      return false;
    };
    // Pass 1: round-robin over the three kinds, the quizzed player's picture must differ.
    const posSigs = new Set([sigPos(play, pos)]);
    const lists = ['mirror', 'concept', 'formation'].map(g => U.shuffle(groups[g]));
    let progress = true;
    while (chosen.length < 3 && progress) {
      progress = false;
      lists.forEach(l => { if (take(l, v => sigPos(v, pos), posSigs)) progress = true; });
    }
    take(U.shuffle(groups.number), v => sigPos(v, pos), posSigs);
    take(U.shuffle(groups.number), v => sigPos(v, pos), posSigs);
    // Pass 2: whole picture must differ.
    if (chosen.length < 3) {
      const allSigs = new Set([play, ...chosen].map(sigAll));
      const rest = U.shuffle([].concat(...Object.values(groups)));
      while (chosen.length < 3 && take(rest, sigAll, allSigs)) { /* keep taking */ }
    }
    return chosen.length === 3 ? chosen : null;
  }

  function create(play, pos) {
    // A team builder may make the wrong pictures itself (plays that are not written as calls).
    const B = E.builder();
    const wrong = B && B.variants ? B.variants(play, pos) : variants(play, pos);
    if (!wrong) return null;
    return {
      options: U.shuffle([{ play, ok: true }].concat(wrong.map(v => ({ play: v, ok: false })))),
      answered: null
    };
  }

  function render(q, body, api) {
    body.innerHTML =
      `<div class="qz-side top"><p class="qz-prompt">${U.esc(t('quiz.picture.prompt', { pos: q.pos }))}</p></div>` +
      '<div class="qz-main"><div class="pics">' + q.options.map((o, i) =>
        `<button type="button" class="pic" data-i="${i}" aria-label="${i + 1}"><div class="field"></div></button>`).join('') +
      '</div></div>';
    const btns = Array.from(body.querySelectorAll('.pic'));
    // Portrait: one picture per row, full width, so players get the full size. Landscape: 2x2 thumbnails.
    const portrait = window.matchMedia('(orientation: portrait)').matches;
    // All 4 pictures share one yard range (the union of their crops), so they are drawn at the same scale.
    const frame = portrait ? q.options.map(o => PB.Field.cropView(o.play)).reduce((a, b) => ({
      minX: Math.min(a.minX, b.minX), maxX: Math.max(a.maxX, b.maxX),
      minY: Math.min(a.minY, b.minY), maxY: Math.max(a.maxY, b.maxY) })) : null;
    q.ui = {
      fields: btns.map((b, i) => {
        const f = new PB.Field(b.querySelector('.field'));
        f.render(q.options[i].play, { showPaths: true, focus: q.pos, ghosts: false, defense: 'off', targets: false,
          minPx: portrait ? 28 : 0, frame });
        return f;
      })
    };
    const paint = () => btns.forEach((b, i) => {
      b.classList.toggle('correct', !!q.result && q.options[i].ok);
      b.classList.toggle('wrong', !!q.result && !q.options[i].ok && i === q.answered);
      b.disabled = !!q.result;
    });
    paint();
    body.querySelector('.pics').addEventListener('click', e => {
      const b = e.target.closest('.pic');
      if (!b || q.result) return;
      q.answered = +b.getAttribute('data-i');
      api.finish(q.options[q.answered].ok ? 'correct' : 'wrong');
      paint();
    });
  }

  function watch(q) {
    const i = q.options.findIndex(o => o.ok);
    q.ui.fields[i].animate();
  }

  PB.quiz.register('picture', { create, render, watch, variants });
})(window.PB = window.PB || {});
