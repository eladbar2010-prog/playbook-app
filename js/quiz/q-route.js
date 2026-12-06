/* Quiz type "What's your route?" — 4 answers, each a small route drawing + its name.
 * The choices come from the team builder (PB.engine.builder().routeChoices(play, pos)):
 * [{ label, pts, branches?, stemEnd?, ok }], every drawing from the player's own spot.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const E = PB.engine;
  const F = () => PB.Field;

  function available(play, pos) {
    const a = play.assign[pos];
    return !!(play.paths[pos] && a && a.cat !== 'qb' && E.builder() && E.builder().routeChoices);
  }

  function create(play, pos) {
    const B = E.builder();
    const choices = B && B.routeChoices ? B.routeChoices(play, pos) : null;
    if (!choices || choices.length < 2) return null;
    return { options: U.shuffle(choices), answered: null };
  }

  // Small drawing: the route in its own box (yards, downfield up), start dot, dashed option branches.
  function mini(o) {
    const all = o.pts.concat(...(o.branches || []));
    const xs = all.map(p => p.x), ys = all.map(p => p.y), pad = 1.6;
    const minX = Math.min.apply(null, xs) - pad, maxX = Math.max.apply(null, xs) + pad;
    const minY = Math.min.apply(null, ys) - pad, maxY = Math.max.apply(null, ys) + pad;
    const w = Math.max(maxX - minX, 9), h = Math.max(maxY - minY, 7);
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const vb = `${(cx - w / 2).toFixed(2)} ${(-cy - h / 2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`;
    let s = '';
    if (o.branches) {
      s += F().pathMarkup(o.pts.slice(0, o.stemEnd + 1), o.kind || 'route', 'none', 'mini-path');
      o.branches.forEach(b => { s += F().pathMarkup(b, o.kind || 'route', 'arrow', 'mini-path mini-opt'); });
    } else s += F().pathMarkup(o.pts, o.kind || 'route', 'arrow', 'mini-path');
    const p0 = o.pts[0];
    s += `<circle class="mini-start" cx="${p0.x.toFixed(2)}" cy="${(-p0.y).toFixed(2)}" r="1.1"/>`;
    return `<svg class="mini" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${s}</svg>`;
  }

  function render(q, body, api) {
    const play = api.play;
    body.innerHTML =
      '<div class="qz-main"><div class="field qz-field"></div></div>' +
      `<div class="qz-side"><p class="qz-prompt">${U.esc(t('quiz.route.prompt', { pos: U.posName(q.pos) }))}</p>` +
      '<div class="answers route-answers"></div></div>';
    const field = new PB.Field(body.querySelector('.qz-field'));
    q.ui = { field };
    field.render(play, { showPaths: !!q.result, focus: q.pos, targets: false });

    const box = body.querySelector('.answers');
    const paint = () => {
      box.innerHTML = q.options.map((o, i) => {
        let cls = 'answer route-answer';
        if (q.result) cls += o.ok ? ' correct' : i === q.answered ? ' wrong' : '';
        return `<button type="button" class="${cls}" data-i="${i}"${q.result ? ' disabled' : ''}>` +
          `${mini(o)}<span class="route-name">${U.esc(o.label)}</span></button>`;
      }).join('');
    };
    paint();
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b || q.result) return;
      q.answered = +b.getAttribute('data-i');
      api.finish(q.options[q.answered].ok ? 'correct' : 'wrong');
      paint();
      field.render(play, { showPaths: true, focus: q.pos, targets: false }); // reveal
      field.animate();
    });
  }

  PB.quiz.register('route', { create, render, available, watch: q => q.ui.field.animate() });
})(window.PB = window.PB || {});
