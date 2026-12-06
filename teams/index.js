/* The teams this app knows. Each one is a folder teams/<id>/ with its own team.js config.
 * Pick one with ?team=<id> in the address; no parameter = the default team.
 * Adding a team: add its id here, its folder, and its files to FILES in sw.js.
 */
(function (PB) {
  'use strict';
  PB.teams = {
    ids: ['varsity', 'jv'],
    default: 'varsity'
  };
})(window.PB = window.PB || {});
