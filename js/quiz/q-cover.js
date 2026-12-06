/* Quiz type "Who do you cover?" (defense). The setup picks the defense (or mix), the play and my
 * defensive position; tap the offensive player you cover (or "Nobody" when nobody comes into your zone).
 * The answer comes from the team builder: play.cover[defender] = offensive id or null,
 * play.coverKind[defender] = 'man' | 'zone' | 'rush' (MAN = fixed man; zone = the first receiver
 * who enters the zone, from the route geometry; the rusher goes for the QB).
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const E = PB.engine;

  const available = (play, pos) => !!(play.defense && play.defense[pos] && play.entry);

  function create(play, pos) {
    const defs = PB.team.defenses || [];
    const chosen = PB.quiz.setup().def;
    const def = chosen && chosen !== 'mix' ? chosen : U.pick(defs);
    const p = E.buildPlay(play.entry, { defense: def });
    if (!p.cover || !(pos in p.cover)) return null;
    return { play: p, def, answer: p.cover[pos], kind: p.coverKind[pos], tapped: undefined };
  }

  // Why it's wrong: names the rule that decides (man / zone / rusher).
  function why(q) {
    const who = q.answer ? U.posName(q.answer) : '';
    if (q.kind === 'man') return { key: 'why.cover.man', params: { who } };
    if (q.kind === 'rush') return { key: 'why.cover.rush', params: { who } };
    return q.answer ? { key: 'why.cover.zone', params: { who } } : { key: 'why.cover.nobody' };
  }

  function render(q, body, api) {
    const play = q.play;
    body.innerHTML =
      `<div class="qz-side top"><p class="qz-prompt">${U.esc(t('quiz.cover.prompt', { def: t('dname.' + q.def), pos: U.posName(q.pos) }))}</p>` +
      `<div class="cover-actions"><button type="button" class="btn" data-c="nobody">${U.esc(t('quiz.cover.nobody'))}</button></div></div>` +
      '<div class="qz-main"><div class="field qz-field"></div></div>';
    const el = body.querySelector('.qz-field');
    const field = new PB.Field(el, {
      onTap(pid) {
        if (q.result || !pid || !play.players[pid]) return; // only offensive players
        answer(pid);
      }
    });
    q.ui = { field };
    field.render(play, { showPaths: true, focus: q.pos, targets: false, fill: true });

    const paint = () => {
      field.clearOverlay();
      body.querySelector('.cover-actions').hidden = !!q.result;
      if (!q.result) return;
      const r = (field.radius[q.answer] || 1) + 0.9;
      if (q.tapped && q.tapped !== q.answer) {
        const m = field.shownAt(q.tapped);
        field.addOverlay(PB.Field.ringMarkup(m.x, m.y, 'bad', (field.radius[q.tapped] || 1) + 0.9));
      }
      if (q.answer) { const a = field.shownAt(q.answer); field.addOverlay(PB.Field.ringMarkup(a.x, a.y, 'ok', r)); }
    };
    const answer = pid => {
      q.tapped = pid;
      const ok = pid === q.answer;
      api.finish(ok ? 'correct' : 'wrong', ok ? null : why(q));
      paint();
      field.animate();
    };
    body.querySelector('[data-c="nobody"]').addEventListener('click', () => { if (!q.result) answer(null); });
    paint();
  }

  PB.quiz.register('cover', { create, render, available, defense: true, watch: q => q.ui.field.animate() });
})(window.PB = window.PB || {});
