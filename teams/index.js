/* The teams this app knows. Each one is a folder teams/<id>/ with its own team.js config.
 * The player's profile (js/profile.js) decides the team; ?team=<id> in a link only preselects it
 * on the code screen. Without a profile the default team loads under the entry screen.
 * Adding a team: add its id here, its join code, its folder, and its files to FILES in sw.js.
 */
(function (PB) {
  'use strict';
  PB.teams = {
    ids: ['varsity', 'jv'],
    default: 'varsity',
    // Join codes (entry screen + "Switch team"): case, spaces and dashes don't matter.
    codes: { 'HCF-VARSITY': 'varsity', 'HCF-JV': 'jv' },
    // The club: entry screen before the team is known (neutral look, logo).
    club: {
      logo: 'assets/icon-192.png',
      vars: {
        '--bg': '#000000', '--surface': '#16181f', '--surface-2': '#252833', '--border': '#383c4a',
        '--text': '#ffffff', '--muted': '#a9afbd', '--accent': '#3d8bfd', '--on-accent': '#ffffff',
        '--good': '#22c55e', '--bad': '#ff7a7a', '--bad-bg': 'rgba(255, 122, 122, .14)', '--radius': '16px'
      }
    }
  };
})(window.PB = window.PB || {});
