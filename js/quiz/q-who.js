/* Quiz type "Who do you block?" — for linemen, and anyone whose job in the call is a block.
 * Box view (linemen) or full field, pre-snap, no paths, defense fully drawn. Tap the defender you block.
 * Double team: the DL is the first answer, then "and then?" asks for the linebacker he climbs to.
 * Reveal: your block drawn with its arrow/bar and the right defender(s) ringed.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const TAP = 2.6; // yards: a tap this close to a defender picks him

  const available = (play, pos) => {
    const a = play.assign[pos];
    return !!(a && a.cat === 'block' && a.target && play.paths[pos]);
  };

  function create(play, pos) {
    if (!available(play, pos)) return null;
    const a = play.assign[pos];
    return { target: a.target, then: a.then || null, taps: [] };
  }

  function render(q, body, api) {
    const play = api.play;
    const needThen = () => q.then && q.taps.length === 1 && q.taps[0] === q.target && !q.result;
    body.innerHTML =
      `<div class="qz-side top"><p class="qz-prompt"></p></div>` +
      '<div class="qz-main"><div class="field qz-field tappable"></div></div>';
    const prompt = body.querySelector('.qz-prompt');

    const paint = () => {
      prompt.textContent = needThen() ? t('quiz.who.then') : t('quiz.who.prompt', { pos: q.pos });
      field.clearOverlay();
      // A hollow ring just outside the tapped defender: his letter (top layer) stays readable.
      q.taps.forEach((id, i) => {
        const d = field.defPos(id), ok = id === (i === 0 ? q.target : q.then);
        field.addOverlay(PB.Field.ringMarkup(d.x, d.y, ok ? 'ok' : 'bad', field.defRadius() + 0.35));
      });
    };
    const reveal = () => {
      field.render(play, { showPaths: true, only: q.pos, focus: q.pos, view: PB.quiz.viewFor(q.pos), defense: 'full', fill: true });
      paint();
    };

    const field = new PB.Field(body.querySelector('.qz-field'), {
      onPoint(x, y) {
        if (q.result) return;
        const id = field.defenderAt(x, y, TAP);
        if (!id) return; // missed every defender: let him tap again
        q.taps.push(id);
        const first = q.taps[0] === q.target;
        if (!first) api.finish('wrong', detail());
        else if (!q.then) api.finish('correct', detail());
        else if (q.taps.length === 2) api.finish(q.taps[1] === q.then ? 'correct' : 'wrong', detail());
        if (q.result) reveal(); else paint();
      }
    });
    const detail = () => (q.then
      ? { key: 'quiz.who.detailThen', params: { def: q.target, lb: q.then } }
      : { key: 'quiz.who.detail', params: { def: q.target } });

    if (q.result) reveal();
    else {
      field.render(play, { showPaths: false, focus: q.pos, targets: false, view: PB.quiz.viewFor(q.pos), defense: 'full', fill: true });
      paint();
    }
    q.ui = { field };
  }

  PB.quiz.register('who', { create, render, available, watch: q => q.ui.field.animate() });
})(window.PB = window.PB || {});
