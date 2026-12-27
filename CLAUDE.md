# Playbook Trainer — project rules

Mobile-first web app for learning the offensive playbook. Plain HTML/CSS/vanilla JS.

## Tech
- Classic `<script>` tags only, one global namespace `window.PB`. No ES modules, no build step, no npm.
- Must work when index.html is opened from `file://` (no fetch of local files, no modules).
- Script order matters (see index.html): teams/index.js → js/profile.js → js/team.js (→ teams/<id>/team.js → the team's
  `files.data`) → i18n → engine → the team's `files.rules` (`PB.teams.load('rules')`) → field → util → glossary → quiz/*
  → profile-ui → app → pwa.
- Keep files small and split by feature. New concept family → new file in `teams/<id>/rules/`; new quiz type → `js/quiz/q-*.js`.

## Teams
- **Anything team-specific lives in `teams/<id>/`. The engine never knows which team is running.**
  No team id, player letter, call word, color or field size in `js/`, `css/` or index.html: read it from the config.
- The player's profile picks the team (see Profile). `?team=<id>` in a link only preselects a team on the code screen
  (its look + "Joining: …"); it never opens a team by itself. No profile → the default team (`teams/index.js`: `ids` +
  `default` = varsity) loads under the entry screen. Test pages in `tests/` (no profile.js) still use `?team=<id>`.
- `teams/<id>/team.js` — the config: `PB.teams.define({...})`: id, name, format, languages (first = default),
  storagePrefix, players (qb, center, linemen, order, positions, personnelOrder), call words (sides, near),
  glossary.numberTerm, field geometry, engine limits, quiz (positions, types, length, mix, lineJobs),
  theme (`color` + `vars` = every CSS color variable), optional `manifest`, optional `css` (extra stylesheets in the
  team folder), and `files` (data, rules).
- Optional config keys (a team without them looks and works like varsity; never read a team id instead):
  `builder` (name in `PB.engine.builders`: the team builds its own plays, see JV), `defenses` (defense picker in the play
  view + quiz), `legend` (legend items shown), `field.hash: 0` (no hash marks), `field.numberInset`, `field.ballSpot`,
  `field.defenseFull` (defense as full circles), `field.tapDefense` (defenders tappable = "my position" on defense),
  `field.minPx` (minimum player size), `quiz.defense` (defense positions: they get only `defense: true` quiz types),
  `quiz.pickPlay` (play picker in the quiz setup), `quiz.fallback` (type when none fits), `quiz.gamify`
  ({points, retryPoints, stars}: points, 🔥 streak, 1–3 stars per play, confetti, friendly "try again").
- `layout: 'folders'` (varsity, `js/folders.js`): Offense | Defense tabs instead of title + Back, plays in rows per
  personnel that open (`openFolds`), play screen = title band, white field, "Play 1 of 11", job card, buttons. Every rule
  for it in styles.css starts with `[data-layout="folders"]` or uses its own classes; a team without the key keeps the old look.
