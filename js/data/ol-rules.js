/* Offensive line rules, by SLOT (not by name). Purely declarative: the coach's corrections go here.
 * Slots: PST play-side tackle, PSG play-side guard, C center, BSG back-side guard, BST back-side tackle.
 * Play side: runs = the hole side, SPRINT OUT / BOOT = the sprint / boot side, BUBBLE = the bubble side,
 *            slide concepts = slideToward below.
 *
 * Block types (js/concepts/line.js draws them and picks the defender):
 *   drive   straight at the man in front          down    step inside, onto the man inside
 *   reach   step to the play side, then up         seal    step inside and wall him off
 *   double  two linemen on one DL (mate = the other slot); climb = who the climber takes next:
 *           'playLB' = the linebacker at the hole, 'nextLB' = the next one (ISO: the lead takes the first)
 *   climb   up to a linebacker                     slide   pass pro: step toward the slide side, 1 yd back
 *   pull    behind the line, then `to`: 'trap' first DL past the center on the play side,
 *           'holeLB' linebacker at the hole, 'playEnd' kick out the play-side end, 'lead' lead outside
 *   down with of: 'BSG' = take the man the back-side guard would have had (he pulls)
 * leave: 'playEnd' = nobody on the line blocks the play-side end on purpose (left for the kick-out).
 * Attached tight ends who don't run a route copy the tackle next to them.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  const RUN_DOUBLE = climb => ({
    PST: { type: 'double', mate: 'PSG', climb },
    PSG: { type: 'double', mate: 'PST' },
    C: { type: 'drive' }, BSG: { type: 'drive' }, BST: { type: 'seal' }
  });
  const ALL = type => ({ PST: { type }, PSG: { type }, C: { type }, BSG: { type }, BST: { type } });
  const ZONE = { PST: { type: 'reach' }, PSG: { type: 'reach' }, C: { type: 'reach' }, BSG: { type: 'reach' }, BST: { type: 'seal' } };

  PB.data.olRules = {
    // Pass-pro slide direction for STOPS / SWORDS / OUTS: 'call' = toward the call side (RT right, LT left),
    // 'away' = the other way.
    slideToward: 'call',

    concepts: {
      DIVE: RUN_DOUBLE('playLB'),
      ISO: RUN_DOUBLE('nextLB'),
      TRAP: {
        PST: { type: 'climb' }, PSG: { type: 'climb' },
        C: { type: 'down', of: 'BSG' },
        BSG: { type: 'pull', to: 'trap' },
        BST: { type: 'seal' }
      },
      POWER: {
        PST: { type: 'down' }, PSG: { type: 'down' }, C: { type: 'down', of: 'BSG' },
        BSG: { type: 'pull', to: 'holeLB' }, BST: { type: 'seal' },
        leave: 'playEnd'
      },
      COUNTER: {
        PST: { type: 'down' }, PSG: { type: 'down' }, C: { type: 'down' },
        BSG: { type: 'pull', to: 'playEnd' }, BST: { type: 'seal' },
        leave: 'playEnd'
      },
      PITCH: { PST: { type: 'reach' }, PSG: { type: 'pull', to: 'lead' }, C: { type: 'reach' }, BSG: { type: 'reach' }, BST: { type: 'seal' } },
      JET: ZONE,
      OPTION: ZONE,
      SPEED: ZONE,
      'SPRINT OUT': ALL('reach'),
      BOOT: ALL('reach'),
      BUBBLE: ALL('reach'),
      STOPS: ALL('slide'),
      SWORDS: ALL('slide'),
      OUTS: ALL('slide')
    }
  };
})(window.PB = window.PB || {});
