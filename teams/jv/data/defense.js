/* JV defenses (5 players: C, C, SS, FS, R). Purely declarative. Everyone aligns `depth` yards from the ball.
 * Defender ids are unique (CL / CR = the two C's); `labels` is what the field shows.
 *   man: the offensive player he covers (MAN = fixed assignment).
 *   zone: his zone (zones below); he covers the first receiver who comes into it, else keeps dropping.
 *   rush: rushes the QB.
 *   x: where he lines up (a man defender lines up on his man).
 * Zones: soft shaded ovals. x, y = center, rx / ry = half width / half depth (yards).
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.defense = {
    depth: 7,
    order: ['CL', 'SS', 'R', 'FS', 'CR'],
    labels: { CL: 'C', CR: 'C' },
    zones: {
      shortLeft:  { x: -8,    y: 5,  rx: 4.5,  ry: 4.5 },
      shortRight: { x: 8,     y: 5,  rx: 4.5,  ry: 4.5 },
      deepLeft:   { x: -6.25, y: 14, rx: 6.25, ry: 4.5 },
      deepRight:  { x: 6.25,  y: 14, rx: 6.25, ry: 4.5 },
      hetsLeft:   { x: -8.5,  y: 5,  rx: 4,    ry: 4.5 },
      hetsMiddle: { x: 0,     y: 5,  rx: 4.5,  ry: 4.5 },
      hetsRight:  { x: 8.5,   y: 5,  rx: 4,    ry: 4.5 },
      deepMiddle: { x: 0,     y: 14, rx: 11,   ry: 4.5 }
    },
    sets: {
      // MAN: C on X, C on Z, FS on Y, SS on S. R rushes the QB.
      MAN:   { CL: { man: 'X' }, CR: { man: 'Z' }, FS: { man: 'Y' }, SS: { man: 'S' }, R: { rush: true, x: 0 } },
      // 2-2: corners take the short outside zones, SS and FS split the deep halves.
      '2-2': { CL: { zone: 'shortLeft', x: -10 }, CR: { zone: 'shortRight', x: 10 },
               SS: { zone: 'deepLeft', x: -5 }, FS: { zone: 'deepRight', x: 5 }, R: { rush: true, x: 0 } },
      // HETS 3-1: three short zones (C, SS, C), FS deep middle.
      HETS:  { CL: { zone: 'hetsLeft', x: -10 }, SS: { zone: 'hetsMiddle', x: 0 }, CR: { zone: 'hetsRight', x: 10 },
               FS: { zone: 'deepMiddle', x: -3 }, R: { rush: true, x: 3 } }
    },
    rushSpots: [2.5, -2.5, 4, -4],   // R moves here if his spot is taken
    keepDropping: 4                  // a zone defender with nobody in his zone drops this much more
  };
})(window.PB = window.PB || {});
