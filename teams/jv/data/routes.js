/* JV route library. Purely declarative; the builder (rules/build.js) turns a route into points.
 * Every route is drawn from the player's own spot. dx = yards toward the route's break side, dy = yards upfield.
 *   side: 'in'  = toward the middle of the field, 'out' = toward the sideline,
 *         'dir' = the direction the play gives (left / right). A play may always give a direction
 *         (S stands at the ball, so his in / out needs one).
 *   branches: option route: after the stem (pts) every branch is a choice; drawn dashed.
 *   kind: 'carry' = ball carrier (red). handoff = index in pts where he takes the ball.
 * Depths: hitch 5, quick slant 3 steps, flat 3–5, "5 out / in" = 5, "10 out / in" = 10.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.routes = {
    go:         { side: 'out', pts: [{ dx: 0, dy: 14 }] },
    post:       { side: 'in',  pts: [{ dx: 0, dy: 6 }, { dx: 5, dy: 13 }] },
    slant:      { side: 'in',  pts: [{ dx: 0, dy: 2 }, { dx: 6, dy: 7 }] },
    // MESH: Z's slant crosses under S's slant.
    slantUnder: { side: 'in',  pts: [{ dx: 0, dy: 1.5 }, { dx: 13, dy: 4.5 }] },
    slantOut:   { side: 'out', pts: [{ dx: 0, dy: 2 }, { dx: 5, dy: 6 }] },
    hitch:      { side: 'in',  pts: [{ dx: 0, dy: 5 }, { dx: 0.6, dy: 4 }] },
    flat:       { side: 'out', pts: [{ dx: 1.5, dy: 1.5 }, { dx: 6, dy: 3.5 }] },
    out5:       { side: 'out', pts: [{ dx: 0, dy: 5 }, { dx: 5, dy: 5 }] },
    out10:      { side: 'out', pts: [{ dx: 0, dy: 10 }, { dx: 5, dy: 10 }] },
    in5:        { side: 'in',  pts: [{ dx: 0, dy: 5 }, { dx: 6, dy: 5 }] },
    in10:       { side: 'in',  pts: [{ dx: 0, dy: 10 }, { dx: 6, dy: 10 }] },
    wheel:      { side: 'out', pts: [{ dx: 2, dy: 1.5 }, { dx: 5, dy: 3 }, { dx: 6.3, dy: 6 }, { dx: 6.3, dy: 14 }] },
    swing:      { side: 'dir', pts: [{ dx: 3, dy: -0.6 }, { dx: 7, dy: 0.5 }, { dx: 10, dy: 2.5 }] },
    // Option: 5 yards, then 5 in or 5 out by the defender's shade.
    option:     { side: 'in',  pts: [{ dx: 0, dy: 5 }], branches: [[{ dx: 5, dy: 5 }], [{ dx: -5, dy: 5 }]] },
    // 5 in, then sit in the hole or keep running the in.
    sitIn:      { side: 'in',  pts: [{ dx: 0, dy: 5 }, { dx: 4, dy: 5 }], branches: [[{ dx: 4.6, dy: 4.2 }], [{ dx: 10, dy: 5 }]] },
    // Z REVERSE: behind the Q, takes the handoff, around the other side.
    reverse:    { side: 'dir', kind: 'carry', handoff: 1,
      pts: [{ dx: 5, dy: -4.5 }, { dx: 8.5, dy: -7.5 }, { dx: 14, dy: -6.5 }, { dx: 18, dy: -2 }, { dx: 20, dy: 6 }] }
  };

  // Route quiz: routes offered as wrong answers (each one a different idea).
  PB.data.routeQuiz = ['go', 'post', 'slant', 'slantOut', 'hitch', 'flat', 'out5', 'out10', 'in5', 'in10', 'wheel'];

  // Timing: a route of this many yards takes the whole play; the snap is at t = 0.08.
  PB.data.timing = { routeYards: 22, snap: 0.08, qbDrop: 0.3 };
})(window.PB = window.PB || {});
