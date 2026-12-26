/* Play numbering, route shapes and concept parameters. Purely declarative;
 * the rules that use them live in teams/varsity/rules/run.js and pass.js.
 * Hole and pass-series directions are fixed (odd = left, even = right), independent of RT/LT.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.numbering = {
    // Run numbers (2 digits). First digit = ball carrier ('JET' = the JET motion player).
    carriers: { 1: 'QB', 2: 'T', 3: 'F', 4: 'JET' },
    // Concept implied by the first digit when the call names none ("48 X JET").
    impliedConcept: { 4: 'JET' },
    // Second digit = hole. Value = x of the hole.
    holes: { 1: -1, 2: 1, 3: -3, 4: 3, 5: -5, 6: 5, 7: -8, 8: 8 },
    gaps:  { 1: 'A', 2: 'A', 3: 'B', 4: 'B', 5: 'C', 6: 'C', 7: 'EDGE', 8: 'EDGE' },
    // A 9 in front of a run number = that run with a pass option (TORO): 921 = 21, 932 = 32.
    optionPrefix: '9',
    // Pass series. dir: -1 = left, 1 = right. fakeHole: the run hole a BOOT fakes.
    pass: {
      60:  { series: 'stops' },
      61:  { series: 'swords' },
      63:  { series: 'outs' },
      71:  { series: 'sprint', dir: -1 },
      72:  { series: 'sprint', dir: 1 },
      90:  { series: 'bubble' },
      621: { series: 'boot', dir: 1, fakeHole: '1' },
      622: { series: 'boot', dir: -1, fakeHole: '2' }
    }
  };

  /* Route shapes. Each point is either
   *   { dx, y }    dx = yards toward the receiver's own sideline (negative = inside), y = absolute depth
   *   { cross, y } x = cross yards on the play side of the ball (used to cross the field)
   * toward: 'playSide' = "outside" means toward the play-side sideline, whichever side he starts on.
   * blockFirst: { dy, t } = block first (short bar drawn dy yards ahead, held until time t), then run the route.
   */
  PB.data.routes = {
    comeback:  { pts: [{ dx: 0, y: 12 }, { dx: 2, y: 10 }] },
    corner:    { pts: [{ dx: 0, y: 10 }, { dx: 6, y: 16 }] },
    in:        { pts: [{ dx: 0, y: 10 }, { dx: -10, y: 10 }] },
    drag:      { pts: [{ dx: 0, y: 2.5 }, { cross: 12, y: 3 }] },
    flat:      { toward: 'playSide', pts: [{ dx: 1, y: 1 }, { dx: 6, y: 2 }] },
    // block-and-release: block 1–2 seconds (blockFirst: hold spot dy ahead, reached at time t), then the flat
    blockFlat: { toward: 'playSide', blockFirst: { dy: 0.7, t: 0.35 }, pts: [{ dx: 2, y: 1 }, { dx: 7, y: 2 }] },
    stop:      { pts: [{ dx: 0, y: 8 }, { dx: -0.8, y: 7 }] },
    sword:     { pts: [{ dx: 0, y: 1.5 }, { dx: -5, y: 6.5 }] },
    go:        { pts: [{ dx: 0, y: 16 }] },
    fade:      { pts: [{ dx: 1.5, y: 5 }, { dx: 2.5, y: 16 }] },
    out:       { pts: [{ dx: 0, y: 5 }, { dx: 5, y: 5 }] },
    post:      { pts: [{ dx: 0, y: 10 }, { dx: -5, y: 16 }] },
    crosser:   { pts: [{ dx: 0, y: 4 }, { cross: 14, y: 15 }] },
    // whip: 3–4 steps angled inside (like a slant) to ~3 yd, plant, turn back OUTSIDE (his own sideline), flat at ~3 yd
    whip:      { pts: [{ dx: -2, y: 3 }, { dx: 6, y: 3 }] },
    // TORO: quick routes while the back runs
    slant:     { pts: [{ dx: 0, y: 3 }, { dx: -7, y: 5.5 }] },
    hitch:     { pts: [{ dx: -1, y: 6 }, { dx: -1.8, y: 5 }] },
    quickFlat: { pts: [{ dx: 1, y: 1 }, { dx: 8, y: 2.5 }] },
    bubble:    { pts: [{ dx: 2, y: -3.5 }, { dx: 5, y: -3 }, { dx: 7, y: 0.5 }] }
  };

  const RUN = { blockDepth: 1.2, carryDepth: 8, meshT: 0.28, stalkDepth: 4,
    fake: { dx: 5, y: -5.5 },   // QB fake after a handoff, away from the hole
    edge: { dx: 5, y: -2 } };   // spare back blocks the play-side edge

  // rule = function name in teams/varsity/rules/*.js. sampleNumbers = numbers the quiz may use for variants.
  PB.data.concepts = {
    // ---- Runs ----
    DIVE:    Object.assign({ type: 'run', rule: 'dive', meshT: 0.2, deepBlockY: 6, sampleNumbers: ['21', '22', '23', '24'] }, RUN),
    TRAP:    Object.assign({ type: 'run', rule: 'trap', sampleNumbers: ['21', '22', '23', '24'] }, RUN),
    ISO:     Object.assign({ type: 'run', rule: 'iso', leadDepth: 4.5, leadT: 0.6, sampleNumbers: ['21', '22', '23', '24', '31', '32'] }, RUN),
    POWER:   Object.assign({ type: 'run', rule: 'power', sampleNumbers: ['23', '24', '25', '26'] }, RUN),
    COUNTER: Object.assign({ type: 'run', rule: 'counter', meshT: 0.34, leadDepth: 4.5, sampleNumbers: ['23', '24', '25', '26'] }, RUN),
    PITCH:   Object.assign({ type: 'run', rule: 'pitch', sampleNumbers: ['27', '28'] }, RUN),
    JET:     Object.assign({ type: 'run', rule: 'jet', meshT: 0.18, sampleNumbers: ['47', '48'] }, RUN),
    OPTION:  Object.assign({ type: 'run', rule: 'option', sampleNumbers: ['17', '18'] }, RUN),
    SPEED:   Object.assign({ type: 'run', rule: 'option', sampleNumbers: ['17', '18'] }, RUN),

    // TRAP + pass option. option = routes by where a receiver stands on his side (rule: R.toro in run.js).
    TORO:    Object.assign({ type: 'run', rule: 'toro', sampleNumbers: ['921', '922', '931', '932'],
      option: { tight: 'quickFlat', slot: 'bubble', outside: 'slant', alone: 'hitch', wing: 'hitch' } }, RUN),
    // QB run. aimX: where the hole really opens (between the down block and the kick-out).
    BASH:    Object.assign({ type: 'run', rule: 'bash', aimX: 3.2, leadDepth: 4.5, sampleNumbers: ['15', '16'] }, RUN),

    /* ---- Passes: SLOT ORDER ----
     * slots.runners = who runs routes (never QB, T or linemen). At the snap (after motion) they are
     * sorted by x, starting from the PLAY-SIDE sideline, and get the routes in that order:
     *   order: [...]          ordered concept; fewer runners -> routes dropped from the END
     *   each: 'route'         everyone runs the same route (symmetric)
     *   ends + between        the two outermost runners (one per side) / everyone between them
     *   innermost + nextOut   BUBBLE: only the DETACHED receivers on the play side count (not attached
     *                         ends, wings or backs); the innermost runs `innermost`, the next one out
     *                         gets the block `nextOut` (an assignment key)
     * slots.playSide: 'number' = from the pass number (71 left, 72 right, 621 right, 622 left),
     *                 'twoDetached' = the side with two (or more) detached receivers; both sides -> strength side,
     *                 absent = symmetric.
     * slots.byPlayer: { route: { attached, receiver, back } } = the route that player type runs instead
     *                 (attached = attached end, receiver = any other receiver, back = backfield / F).
     */
    STOPS:  { type: 'pass', rule: 'dropback', blockDepth: 1.2, sampleNumbers: ['60'],
      slots: { runners: ['X', 'Y', 'Z', 'H'], each: 'stop' } },
    SWORDS: { type: 'pass', rule: 'dropback', blockDepth: 1.2, sampleNumbers: ['61'],
      slots: { runners: ['X', 'Y', 'Z', 'H'], each: 'sword' } },
    OUTS:   { type: 'pass', rule: 'dropback', blockDepth: 1.2, sampleNumbers: ['63'],
      slots: { runners: ['X', 'Y', 'Z', 'H', 'F'], ends: 'fade', between: 'out' } },
    'SPRINT OUT': {
      type: 'pass', rule: 'sprintOut',
      slots: { playSide: 'number', runners: ['X', 'Y', 'Z', 'H', 'F'], order: ['comeback', 'corner', 'drag', 'in'] },
      // QB: ~2-yard drop, then lateral to x = ±7, y ≈ -5. dx = toward the sprint side.
      qbPath: [{ dx: 0.5, y: -6 }, { dx: 7, y: -5 }],
      edge: { outside: 1.5, y: -0.4 },     // T: outside the last man on the line, near the LOS
      blockDepth: 1.2,
      sampleNumbers: ['71', '72']
    },
    BUBBLE: {
      type: 'pass', rule: 'bubble',
      slots: { playSide: 'twoDetached', runners: ['X', 'Y', 'Z', 'H'], innermost: 'bubble', nextOut: 'asg.blockBubble' },
      blockInDx: 1.5, blockDepth: 1.2, edge: { dx: 5, y: -2 },
      tProtect: { dx: 1.6, dy: 0.4 },  // T: next to the QB, away from the bubble side
      sampleNumbers: ['90']
    },
    BOOT: {
      type: 'pass', rule: 'boot',
      slots: { playSide: 'number', runners: ['X', 'Y', 'Z', 'H', 'F'], order: ['go', 'flat', 'crosser', 'post'],
        // Routes come ONLY from slot order (after motion). The one per-player change, the flat slot:
        //   flat slot: TE blocks 1–2 s then releases to the flat; a receiver runs the WHIP; a back runs the flat.
        byPlayer: { flat: { attached: 'blockFlat', receiver: 'whip' } } },
      qbEnd: { dx: 9, y: -4.5 },  // ~7 yards outside the tackle, curved path
      blockDepth: 1.2, meshT: 0.2,
      sampleNumbers: ['621', '622']
    }
  };
})(window.PB = window.PB || {});
