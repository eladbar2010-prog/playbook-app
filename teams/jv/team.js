/* JV team config: 5v5 flag, ages 10–14. Open with ?team=jv. Purely declarative.
 * Plays are built by rules/build.js (builder 'routes'): formation + one route per player + a defense.
 * No offensive line: no box view, no blocking rules. Progress is saved under jv.* keys only.
 */
(function (PB) {
  'use strict';
  PB.teams.define({
    id: 'jv',
    name: 'JV Flag',
    format: { game: 'flag', players: 5 },
    languages: ['he', 'en'],          // first = default
    storagePrefix: 'jv.',             // jv.lang, jv.myPos, jv.points, jv.stars, ... (never the varsity pb.* keys)
    builder: 'routes',
    manifest: 'manifest.json',        // home-screen install opens ?team=jv

    // Players. Offense Q, S (snapper), X, Y, Z; defense C, C (CL / CR), SS, FS, R.
    qb: 'Q',
    center: 'S',                      // at the ball, snaps (drawn as a square)
    linemen: [],
    order: ['S', 'Q', 'X', 'Y', 'Z'],
    positions: ['Q', 'S', 'X', 'Y', 'Z', 'CL', 'CR', 'SS', 'FS', 'R'],
    personnelOrder: [],
    defenses: ['MAN', '2-2', 'HETS'], // picked in the play view and in the quiz
    legend: ['route', 'carry', 'option', 'zone'],
    glossary: {},

    // Field: ~25 yards wide, no hash marks. Defense always drawn as (gray) circles; defenders can be tapped.
    field: {
      sideline: 12.5, hash: 0, numberInset: 1.1,
      view: { minX: -13.5, maxX: 13.5, minY: -9, maxY: 18.5 },
      area: { minY: -35, maxY: 55 },
      box: { minX: -10, maxX: 10, minY: -4.5, maxY: 7.5 },
      portrait: { back: 8, deep: 17, side: 2 },
      defenseFull: true, tapDefense: true,
      ballSpot: { x: 0, y: -1.7 },     // just behind the snapper, so his letter stays readable
      minPx: 34                        // big players for small screens
    },
    engine: { maxX: 12.2, minY: -10, maxY: 18.5, motionSpeed: 11 },

    quiz: {
      positions: ['X', 'Y', 'Z', 'S', 'CL', 'CR', 'SS', 'FS', 'R'], // never the QB
      defense: ['CL', 'CR', 'SS', 'FS', 'R'],                      // these get "Who do you cover?"
      types: ['route', 'draw', 'picture', 'cover'],
      fallback: 'route',
      length: 10,
      pickPlay: true,
      mix: { skill: { route: 3, draw: 3, picture: 2, cover: 0 }, defense: { route: 0, draw: 0, picture: 0, cover: 1 } },
      // Points per correct answer (a retry earns less), stars per play at 1 / 3 / 5 correct answers.
      gamify: { points: 10, retryPoints: 5, stars: [1, 3, 5] }
    },

    theme: {
      color: '#2a1b6e',
      vars: {
        '--bg': '#2a1b6e', '--surface': '#3a2a8f', '--surface-2': '#4b39b0', '--border': '#6a57d6',
        '--text': '#ffffff', '--muted': '#cfc7ff', '--accent': '#ffcf1a', '--on-accent': '#2a1b6e',
        '--good': '#2ee68a', '--bad': '#ff6b8b', '--good-bg': 'rgba(46, 230, 138, .2)', '--bad-bg': 'rgba(255, 107, 139, .18)',
        '--radius': '22px',
        '--header-bg': 'rgba(42, 27, 110, .97)', '--dot-border': 'rgba(255, 255, 255, .5)',
        '--tool-bg': 'rgba(42, 27, 110, .8)', '--tool-border': 'rgba(255, 255, 255, .35)',
        '--term-active': 'rgba(255, 207, 26, .3)', '--backdrop': 'rgba(10, 5, 40, .6)',
        '--shadow': 'rgba(0, 0, 0, .45)', '--shadow-soft': 'rgba(0, 0, 0, .4)', '--ios-icon': '#4cc9f0',
        // Field: bright grass, gray defense
        '--field-bg': '#23a043', '--field-stripe-1': '#2fb54f', '--field-stripe-2': '#29a948',
        '--field-line': '#fff', '--los': '#4cc9f0', '--ball': '#8a4b1c', '--ball-stroke': '#fff',
        '--player': '#ffffff', '--player-line': '#ffffff', '--player-stroke': '#2a1b6e', '--player-label': '#2a1b6e',
        '--ring': '#ffcf1a',
        '--def-body': '#c3c8d4', '--def-stroke': '#6b7280', '--def-label': '#374151', '--def-label-faint': '#e5e7eb',
        '--def-path': '#eef0f5',
        '--zone': 'rgba(255, 255, 255, .14)', '--zone-stroke': 'rgba(255, 255, 255, .4)', '--zone-hl': 'rgba(255, 207, 26, .3)',
        '--target': '#ff4d6d', '--target-then': '#ff6b8b', '--target-text': '#ffb3c1', '--unblocked': '#ffd1d1',
        '--path-route': '#ffffff', '--path-block': '#ffffff', '--path-carry': '#ff3b5c',
        '--path-fake': '#d6dcff', '--path-motion': '#ffcf1a',
        '--path-mine': '#ffcf1a', '--path-correct': '#fff', '--mark': '#fff',
        // Gamify
        '--star': '#ffcf1a', '--star-off': 'rgba(255, 255, 255, .25)',
        '--confetti-0': '#ff4d6d', '--confetti-1': '#ffcf1a', '--confetti-2': '#2ee68a', '--confetti-3': '#4cc9f0'
      }
    },
    css: ['theme.css'],

    files: {
      data: ['data/strings.js', 'data/formations.js', 'data/routes.js', 'data/defense.js', 'data/calls.js', 'data/glossary.js'],
      rules: ['rules/build.js']
    }
  });
})(window.PB = window.PB || {});
