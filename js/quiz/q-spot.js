/* Quiz type "Where do you line up?" — everyone is on the field except you; tap your spot.
 * Correct within 2.5 yards of the pre-snap (pre-motion) spot.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const TOLERANCE = 2.5;

  function create() { return { tap: null }; }

  function render(q, body, api) {
    const play = api.play;
    const p = play.players[q.pos];
    const spot = { x: p.x0, y: p.y0 };
    body.innerHTML =
      `<div class="qz-side top"><p class="qz-prompt">${U.esc(t('quiz.spot.prompt', { pos: q.pos }))}</p></div>` +
      '<div class="qz-main"><div class="field qz-field tappable"></div></div>';

    const show = () => {
      field.clearOverlay();
      if (!q.tap) return;
      const ok = U.dist(q.tap, spot) <= TOLERANCE;
      field.addOverlay(
        PB.Field.lineMarkup(q.tap, spot, 'ov-gap') +
        PB.Field.markerMarkup(spot.x, spot.y, 'ov-answer', q.pos) +
        PB.Field.markerMarkup(q.tap.x, q.tap.y, 'ov-tap ' + (ok ? 'ok' : 'bad'), '', 0.6));
    };

    const field = new PB.Field(body.querySelector('.qz-field'), {
      onPoint(x, y) {
        if (q.result) return;
        q.tap = { x, y };
        const d = U.dist(q.tap, spot);
        api.finish(d <= TOLERANCE ? 'correct' : 'wrong', { key: 'quiz.spot.detail', params: { d: d.toFixed(1) } });
        show();
      }
    });
    field.render(play, { showPaths: false, hide: q.pos, view: PB.quiz.viewFor(q.pos), fill: true });
    show();
  }

  PB.quiz.register('spot', { create, render });
})(window.PB = window.PB || {});
