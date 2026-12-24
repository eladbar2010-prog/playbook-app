/* The JV playbook: formation + one route per player. Purely declarative.
 * A route is a name from data/routes.js, or { r: name, dir: 'left' | 'right' } when the play gives the direction.
 * X runs a go unless the play says otherwise; S runs toward the concept side. qb = the QB's text key.
 * qbRoute = the Q runs this route instead of the drop. snap = the snapper's text key (default: snap to the QB).
 * pitches = who gets the ball after the snap, in order; t = when he has it (0–1 of the play). Default: the Q.
 * extra: true = a variant, listed after its play without a number.
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.calls = [
    { id: 1, call: 'DAGGER', formation: 'DEFAULT',
      routes: { X: 'go', S: { r: 'flat', dir: 'right' }, Y: 'go', Z: 'in10' } },
    { id: 2, call: 'FLOOD R', formation: 'DEFAULT',
      routes: { X: 'go', S: { r: 'flat', dir: 'right' }, Y: { r: 'out10', dir: 'right' }, Z: 'go' } },
    { id: 3, call: 'PINNUY', formation: 'PINNUY', qb: 'qb.pinnuy',
      routes: { X: 'go', Y: 'go', Z: 'go', S: 'option' } },
    { id: 'P-S', extra: true, call: 'PINNUY SLOT', formation: 'PINNUY', qb: 'qb.pinnuy',
      routes: { X: 'go', Y: 'option', Z: 'go', S: 'go' } },
    { id: 'P-O', extra: true, call: 'PINNUY OUTSIDE', formation: 'PINNUY', qb: 'qb.pinnuy',
      routes: { X: 'sitIn', Y: 'go', Z: 'sitIn', S: 'go' } },
    { id: 4, call: 'POST AND OUT', formation: 'DEFAULT',
      routes: { X: 'post', S: { r: 'out5', dir: 'left' }, Y: 'hitch', Z: 'hitch' } },
    { id: 5, call: 'MESH', formation: 'DEFAULT',
      routes: { X: 'post', S: { r: 'slant', dir: 'right' }, Y: { r: 'out10', dir: 'right' }, Z: { r: 'slantUnder', dir: 'left' } } },
    { id: 6, call: 'AMY', formation: 'DEFAULT',
      routes: { X: { r: 'slant', dir: 'right' }, S: { r: 'out5', dir: 'left' }, Y: { r: 'in10', dir: 'left' }, Z: 'post' } },
    { id: 7, call: 'KAFUL', formation: 'DEFAULT',
      routes: { X: 'go', S: { r: 'slantOut', dir: 'left' }, Y: { r: 'out10', dir: 'right' }, Z: { r: 'slant', dir: 'left' } } },
    { id: 8, call: 'Z REVERSE FLOOD', formation: 'DEFAULT', qb: 'qb.reverse',
      routes: { X: { r: 'slant', dir: 'right' }, S: { r: 'out10', dir: 'right' }, Y: 'go', Z: { r: 'reverse', dir: 'left' } } },
    { id: 9, call: 'POST AND WHEEL', formation: 'DEFAULT',
      routes: { X: 'hitch', S: 'hitch', Y: { r: 'wheel', dir: 'right' }, Z: 'post' } },
    { id: 10, call: 'SHORTY', formation: 'SHORTY', qb: 'qb.shorty',
      routes: { X: 'post', S: { r: 'slant', dir: 'right' }, Z: { r: 'slant', dir: 'left' }, Y: { r: 'swing', dir: 'left' } } },
    // S pitches to X, X to Y, Y to Q; Q throws.
    { id: 11, call: 'YOGI', formation: 'YOGI', qb: 'qb.yogi', qbRoute: 'yogiQ', snap: 'asg.snapPitch',
      pitches: [{ to: 'X', t: 0.2 }, { to: 'Y', t: 0.34 }, { to: 'Q', t: 0.45 }],
      routes: { X: 'yogiX', S: 'yogiS', Y: 'yogiY', Z: 'yogiZ' } }
  ];
})(window.PB = window.PB || {});
