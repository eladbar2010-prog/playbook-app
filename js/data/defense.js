/* Default defensive front (4-3), like the team's diagrams. Purely declarative.
 * RT version (offense strength to the right); the engine mirrors it for LT.
 * Labels are the team's: RE NT DT LE (line), W M J (linebackers), RC LC (corners), F S (safeties).
 * kind: dl = down lineman, lb = linebacker, db = defensive back.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.defense = {
    order: ['RE', 'NT', 'DT', 'LE', 'W', 'M', 'J', 'RC', 'LC', 'F', 'S'],
    players: {
      RE: { kind: 'dl', x: -5.6, y: 1 },   // end, just outside the left tackle
      NT: { kind: 'dl', x: -0.8, y: 1 },   // shaded on the center (weak side)
      DT: { kind: 'dl', x: 2.8,  y: 1 },   // on the strong-side guard (outside shade)
      LE: { kind: 'dl', x: 5.6,  y: 1 },   // end, just outside the right tackle
      W:  { kind: 'lb', x: -4,   y: 5 },
      M:  { kind: 'lb', x: 0.5,  y: 5 },
      J:  { kind: 'lb', x: 4,    y: 5 },
      F:  { kind: 'db', x: -8,   y: 11 },
      S:  { kind: 'db', x: 8,    y: 11 },
      // Corners line up over the widest receiver on their side (side -1 = offense's left in RT).
      RC: { kind: 'db', corner: -1, y: 6, x: -12 },  // x = used when nobody is on that side
      LC: { kind: 'db', corner: 1,  y: 6, x: 12 }
    }
  };
})(window.PB = window.PB || {});
