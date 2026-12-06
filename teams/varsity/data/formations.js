/* Personnel groupings, base alignment and formations.
 * Purely declarative. Units are yards:
 *   x = lateral (0 = ball, + = offense's right), y = depth (0 = LOS, - = backfield).
 * Formations are written in their RT version exactly as in the team's diagrams;
 * the engine mirrors everything (x -> -x) for LT.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  // Personnel: color name -> code + skill players on the field (besides QB and the line).
  PB.data.personnel = {
    White: { code: '11', color: '#f2f2f2', players: ['T', 'Y', 'X', 'Z', 'H'] },
    Gold:  { code: '12', color: '#d9a520', players: ['T', 'Y', 'H', 'X', 'Z'] },
    Green: { code: '21', color: '#2fa84f', players: ['T', 'F', 'Y', 'X', 'Z'] },
    Black: { code: '22', color: '#151515', players: ['T', 'F', 'Y', 'H', 'Z'] }
  };

  // Base alignment shared by every formation.
  // Line labels (LT/LG/C/RG/RT) are fixed names, independent of the play side.
  PB.data.base = {
    line: {
      LT: { x: -4, y: -1 },
      LG: { x: -2, y: -1 },
      C:  { x: 0,  y: -1 },
      RG: { x: 2,  y: -1 },
      RT: { x: 4,  y: -1 }
    },
    // Backs with a fixed spot. always = on the field in every play (the QB); the others only
    // when their personnel has them.
    backs: {
      QB: { x: 0, y: -4, always: true },
      T:  { x: 0, y: -7 }
    },
    // The "F spot" beside the QB (id = the back who stands there). |x| only. Without NEAR it is
    // on the side OPPOSITE the formation strength (the RT/LT side); with NEAR on the strength side.
    fSpot: { id: 'F', x: 2, y: -4.5 }
  };

  /* Formations (RT version).
   *   personnel: personnel groups this formation is used with (first = default).
   *   players:   receiver spots. attached = tight to the line. wing = just outside the end, 1 yard off
   *              the line (not attached, but not a wide receiver either). fSpot = stands on the F spot.
   *   variants:  per-personnel changes, picked by the call's personnel color.
   * F (when in the personnel) is always placed on the F spot by the NEAR rule.
   */
  PB.data.formations = {
    WOLF: {
      personnel: ['White'],
      players: {
        Y: { x: 6,   y: -1, attached: true },
        Z: { x: 20,  y: -2 },
        X: { x: -20, y: -1 },   // on the line
        H: { x: -12, y: -2.5 }  // slot
      }
    },
    GOAT: {
      personnel: ['Gold'],
      players: {
        Y: { x: 6,   y: -1, attached: true },
        Z: { x: 20,  y: -2 },
        H: { x: -6,  y: -1, attached: true },
        X: { x: -20, y: -2 }
      }
    },
    GRIZZLY: {
      personnel: ['Green'],
      players: {
        Y: { x: 6,   y: -1, attached: true },
        Z: { x: 18,  y: -2 },   // Z wide on the Y side
        X: { x: -18, y: -2 }    // X wide on the other side
      }
    },
    TRIPS: {
      personnel: ['White'],
      players: {
        Y: { x: -6, y: -1, attached: true },
        H: { x: 10, y: -2.5 },
        X: { x: 14, y: -2.5 },
        Z: { x: 19, y: -1 }
      }
    },
    // TREY: trips to the strength side where #3 (the innermost) is a tight end (Y attached).
    TREY: {
      personnel: ['Gold', 'White'],
      // 11 personnel: Z wide (#1), H slot (#2), Y attached (#3); weak side X wide on the line.
      players: {
        X: { x: -17, y: -1 },   // on the line
        Y: { x: 6,   y: -1, attached: true },
        H: { x: 10,  y: -2 },   // slot
        Z: { x: 17,  y: -2 }
      },
      variants: {
        // 12 personnel: X is the slot (#2); H is the second tight end, attached on the weak side
        // (mirror spot of Y). Still 7 on the line: 5 + Y + H.
        Gold: { players: { X: { x: 10, y: -2 }, H: { x: -6, y: -1, attached: true } } }
      }
    },
    TWINS: {
      personnel: ['Green', 'Gold'],
      players: {
        Z: { x: 18, y: -1 },
        X: { x: 13, y: -2 },
        Y: { x: -6, y: -1, attached: true }
      },
      variants: {
        // 12 personnel: H is a wing just outside Y, 1 yard off the line (still 7 on the line). No F.
        Gold: { players: { H: { x: -8, y: -2, wing: true } } }
      }
    },
    BEAR: {
      personnel: ['Black'],
      players: {
        H: { x: -6, y: -1, attached: true },
        Y: { x: 6,  y: -1, attached: true },
        Z: { x: 17, y: -2 }
      }
    }
  };
})(window.PB = window.PB || {});
