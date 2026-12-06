/* Pre-snap motions. Generic: they work for any receiver letter and any formation.
 * end.side:   'same'  = stays on the side he started on, 'other' = crosses the formation.
 * end.anchor: 'ball'  = dx yards from the ball (toward end.side),
 *             'end'   = dx yards outside the outermost man on the line on that side.
 * path:       'direct' = straight line, 'deep' = loops behind the QB and the T at deepY.
 * speed:      multiplier of the normal motion speed.
 * fakeWithoutBall: in a play where he doesn't get the ball, he keeps running across (a fake).
 * End spots keep ~2 yards from the line/QB so circles never sit on top of each other.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.motions = {
    CAB: { speed: 1,   path: 'direct', end: { side: 'same',  anchor: 'end',  dx: 2, y: -2.8 } },
    BUS: { speed: 1,   path: 'direct', end: { side: 'other', anchor: 'ball', dx: 3, y: -3 } },
    JET: { speed: 1.7, path: 'direct', end: { side: 'same',  anchor: 'ball', dx: 3, y: -3 }, fakeWithoutBall: true },
    SUB: { speed: 1,   path: 'deep', deepY: -8.5, end: { side: 'other', anchor: 'ball', dx: 4, y: -5 } }
  };
})(window.PB = window.PB || {});
