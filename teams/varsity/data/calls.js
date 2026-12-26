/* The playbook: calls are stored as text; everything else is derived by the engine.
 * Order = display order. extra: true = listed after its color group, shown without a number.
 * Motion may be written before or after the number ("22 TRAP X SUB").
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.calls = [
    // White (11)
    { id: 1,  personnel: 'White', call: 'WOLF RT 22 DIVE' },
    { id: 2,  personnel: 'White', call: 'WOLF LT 21 TRAP' },
    { id: 3,  personnel: 'White', call: 'TRIPS RT 60 STOPS' },
    { id: 4,  personnel: 'White', call: 'TRIPS LT 48 X JET' },
    { id: 5,  personnel: 'White', call: 'WOLF LT Z BUS 22 ISO' },
    { id: 6,  personnel: 'White', call: 'WOLF RT 72 SPRINT OUT' },
    { id: 7,  personnel: 'White', call: 'TRIPS LT 22 TRAP X SUB' },
    { id: 8,  personnel: 'White', call: 'WOLF RT 61 SWORDS' },
    { id: 9,  personnel: 'White', call: 'WOLF LT 27 PITCH' },
    { id: 10, personnel: 'White', call: 'WOLF RT 621 BOOT' },
    { id: 41, personnel: 'White', call: 'WOLF RT 921 TORO' },
    { id: 42, personnel: 'White', call: 'TRIPS RT 921 TORO' },
    { id: 43, personnel: 'White', call: 'WOLF RT 15 BASH' },
    { id: 44, personnel: 'White', call: 'TRIPS RT 16 BASH' },
    { id: 'W-x', extra: true, personnel: 'White', call: 'WOLF LT Z BUS 621 BOOT' },

    // Gold (12)
    { id: 11, personnel: 'Gold', call: 'GOAT LT 622 BOOT' },
    { id: 12, personnel: 'Gold', call: 'GOAT RT 71 SPRINT OUT' },
    { id: 13, personnel: 'Gold', call: 'TWINS LT 63 OUTS' },
    { id: 14, personnel: 'Gold', call: 'TWINS RT 621 BOOT' },
    { id: 15, personnel: 'Gold', call: 'TREY RT 61 SWORDS' },
    { id: 16, personnel: 'Gold', call: 'TREY LT 48 Z JET' },
    { id: 17, personnel: 'Gold', call: 'TREY RT 90 BUBBLE' },
    { id: 18, personnel: 'Gold', call: 'TREY LT Z CAB 23 POWER' },
    { id: 19, personnel: 'Gold', call: 'GOAT LT Z BUS 21 ISO' },
    { id: 20, personnel: 'Gold', call: 'GOAT RT X JET 21 DIVE' },
    { id: 45, personnel: 'Gold', call: 'GOAT RT 921 TORO' },
    { id: 46, personnel: 'Gold', call: 'TWINS LT 922 TORO' },
    { id: 47, personnel: 'Gold', call: 'TREY RT 921 TORO' },
    { id: 48, personnel: 'Gold', call: 'GOAT RT 15 BASH' },
    { id: 49, personnel: 'Gold', call: 'TWINS LT 15 BASH' },
    { id: 50, personnel: 'Gold', call: 'TREY LT 16 BASH' },
    { id: 'G-x', extra: true, personnel: 'Gold', call: 'GOAT RT Z BUS 622 BOOT' },

    // Green (21)
    { id: 21, personnel: 'Green', call: 'GRIZZLY RT 24 POWER' },
    { id: 22, personnel: 'Green', call: 'GRIZZLY LT 26 COUNTER' },
    { id: 23, personnel: 'Green', call: 'GRIZZLY NEAR LT 21 ISO' },
    { id: 24, personnel: 'Green', call: 'GRIZZLY NEAR RT 28 PITCH' },
    { id: 25, personnel: 'Green', call: 'TWINS LT 90 BUBBLE' },
    { id: 26, personnel: 'Green', call: 'TWINS RT 31 TRAP' },
    { id: 27, personnel: 'Green', call: 'TWINS NEAR LT 22 ISO' },
    { id: 28, personnel: 'Green', call: 'GRIZZLY RT 60 STOPS' },
    { id: 29, personnel: 'Green', call: 'GRIZZLY LT 621 BOOT' },
    { id: 30, personnel: 'Green', call: 'GRIZZLY NEAR RT 32 DIVE' },
    { id: 31, personnel: 'Green', call: 'TWINS RT 72 SPRINT OUT' },
    { id: 32, personnel: 'Green', call: 'TWINS LT 48 X JET' },
    { id: 34, personnel: 'Green', call: 'GRIZZLY LT 18 SPEED' },
    { id: 51, personnel: 'Green', call: 'GRIZZLY NEAR LT 932 TORO' },
    { id: 52, personnel: 'Green', call: 'TWINS LT 932 TORO' },
    { id: 53, personnel: 'Green', call: 'GRIZZLY RT 15 BASH' },
    { id: 54, personnel: 'Green', call: 'TWINS NEAR LT 15 BASH' },

    // Black (22)
    { id: 35, personnel: 'Black', call: 'BEAR LT 25 COUNTER' },
    { id: 36, personnel: 'Black', call: 'BEAR RT 21 ISO' },
    { id: 37, personnel: 'Black', call: 'BEAR LT 24 POWER' },
    { id: 38, personnel: 'Black', call: 'BEAR RT 71 SPRINT OUT' },
    { id: 39, personnel: 'Black', call: 'BEAR LT 63 OUTS' },
    { id: 40, personnel: 'Black', call: 'BEAR RT Z CAB 621 BOOT' },
    { id: 55, personnel: 'Black', call: 'BEAR NEAR LT 932 TORO' },
    { id: 56, personnel: 'Black', call: 'BEAR RT 15 BASH' }
  ];
})(window.PB = window.PB || {});
