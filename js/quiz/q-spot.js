/* Quiz type "Where do you line up?" — everyone is on the field except you; tap your spot.
 * The view is cropped to the formation: its width, ~8 yd behind and ~5 yd past the line, and every
 * player is drawn at the full minimum size (close players are nudged apart for display, js/field.js).
 * Correct within 2.5 yards of where your spot is drawn (the gap the others leave for you).
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const TOLERANCE = 2.5;
  // Yards behind / past the line, beside the widest player; edge: room for a full-size circle at the border.
  const CROP = { back: 8, deep: 5, side: 3, edge: 2.5 };

  function create() { return { tap: null }; }

  // Yard range: the whole formation (you included), never smaller than the crop above.
  function frameOf(play) {
    const P = play.order.map(id => play.players[id]);
    const xs = P.map(p => p.x0), ys = P.map(p => p.y0);
    return {
      minX: Math.min(-8, Math.min.apply(null, xs) - CROP.side), maxX: Math.max(8, Math.max.apply(null, xs) + CROP.side),
      minY: Math.min(-CROP.back, Math.min.apply(null, ys) - CROP.edge), maxY: Math.max(CROP.deep, Math.max.apply(null, ys) + CROP.edge)
    };
  }

  function render(q, body, api) {
    const play = api.play;
    body.innerHTML =
      `<div class="qz-side top"><p class="qz-prompt">${U.esc(t('quiz.spot.prompt', { pos: q.pos }))}</p></div>` +
      '<div class="qz-main"><div class="field qz-field tappable"></div></div>';
    // Where the gap for you is drawn (display nudges included); kept on the question for tests.
    const spotNow = () => (q.spot = field.shownAt(q.pos));

    const show = () => {
      field.clearOverlay();
      if (!q.tap) return;
      const spot = spotNow(), ok = U.dist(q.tap, spot) <= TOLERANCE;
      field.addOverlay(
        PB.Field.lineMarkup(q.tap, spot, 'ov-gap') +
        PB.Field.markerMarkup(spot.x, spot.y, 'ov-answer', q.pos, field.radius[q.pos]) +
        PB.Field.markerMarkup(q.tap.x, q.tap.y, 'ov-tap ' + (ok ? 'ok' : 'bad'), '', 0.6));
    };

    const field = new PB.Field(body.querySelector('.qz-field'), {
      onPoint(x, y) {
        if (q.result) return;
        q.tap = { x, y };
        const d = U.dist(q.tap, spotNow());
        api.finish(d <= TOLERANCE ? 'correct' : 'wrong', { key: 'quiz.spot.detail', params: { d: d.toFixed(1) } });
        show();
      }
    });
    field.render(play, { showPaths: false, hide: q.pos, view: PB.quiz.viewFor(q.pos), defense: 'off',
      frame: frameOf(play), strictMin: true, minPx: 28 });
    spotNow();
    show();
  }

  PB.quiz.register('spot', { create, render });
})(window.PB = window.PB || {});
