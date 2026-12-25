/* The varsity defense (4-4), from the team's defense drawings. Purely declarative; rules/defense.js builds it.
 * A call is composed like the coach calls it: front + stunt + blitz + cover ("OVER TANK MIKE COVER 3").
 *
 * Coordinates are written with the STRONG side on the right (yards; x from the ball, y past the line) and are
 * mirrored when the strong side is on the left. Two sides rules:
 *   RE and RC always play over the offense's left, LE and LC over its right (they never switch).
 *   T, J, S go to the strong side; N, M, W to the weak side.
 * Gaps: '+A' = A gap on the strong side, '-B' = B gap on the weak side.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.defenseBook = {
    // order = drawing + picker order. DT / NT are shown as T and N (the id differs from the offense's T).
    order: ['RE', 'DT', 'NT', 'LE', 'J', 'S', 'M', 'W', 'RC', 'LC', 'FS'],
    labels: { DT: 'T', NT: 'N' },
    kinds: { RE: 'dl', DT: 'dl', NT: 'dl', LE: 'dl', J: 'lb', S: 'lb', M: 'lb', W: 'lb', RC: 'db', LC: 'db', FS: 'db' },
    box: ['RE', 'DT', 'NT', 'LE'],          // these see the zoomed view
    gapX: { A: 1, B: 3, C: 5, D: 8 },       // D = outside the last man

    calls: [
      // words = the stunt part of the call (stunt picker); line = without the blitz (against trips).
      { id: 'over-c3', text: 'OVER COVER 3', front: 'OVER', cover: 'C3' },
      { id: 'over-tank-mike-c3', text: 'OVER TANK MIKE COVER 3', front: 'OVER', stunt: 'TANK', blitz: 'M', cover: 'C3', words: 'TANK MIKE', line: 'TANK' },
      { id: 'over-twist-sam-c1', text: 'OVER TWIST STRONG SAM COVER 1', front: 'OVER', stunt: 'TWIST_STRONG', blitz: 'S', cover: 'C1',
        words: 'TWIST STRONG SAM', line: 'TWIST STRONG' }
    ],

    /* The COVERAGE list. look: the formation when no offensive play is picked. calls: the calls the stunt picker offers (first = picked at the start; '' = no stunt).
     * man: receivers stay visible (faint) when no offensive play is on the field. trips: only against trips. */
    covers: [
      { id: 'cover-1', text: 'COVER 1', look: 'WOLF', calls: ['over-twist-sam-c1'], man: true },
      { id: 'cover-3', text: 'COVER 3', look: 'WOLF', calls: ['over-c3', 'over-tank-mike-c3'] },
      { id: 'stubby', text: 'STUBBY', look: 'TRIPS', calls: ['over-c3', 'over-tank-mike-c3', 'over-twist-sam-c1'], man: true, trips: true }
    ],

    // Where the front lines up and which gap each lineman has. end+ / end- = the strong / weak side end.
    // The gap nobody on the line takes on each side belongs to the inside linebacker of that side.
    fronts: {
      OVER: {
        align: { 'end+': 5.3, DT: 2.7, NT: -1.3, 'end-': -5.3 },
        gaps: { 'end+': '+C', DT: '+B', NT: '-A', 'end-': '-C' }
      }
    },

    // Line stunts: who changes gap, the way there (via) and the text. delay = goes second, behind the other one.
    stunts: {
      TANK: {
        NT: { gap: '+A', key: 'dj.tankN' },
        DT: { gap: '-A', key: 'dj.tankT', delay: true, via: [[1.2, 2]] }
      },
      TWIST_STRONG: {
        DT: { gap: '+C', key: 'dj.twistT' },
        'end+': { gap: '+A', key: 'dj.twistEnd', delay: true, via: [[3.6, 2.3], [1.8, 2.1]] }
      }
    },

    // Zones (ovals).
    zones: {
      flat:     { x: 14,   y: 5,    rx: 6,   ry: 3.2 },
      hook:     { x: 5,    y: 8,    rx: 4.4, ry: 2.6 },
      middle:   { x: 0,    y: 8,    rx: 7,   ry: 2.6 },   // hook alone: the other inside linebacker blitzes
      deepSide: { x: 17.5, y: 14.3, rx: 8,   ry: 2.7 },
      deepMid:  { x: 0,    y: 14.3, rx: 8.5, ry: 2.7 }
    },

    /* Offensive looks. call = formation words for the engine; strong: 1 = the RT/LT side is the strong side,
     * -1 = the other one (TWINS: the tight end and the wing are across from the two receivers).
     * trips: the cover becomes STUBBY and blitzes are off. swap: S walks up outside, J plays inside.
     * align: linebackers and FS. corner: depth of the corners; tight = his spot over a lone tight end / wing.
     */
    looks: [
      { id: 'WOLF', personnel: 'White', strong: 1, corner: 5,
        align: { J: [8.5, 3], S: [3.6, 5], M: [-3.4, 5], W: [-9.5, 5], FS: [0, 11] } },
      { id: 'GOAT', personnel: 'Gold', strong: 1, corner: 5,
        align: { J: [8.4, 2.6], S: [3.7, 4.8], M: [-3.2, 4.8], W: [-8.5, 2.6], FS: [0, 11] } },
      { id: 'TWINS', personnel: 'Gold', strong: -1, corner: 4.5, swap: true,
        align: { S: [7.4, 1.4], J: [3.4, 4.8], M: [-1.8, 4.8], W: [-9.5, 4.5], FS: [-3, 11] } },
      { id: 'TREY', personnel: 'Gold', strong: 1, trips: true, corner: 4,
        align: { J: [10.6, 4], S: [6, 5], M: [0, 5], W: [-6.3, 5], FS: [6.5, 10] } },
      { id: 'TRIPS', personnel: 'White', strong: 1, trips: true, corner: 4,
        align: { J: [14, 4.5], S: [6, 5], M: [0, 5], W: [-6.3, 6], FS: [10.3, 9.5] } }
    ],
    tightCorner: { x: 3, y: 3 }   // outside a tight end / wing who is alone on his side
  };
})(window.PB = window.PB || {});
