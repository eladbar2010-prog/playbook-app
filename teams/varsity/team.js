/* Varsity team config: 11-man tackle. Everything the shared engine needs to know about this team.
 * Loaded by js/team.js (no ?team= in the address = this team). Purely declarative.
 * Team data lives in teams/varsity/data/, the play rules (concepts, line) in teams/varsity/rules/.
 */
(function (PB) {
  'use strict';
  PB.teams.define({
    id: 'varsity',
    name: 'Varsity',
    format: { game: 'tackle', players: 11 },
    languages: ['he', 'en'],         // first = default
    storagePrefix: 'pb.',            // localStorage keys: pb.lang, pb.myPos, pb.showDef, pb.iosHintOff

    // Players. order = drawing order on the field; positions = the "My position" list.
    qb: 'QB',                        // never quizzed
    center: 'C',                     // square body, snaps the ball
    linemen: ['LT', 'LG', 'C', 'RG', 'RT'], // see the box view
    order: ['LT', 'LG', 'C', 'RG', 'RT', 'QB', 'T', 'F', 'X', 'Y', 'Z', 'H'],
    positions: ['QB', 'T', 'F', 'X', 'Y', 'Z', 'H', 'LT', 'LG', 'C', 'RG', 'RT'],
    personnelOrder: ['White', 'Gold', 'Green', 'Black'],

    // Call words: RT = the formation as drawn, LT = mirrored. NEAR moves the F-spot back.
    call: { sides: { RT: 1, LT: -1 }, defaultSide: 'RT', near: 'NEAR' },
    glossary: { numberTerm: 'numbering' }, // play numbers in a call link to this entry

    // Field (yards). view = full view, area = grass drawn around it, box = the linemen's view.
    field: {
      sideline: 26.67, hash: 3.08,
      view: { minX: -27, maxX: 27, minY: -10.5, maxY: 16.5 },
      area: { minY: -35, maxY: 55 },
      box: { minX: -10, maxX: 10, minY: -4.5, maxY: 7.5 },
      portrait: { back: 8, deep: 12, side: 3 }
    },
    // Paths stay inside these limits; normal motion speed in yards per second.
    engine: { maxX: 25.5, minY: -10, maxY: 16, motionSpeed: 11 },

    quiz: {
      positions: ['X', 'Z', 'H', 'Y', 'T', 'F', 'LT', 'LG', 'C', 'RG', 'RT'], // never the QB
      types: ['job', 'picture', 'spot', 'draw', 'who'],
      length: 10,
      // How often each type comes up. Linemen mostly get "Who do you block?".
      mix: { skill: { job: 3, picture: 3, spot: 2, draw: 3, who: 1 }, line: { job: 2, picture: 1, spot: 0, draw: 2, who: 6 } },
      // "What's your job?" for linemen: wrong answers are built from these line-job texts.
      lineJobs: {
        keys: ['ol.drive', 'ol.down', 'ol.reach', 'ol.seal', 'ol.hinge', 'ol.double', 'ol.climb',
          'ol.pull.trap', 'ol.pull.hole', 'ol.pull.kick', 'ol.pull.lead', 'ol.slide'],
        family: { 'ol.doubleStay': 'ol.double', 'ol.doubleBoth': 'ol.double', 'ol.driveRun': 'ol.drive' },
        holes: ['1', '2', '3', '4']
      }
    },

    layout: 'folders',               // plays in rows that open; title band + white field on the play screen

    // Look: every color of the app is one of these CSS variables (css/styles.css uses them).
    theme: {
      color: '#0b1220',              // browser bar (meta theme-color)
      vars: {
        '--bg': '#0b1220', '--surface': '#141d30', '--surface-2': '#1e2a44', '--border': '#26345a',
        '--text': '#e9eef6', '--muted': '#95a3bb', '--accent': '#ffd60a', '--on-accent': '#111',
        '--good': '#22c55e', '--bad': '#ef4444', '--good-bg': 'rgba(34, 197, 94, .15)', '--bad-bg': 'rgba(239, 68, 68, .15)',
        '--radius': '14px',
        '--header-bg': '#0b1220', '--dot-border': 'rgba(255, 255, 255, .45)',
        '--tool-bg': 'rgba(11, 18, 32, .8)', '--tool-border': 'rgba(255, 255, 255, .25)',
        '--term-active': 'rgba(255, 214, 10, .2)', '--backdrop': 'rgba(0, 0, 0, .55)',
        '--shadow': 'rgba(0, 0, 0, .5)', '--shadow-soft': 'rgba(0, 0, 0, .45)', '--ios-icon': '#4ea1ff',
        // Folder layout: selected tab, open rows, title band
        '--tab-on': '#ffffff', '--on-tab': '#0b1220', '--row': '#f7f7f9', '--on-row': '#0b1220', '--row-line': '#dedfe5',
        '--row-muted': '#6d6f7b', '--row-tag': '#ffe88a', '--band': '#2b3b63', '--on-band': '#ffffff',
        // Field: white, like the team's drawings
        '--field-bg': '#ffffff', '--field-stripe-1': '#ffffff', '--field-stripe-2': '#ffffff',
        '--field-line': '#a0a2a9', '--los': '#1f1fd6', '--ball': '#8a4b1c', '--ball-stroke': '#fff',
        '--player': '#ffffff', '--player-line': '#ffffff', '--player-stroke': '#111111', '--player-label': '#111111',
        '--ring': '#ffc400',
        '--def-body': '#ffffff', '--def-stroke': 'transparent', '--def-label': '#111111', '--def-label-faint': '#111111',
        '--target': '#ff3b30', '--target-then': '#d92d20', '--target-text': '#ff8a80', '--unblocked': '#b42318',
        // Paths (also the legend) and quiz overlays
        '--path-route': '#111111', '--path-block': '#111111', '--path-carry': '#e02020',
        '--path-fake': '#6d6f7b', '--path-motion': '#1668d9',
        '--path-mine': '#f07800', '--path-correct': '#111111', '--mark': '#111111',
        // Defense screen: zones and the defenders' paths
        '--zone': 'rgba(120, 120, 125, .28)', '--zone-stroke': 'transparent', '--zone-hl': 'rgba(255, 214, 10, .45)',
        '--def-path': '#111111'
      }
    },

    // Files, relative to this folder. data: before the shared scripts; rules: right after js/engine.js.
    files: {
      data: ['data/strings.js', 'data/formations.js', 'data/motions.js', 'data/concepts.js', 'data/calls.js',
        'data/glossary.js', 'data/defense.js', 'data/ol-rules.js',
        'data/defense-book.js', 'data/defense-strings.js'],
      rules: ['rules/run.js', 'rules/pass.js', 'rules/line.js', 'rules/defense.js']
    }
  });
})(window.PB = window.PB || {});