- `js/team.js` (loader) stores the config as `PB.team`, sets the theme variables on <html>, gives `PB.store`
  (localStorage with the team's prefix) and loads the team's files with document.write (works from file://).
- Theming: `css/styles.css` has no colors, only `var(--…)`; field / path colors in `field.js` are read from the same
  variables. A new team sets every variable in `theme.vars` (copy varsity's list) and may look completely different.
- localStorage: the profile only through `PB.profile`; everything else through `PB.store` with plain keys (`lang`, `myPos`, `showDef`, `iosHintOff`, `defense`,
  `points`, `stars`, `bestStreak`, `openFolds`, `defFolds`, `defPos`). Varsity's prefix is `pb.`, JV's is `jv.` — never change them, or players lose their
  settings; one team never reads or writes another team's keys.
- New team: folder `teams/<id>/` (team.js, data/, rules/), its id + join code in `teams/index.js`, a `team.name` text
  (en + he) in its strings, every file in `FILES` in sw.js.

## Profile
- `js/profile.js` is the ONLY code that reads or writes the profile `{ name, team }` (localStorage `hcf.profile`, shared
  by all teams). API: `getProfile`, `setProfile`, `clearProfile`, `onChange`, plus `teamForCode`, `validName`,
  `bootTeam`. It will move to Firebase (anonymous auth + coach roster) behind the same API: never read the key directly.
- First name only (2–20 letters). No email, no phone: many players are minors.
- Join codes in `teams/index.js` (`codes`; case, spaces and dashes don't matter). The club's neutral look for the entry
  screen (before a team is known) is `teams/index.js` `club` (logo + CSS variables).
- `js/profile-ui.js`: entry (name → code), `#/profile` (rename, switch team by code, log out), header button (initial),
  home greeting. Joining / switching to another team or logging out reloads the app (the team loads at startup).
- Log out clears only the profile; each team's own keys (`pb.*`, `jv.*`: settings, quiz progress) stay.
- Screenshot tools must seed a profile (`hcf.profile`), or every page shows the entry screen.

## Folders
- `teams/varsity/` — the varsity team (11-man tackle): `team.js` config,
  `data/` declarative data ONLY (strings, formations, motions, concepts, calls, glossary, defense, ol-rules), no logic,
  `rules/run.js`, `pass.js` — concept rules (`PB.engine.rules[name]`), `rules/line.js` — OL jobs + block targets.
- Varsity's own defense (4-4, for the defenders to learn; separate from the grey 4-3 the offense is drawn against):
  `data/defense-book.js` (calls, fronts, stunts, zones, looks), `data/defense-strings.js`, `rules/defense.js` =
  `PB.engine.defenseBook`. Screen `js/defense.js` (`#/defense` = list, `#/defense/<row>/<play id>`), quiz `js/defense-quiz.js`; hidden for teams without a book.
- `teams/jv/` — the JV team (5v5 flag, ages 10–14, `?team=jv`): Q, S (snapper), X, Y, Z vs C, C (ids CL / CR), SS, FS, R.
  No linemen, no box view, no blocking. `data/` = formations, routes (shapes in yards, `routeQuiz`, timing), defense
  (MAN / 2-2 / HETS: alignment 7 yd, zones as ellipses), calls (one route per player), strings, glossary;
  Trick plays (YOGI): `pitches` (ball chain), `qbRoute`, `snap` in calls.js + `t` on route points (who meets when).
  `rules/build.js` = builder `routes` (`PB.engine.builders.routes`: build, variants, routeChoices). Zone coverage =
  the first receiver whose route enters the zone (computed from the route geometry), else keep dropping.
  Own look in `theme.css` + `theme.vars`; own `manifest.json` (start_url `../../?team=jv`). No team switcher in the UI.
- `js/team.js` — team loader. `js/engine.js` — parse a call → place players → apply motion → place the defense →
  run the concept rule. Exposes `PB.engine.kit`. A team with `builder` skips all that and builds with
  `PB.engine.builders[builder].build(entry, opts, K)`.
- `js/field.js` — SVG field render + animation, full / box view. `js/quiz/` — quiz controller + one file per question type.
- `js/i18n.js` — shared UI strings; the team's own strings (assignments, routes, line jobs, personnel, motions, gaps,
  defense notes) are in `teams/<id>/data/strings.js` and merged in. `js/glossary.js` — term linking + popup.
- In the rules below, `data/…` and `rules/…` mean the varsity files in `teams/varsity/`.

## Language
- Hebrew is the default (RTL); English is the second language. Every visible string goes through `PB.t()`.
- Add every new key in BOTH `en` and `he`.
- Football terms stay in English in both languages (formation names, concepts, positions, block types, defense labels).
- The field is never mirrored for RTL.

## Plays
- Plays are COMPOSED, never hand-drawn: formation + side + motion + number + concept (`data/calls.js` holds call strings).
- Formations are defined in their RT version, as drawn in the team diagrams. LT = mirror (x → −x). The defense mirrors too.
- Coordinates in yards: x lateral (+ = right), y depth (0 = line of scrimmage, negative = backfield).
- F rule: without NEAR, F is opposite the strength; with NEAR, on the strength side.
- Rules re-sort receivers by where they stand after motion (use `K.receivers`, not fixed letters).
- A JET motion in a non-4x play is a fake (engine adds it).
- TORO (9xx = a run number with a 9 in front) = TRAP + pass option. Routes per side: innermost = flat (tight end) or BUBBLE
  (slot), everyone outside him slants, alone / wing = hitch (`option` in `data/concepts.js`). The other back swings away.
  The QB reads the back-side linebacker (`read: 'backLB'`).
- BASH (1x) = QB run: C kicks out, back-side tackle leads, T fakes on the play side and fills the center's spot (`gap`, no fixed defender).

## Pass concept rule: slot order
- Routes go by WHERE players stand at the snap (after motion), never by letter.
- Take the concept's route runners (`slots.runners` in `data/concepts.js`), sort them by x starting from the
  play-side sideline, and give them the concept's routes in that order. Never QB, T or linemen; T always blocks.
- Ordered concepts (SPRINT OUT, BOOT): fewer runners → drop routes from the end. Symmetric: OUTS = outermost each
  side fade, rest 5-yard out; STOPS/SWORDS = everyone the same. BOOT flat slot by player type
  (`slots.byPlayer`): attached TE = block 1–2 s then flat, receiver = WHIP, back = flat.
  BOOT routes come ONLY from slot order (go · flat · crosser · post); no other TE or per-player override.
- BUBBLE goes to the side with two DETACHED receivers (attached ends, wings and backs don't count; both sides
  have two → strength side). The inner one runs the bubble, the next one out blocks for him, everyone else blocks.
- Route orders live in data only. Change an order there; never add per-formation special cases in `pass.js`.

## Line rule: slots + "who do I block"
- OL jobs go by SLOT (PST, PSG, C, BSG, BST), from the per-concept table in `data/ol-rules.js` — coach changes go there.
- Play side: hole side (runs), sprint/boot side, bubble side; slide concepts use `slideToward` (one value).
- Every block (line, TEs, backs, receivers) stores its target defender id from `data/defense.js`; double teams store
  the DL + the climber's linebacker; defenders left alone on purpose go in `play.unblocked`. Texts always name the target.
- Attached TEs without a route copy the block of the tackle next to them, unless the concept has a `te` rule.
- Pass plays (every concept with `type: 'pass'`): a lineman never goes downfield. His target is a down lineman,
  never a linebacker or DB, and his path ends at most 1 yd past the LOS. A sliding lineman with nobody in his gap
  blocks the gap (`gap: true`, no target); anyone else without a man helps the teammate next to him (`ol.help`).
  Enforced once in `line.js` (`passGuard`), never per play.
- `ol-rules.js` names targets with selectors (end, playEnd, playLB, backLB, nearLB, holeLB, or a defender label);
  `line.js` only interprets them — no per-call code. A QB read (`read`) is marked "unblocked (read)" in red.

## Defense book (varsity)
- A defense = `{ front, stunt, blitz, cover }` ('' = none), all freely combined (`blitzes[].not` = the exceptions).
  A new front / stunt / blitz / cover is one entry in `data/defense-book.js`; never write a combination by hand.
- The screen lists three rows: COVERAGE, BASE (fronts), STUNTS (line stunts + blitzes). Each opens clean and the player
  adds the rest with the pickers (offensive play, cover, base, stunt, blitz). Without a cover only the box plays.
- RC always over the offense's left, LC over its right. SE (strong end), T, J, S = strong side, WE (weak end), N, M, W = weak
  side. Strong side = tight end side; against trips the side of the three receivers.
- Trips (TRIPS and TREY): the cover becomes STUBBY and every blitz is off; the front and the line stunt stay.
- COVER 1: S (strong) and M (weak) drop to the hooks and take the T when he goes out to their side. J / W blitz → S / M
  takes his man; one of the two left = short middle + the T on both sides. COVER 3: whoever does not blitz shares the short zones.
- Only offensive plays whose formation AND personnel have a look are offered (`lookFor`), so Green / Black wait for drawings.
- The offense's blocks are written against its own 4-3; on the cover screen each block moves to the nearest 4-4 defender
  (drawing only). The defense lines up on the formation as called; a man defender goes to his man after motion.
- The linebackers' gaps are computed: the four gaps the line leaves open, strong side to weak side = J, S, M, W (S and J
  swap against TWINS). In STACK the T and N have two gaps ('AB') and the linebacker behind takes the open one.
- Not in the drawings, so not built: formations with F (Green / Black), DOUBLE RAM with COVER 1.
- `tests/defense.html` must say PASS.

## Assignment texts
- Plain language a new player understands ("Run 5 yards, then turn in"), not coach shorthand.
- Glossary terms in texts are linked automatically; when you add a term to a text, make sure it exists in `data/glossary.js` (with `en` + `he`).
- Every player on the field (QB, skill players, linemen) must have an assignment text in both languages.

## Quiz
- Never quiz the QB. Positions (varsity): X, Z, H, Y, T, F and the linemen LT, LG, C, RG, RT (they see the box view).
- Types for builder teams: `q-route.js` "What's your route?" (4 answers, each a small drawing + name, from
  `routeChoices`) and `q-cover.js` "Who do you cover?" (defense: tap the offensive player; MAN = fixed man,
  zone = first receiver into the zone, rusher / empty zone = "Nobody"). Option routes (`branches`) are drawn dashed
  and a drawing is correct if it matches any branch.
- Draw grading judges the idea (start direction, break depth, direction after the break; blocks = reach the spot;
  linemen = block direction). Correct / wrong only, with a one-line reason.
  The reason names the check that failed; a direction check fails only if the angle is off AND the direction
  words differ (never "you went up, the route goes up"). Test: open `tests/draw-reasons.html` (must say PASS).

## Layout
- Mobile-first. Test 375×667 and 412×915 (portrait) and 667×375 (landscape): no page scroll during a quiz question
  (only "Which picture is right?" may scroll in portrait). In portrait the field sits right under the question, full width.
- Players are never smaller than 28 px on screen, except where the 2-yard line spacing doesn't allow it.
- No overlapping circles: `field.js` keeps a small on-screen gap and nudges players / defenders for display
  only (never the data). Defender letters are drawn on the top layer, above rings and quiz marks.
- The box view (zoom + full defense) is for the five linemen only; everyone else gets the full field.
- "Which picture is right?": the 4 pictures share one yard range (same scale).
- "Where do you line up?": cropped to the formation (~8 yd behind, ~5 past the line), every player 28 px
  (`strictMin`: the line is spread for display, never in the data); graded against the spot as drawn.

## PWA / offline
- Installable app: `manifest.json` (the default team's; start_url / scope "./" — never change them, installs depend on it;
  works under /playbook-app/ on GitHub Pages). Home-screen icons (both teams): `assets/icon-180.png` (apple-touch-icon),
  `assets/icon-192.png` + `icon-512.png` (manifest). `icon.svg` + `icons/icon-192.png` = browser favicon. `sw.js` + `js/pwa.js`.
- `sw.js` caches every app file (cache first), so the app works fully offline after the first visit.
- **Bump `CACHE_VERSION` in sw.js on every deploy**, or phones keep the old version. Users then see
  "New version available – tap to refresh".
- **Every new app file (js, css, icon, every team file) goes into `FILES` in sw.js**, or it is missing offline.
- The service worker only runs over http(s); from file:// the app works without it.
- Install UI: "Install app" button (Chrome/Android `beforeinstallprompt`), "Add to Home Screen" card on iPhone Safari
  (dismiss is remembered). Mark browser-only UI with `.browser-only`: hidden when running installed (standalone).

## Git
- Commit after every working change, with a clear message saying what changed.
- Never commit broken code: run the checks below first.
- Push to `origin main` after each round — unless the round says to work on a feature branch: then push only that
  branch and never merge to main without the user's approval.

## Before reporting a change
- Render every call: no build error, no missing player, no overlapping players (< 2 yd), no path off the field.
- Every lineman has a block type + target; no two linemen on one defender except a double team.
- Check that all texts exist in both languages and no `{param}` is left unfilled.
- Test in a real browser (headless Edge works: `msedge --headless=new --allow-file-access-from-files`).
- Open `tests/*.html` in the browser: every test page must show PASS (also `tests/draw-reasons.html?team=jv`).
- Any change to shared code (`js/`, `css/`, index.html): varsity screenshots must stay pixel-identical (0 diffs).
- Refactors that must not change the look: compare screenshots pixel by pixel. `screenshots/` is git-ignored
  (local only): `baseline/` (pre-multiteam, 412×915, he + en) and `tools/` (Playwright: `cap.js` capture with a
  seeded Math.random + paused clock, `cmp.js` exact compare, `serve.js` static server).
