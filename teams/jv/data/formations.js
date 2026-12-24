/* JV flag (5v5) formations. Purely declarative. Yards: x = left/right from the ball
 * (negative = left, offense's view), y = depth (0 = line of scrimmage, negative = behind it).
 * Offense: Q (quarterback), S (snapper, at the ball), X, Y, Z.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.formations = {
    // DAGGER, FLOOD R, MESH, AMY, KAFUL, POST AND OUT, POST AND WHEEL, Z REVERSE FLOOD
    DEFAULT: { players: { X: { x: -10, y: 0 }, S: { x: 0, y: 0 }, Y: { x: 5, y: 0 }, Z: { x: 10, y: 0 }, Q: { x: 0, y: -5 } } },
    PINNUY:  { players: { X: { x: -10, y: 0 }, Y: { x: -5, y: 0 }, S: { x: 0, y: 0 }, Z: { x: 10, y: 0 }, Q: { x: 0, y: -5 } } },
    // Q on the line as a slot, gets a side snap; Y in the backfield.
    SHORTY:  { players: { X: { x: -10, y: 0 }, S: { x: 0, y: 0 }, Q: { x: 3, y: 0 }, Z: { x: 10, y: 0 }, Y: { x: 1, y: -4 } } },
    // Everyone on the line; Q is the wide man on the left and loops back for the last pitch.
    YOGI:    { players: { Q: { x: -10, y: 0 }, X: { x: -5, y: 0 }, S: { x: 0, y: 0 }, Y: { x: 5, y: 0 }, Z: { x: 10, y: 0 } } }
  };

  // Q: where he sets up after the drop (5–7 yards; never less than 5). SHORTY: quick throw from the line.
  PB.data.qb = {
    drop: { y: -6.5 },
    quick: { dy: -2 }        // SHORTY (Q on the line): steps back 2 yards and throws fast
  };
})(window.PB = window.PB || {});
