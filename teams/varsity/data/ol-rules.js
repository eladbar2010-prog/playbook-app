/* Offensive line rules, by SLOT (not by name), from the team's diagrams. Purely declarative:
 * the coach's corrections go here.
 * Slots: PST play-side tackle, PSG play-side guard, C center, BSG back-side guard, BST back-side tackle.
 * Play side: runs = the hole side, SPRINT OUT / BOOT = the sprint / boot side, BUBBLE = the bubble side,
 *            STOPS / SWORDS / OUTS = slideToward below.
 *
 * A slot rule: { type, target?, ... }
 *   type    drive | down | reach | seal | hinge | climb | slide | double | pull
 *           drive + run: true = block like a run play (BOOT fake)
 *           slide + dir: 'call' (the slideToward side) | 'away' (away from the play side)
 *           double + mate: the other slot; climb: who the climber takes after (only on the climber's rule);
 *           stay: true instead of climb = both stay on the down lineman
 *           pull + to: 'trap' | 'hole' (up through the hole) | 'kick' (kick out the end) | 'lead' (lead outside)
 *   target  who he blocks (else the type picks the closest fit):
 *           'end' the END on his side, 'playEnd' the play-side END, 'playLB' the play-side outside linebacker,
 *           'backLB' the back-side outside linebacker, 'nearLB' the closest linebacker, 'holeLB' the linebacker
 *           closest to the hole, 'nextMan' = holeLB, or the safety behind him
 *           when a play-side TE climbs to the linebacker, or a defender label ('M', 'NT', ...). of: 'BSG' = the man the BSG would have had.
 *   ifTE    the rule to use instead when an attached TE stands on his side.
 * Concept options:
 *   leave: 'playEnd'  nobody on the line blocks him (left for the kick-out)
 *   read: 'playEnd' | 'backLB'   nobody blocks him: the QB reads him (marked in red)
 *   te: { play, back } rules for attached TEs without a route (play side / back side); missing = copy the tackle
 *   lead: 'M'         the lead blocker (F) takes this defender
 *   tTarget: 'playEnd'  the T's block takes this defender
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  const DOUBLE_DIVE = {
    PST: { type: 'drive', target: 'end', ifTE: { type: 'climb', target: 'holeLB' } },
    PSG: { type: 'double', mate: 'C', climb: 'holeLB' }, C: { type: 'double', mate: 'PSG' },
    BSG: { type: 'double', mate: 'BST', climb: 'holeLB' }, BST: { type: 'double', mate: 'BSG' },
    te: { play: { type: 'drive', target: 'end' }, back: { type: 'drive', target: 'end' } }
  };
  const SLIDE_CALL = { PST: { type: 'slide', dir: 'call' }, PSG: { type: 'slide', dir: 'call' }, C: { type: 'slide', dir: 'call' },
    BSG: { type: 'slide', dir: 'call' }, BST: { type: 'slide', dir: 'call' } };
  const REACH_SEAL = { PST: { type: 'reach' }, PSG: { type: 'reach' }, C: { type: 'reach' }, BSG: { type: 'reach' }, BST: { type: 'seal' } };

  PB.data.olRules = {
    // STOPS / SWORDS / OUTS slide: 'call' = toward the call side (RT right, LT left), 'away' = the other way.
    slideToward: 'call',

    concepts: {
      TRAP: {
        PST: { type: 'drive', target: 'playEnd' },
        PSG: { type: 'climb', target: 'playLB' },
        C: { type: 'down', of: 'BSG' },
        BSG: { type: 'pull', to: 'trap' },
        BST: { type: 'climb', target: 'M' },
        te: { play: { type: 'climb', target: 'nearLB' }, back: { type: 'climb', target: 'nearLB' } }
      },
      POWER: {
        PST: { type: 'double', mate: 'PSG', climb: 'holeLB' }, PSG: { type: 'double', mate: 'PST' },
        C: { type: 'down', of: 'BSG' },
        BSG: { type: 'pull', to: 'hole', target: 'M' },
        BST: { type: 'hinge', target: 'end' },
        leave: 'playEnd',
        te: { play: { type: 'climb', target: 'nearLB' } }
      },
      COUNTER: {
        PST: { type: 'climb', target: 'playLB' },
        PSG: { type: 'down' }, C: { type: 'down' },
        BSG: { type: 'pull', to: 'kick', target: 'playEnd' },
        BST: { type: 'seal' },
        te: { play: { type: 'down', target: 'end' } },
        lead: 'M'
      },
      // TORO (diagrams WOLF RT 921, GRIZZLY NEAR LT 932, TWINS LT 932): TRAP, but the back-side tackle takes the end.
      TORO: {
        PST: { type: 'drive', target: 'playEnd' },
        PSG: { type: 'climb', target: 'holeLB' },
        C: { type: 'down', of: 'BSG' },
        BSG: { type: 'pull', to: 'trap' },
        BST: { type: 'drive', target: 'end' },
        read: 'backLB'
      },
      // BASH (diagram WOLF RT 15): PST + PSG down on the inside man, C kicks out the end, BST leads through the hole.
      BASH: {
        PST: { type: 'double', mate: 'PSG', stay: true }, PSG: { type: 'double', mate: 'PST' },
        C: { type: 'pull', to: 'kick', target: 'playEnd' },
        BSG: { type: 'drive' },
        BST: { type: 'pull', to: 'hole', target: 'M' },
        te: { play: { type: 'climb', target: 'nearLB' }, back: { type: 'drive', target: 'end' } },
        lead: 'nextMan'
      },
      DIVE: DOUBLE_DIVE,
      ISO: Object.assign({ lead: 'M' }, DOUBLE_DIVE),
      PITCH: {
        PST: { type: 'reach', target: 'playEnd' },
        PSG: { type: 'pull', to: 'lead' },
        C: { type: 'reach' }, BSG: { type: 'reach' },
        BST: { type: 'climb', target: 'backLB' },
        te: { back: { type: 'drive', target: 'end' } }
      },
      OPTION: {
        PST: { type: 'down' }, PSG: { type: 'drive' }, C: { type: 'drive' }, BSG: { type: 'drive' }, BST: { type: 'drive' },
        read: 'playEnd',
        te: { play: { type: 'climb', target: 'nearLB' } }
      },
      'SPRINT OUT': {
        PST: { type: 'slide', dir: 'away' }, PSG: { type: 'slide', dir: 'away' }, C: { type: 'slide', dir: 'away' },
        BSG: { type: 'slide', dir: 'away' }, BST: { type: 'slide', dir: 'away' },
        tTarget: 'playEnd'
      },
      BOOT: {
        PST: { type: 'drive', run: true }, PSG: { type: 'drive', run: true }, C: { type: 'drive', run: true },
        BSG: { type: 'drive', run: true }, BST: { type: 'drive', run: true }
      },
      STOPS: SLIDE_CALL,
      SWORDS: SLIDE_CALL,
      OUTS: SLIDE_CALL,
      // BUBBLE (team diagram WOLF RT 90 BUBBLE): every lineman and attached TE blocks forward, angled to
      // the bubble side, on the nearest down lineman. Nobody climbs.
      BUBBLE: { PST: { type: 'reach' }, PSG: { type: 'reach' }, C: { type: 'reach' }, BSG: { type: 'reach' }, BST: { type: 'reach' },
        te: { play: { type: 'reach' }, back: { type: 'reach' } } },
      JET: REACH_SEAL
    }
  };
  PB.data.olRules.concepts.SPEED = PB.data.olRules.concepts.OPTION;
})(window.PB = window.PB || {});
