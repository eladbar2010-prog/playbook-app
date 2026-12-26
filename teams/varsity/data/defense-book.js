/* The varsity defense (4-4), from the team's defense drawings. Purely declarative; rules/defense.js builds it.
 * A call is composed like the coach calls it: front + stunt + blitz + cover ("OVER TANK MIKE COVER 3").
 *
 * Coordinates are written with the STRONG side on the right (yards; x from the ball, y past the line) and are
 * mirrored when the strong side is on the left. Two sides rules:
 *   RC always plays over the offense's left, LC over its right (they never switch).
 *   SE (strong end), T, J, S go to the strong side; WE (weak end), N, M, W to the weak side.
 * Gaps: '+A' = A gap on the strong side, '-B' = B gap on the weak side.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.defenseBook = {
    // order = drawing + picker order. DT / NT are shown as T and N (the id differs from the offense's T).
    order: ['SE', 'DT', 'NT', 'WE', 'J', 'S', 'M', 'W', 'RC', 'LC', 'FS'],
    labels: { DT: 'T', NT: 'N' },
    kinds: { SE: 'dl', DT: 'dl', NT: 'dl', WE: 'dl', J: 'lb', S: 'lb', M: 'lb', W: 'lb', RC: 'db', LC: 'db', FS: 'db' },
    box: ['SE', 'DT', 'NT', 'WE'],          // these see the zoomed view
    gapX: { A: 1, B: 3, C: 5, D: 8 },       // D = outside the last man

    /* A defense = { front, stunt, blitz, cover }; '' = none. Every part can go with every other one, except what
     * `blitzes[].not` forbids. The three lists below are the rows of the defense screen. */

    // text = the word in the call. man: receivers stay visible (faint) when no offensive play is on the field.
    covers: [
      { id: 'C1', text: 'COVER 1', man: true },
      { id: 'C3', text: 'COVER 3' },
      { id: 'STUBBY', text: 'STUBBY', man: true, trips: true }  // against trips only; replaces the called cover
    ],

    /* Where each front lines up and which gap each lineman has. The linebackers get the gaps that stay open,
     * from the strong side to the weak side (rules/defense.js).
     * 'AB' = two gaps: head-up on the guard, the linebacker behind him takes the one he leaves. */
    fronts: [
      { id: 'OVER', align: { SE: 5.3, DT: 2.7, NT: -1.3, WE: -5.3 }, gaps: { SE: '+C', DT: '+B', NT: '-A', WE: '-C' } },
      { id: 'INDIAN', align: { SE: 5.3, DT: 1.6, NT: -1.6, WE: -5.3 }, gaps: { SE: '+C', DT: '+A', NT: '-A', WE: '-C' } },
      { id: 'OUTLAW', align: { SE: 5.3, DT: 2.7, NT: -2.7, WE: -5.3 }, gaps: { SE: '+C', DT: '+B', NT: '-B', WE: '-C' } },
      { id: 'STACK', align: { SE: 5.3, DT: 2, NT: -2, WE: -5.3 }, gaps: { SE: '+C', DT: '+AB', NT: '-AB', WE: '-C' } }
    ],

    /* Line stunts: who changes gap, the way there (via) and the text (mate = the teammate he waits for).
     * trips = his job against trips when it is another one. delay = goes second, behind the other one. front = the front it is drawn with. */
    stunts: [
      { id: 'TANK', front: 'OVER', moves: {
        NT: { gap: '+A', key: 'dj.tankN' },
        DT: { gap: '-A', key: 'dj.tankT', delay: true, via: [[1.2, 2]] } } },
      { id: 'TWIST_STRONG', text: 'TWIST STRONG', front: 'OVER', moves: {
        DT: { gap: '+C', key: 'dj.twistT' },
        SE: { gap: '+A', key: 'dj.twistEnd', mate: 'DT', delay: true, via: [[3.6, 2.3], [1.8, 2.1]] } } },
      { id: 'WIDE_DOUBLE_TWIST', text: 'WIDE DOUBLE TWIST', front: 'OUTLAW', moves: {
        DT: { gap: '+C', key: 'dj.twistT' },
        SE: { gap: '+A', key: 'dj.twistEnd', mate: 'DT', delay: true, via: [[3.6, 2.3], [1.8, 2.1]] },
        NT: { gap: '-C', key: 'dj.twistT' },
        WE: { gap: '-A', key: 'dj.twistEnd', mate: 'NT', delay: true, via: [[-3.6, 2.3], [-1.8, 2.1]] } } },
      { id: 'ANCHOR', front: 'OVER', moves: {
        SE: { gap: '+D', key: 'dj.anchorEnd', trips: { gap: '+C', key: 'dj.slant' } }, // trips: J is out wide, C stays his
        DT: { gap: '+B', key: 'dj.slant' },
        NT: { gap: '+A', key: 'dj.slant' },
        WE: { gap: '-B', key: 'dj.slant' } } },
      { id: 'SLIDE', front: 'OVER', moves: {
        SE: { gap: '+C', key: 'dj.slant' },
        DT: { gap: '+A', key: 'dj.slant' },
        NT: { gap: '-A', key: 'dj.slant' },
        WE: { gap: '-C', key: 'dj.slant' } } },
      { id: 'SWITCH', front: 'OVER', moves: {
        DT: { gap: '+A', key: 'dj.switch', mate: 'NT' },
        NT: { gap: '-B', key: 'dj.switch', mate: 'DT' } } },
      { id: 'WIDE', front: 'INDIAN', moves: {
        DT: { gap: '+B', key: 'dj.wide' },
        NT: { gap: '-B', key: 'dj.wide' } } },
      { id: 'PINCH', front: 'STACK', moves: {
        DT: { gap: '+A', key: 'dj.pinch' },
        NT: { gap: '-A', key: 'dj.pinch' } } }
    ],

    // Blitzes: every man goes through his own run gap. front / stunt = the drawing. not: covers it can't go with.
    blitzes: [
      { id: 'JACK', who: ['J'] },
      { id: 'SAM', who: ['S'] },
      { id: 'MIKE', who: ['M'] },
      { id: 'WILL', who: ['W'] },
      { id: 'DOUBLE_RAM', text: 'DOUBLE RAM', who: ['S', 'M'], front: 'INDIAN', stunt: 'WIDE', not: ['C1'] } // C1: nobody left for the back
    ],
    base: { front: 'OVER', stunt: '', blitz: '', cover: '' },
    look: 'WOLF', tripsLook: 'TRIPS',       // the formation when no offensive play is picked

    // Zones (ovals).
    zones: {
      flat:     { x: 14,   y: 5,    rx: 6,   ry: 3.2 },
      hook:     { x: 5,    y: 8,    rx: 4.4, ry: 2.6 },
      middle:   { x: 0,    y: 8,    rx: 7,   ry: 2.6 },   // alone in the short middle: somebody blitzes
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
