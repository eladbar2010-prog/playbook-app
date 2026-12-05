# Playbook Trainer — project rules

Mobile-first web app for learning the offensive playbook. Plain HTML/CSS/vanilla JS.

## Tech
- Classic `<script>` tags only, one global namespace `window.PB`. No ES modules, no build step, no npm.
- Must work when index.html is opened from `file://` (no fetch of local files, no modules).
- Script order matters (see index.html): i18n → data/* → engine → concepts/* (run, pass, line) → field → util → glossary → quiz/* → app → pwa.
- Keep files small and split by feature. New concept family → new file in `js/concepts/`; new quiz type → `js/quiz/q-*.js`.

## Folders
- `js/data/` — declarative data ONLY (formations, motions, concepts, calls, glossary, defense, ol-rules). No logic.
- `js/engine.js` — parse a call → place players → apply motion → place the defense → run the concept rule. Exposes `PB.engine.kit`.
- `js/concepts/run.js`, `pass.js` — concept rules (`PB.engine.rules[name]`). `line.js` — OL jobs + block targets.
- `js/field.js` — SVG field render + animation, full / box view. `js/quiz/` — quiz controller + one file per question type.
- `js/i18n.js` — all UI and assignment strings. `js/glossary.js` — term linking + popup.

## Language
- Hebrew is the default (RTL); English is the second language. Every visible string goes through `PB.t()`.
- Add every new key in BOTH `en` and `he`.
- Football terms stay in English in both languages (formation names, concepts, positions, block types, defense labels).
- The field is never mirrored for RTL.

## Plays
- Plays are COMPOSED, never hand-drawn: formation + side + motion + number + concept (`js/data/calls.js` holds call strings).
- Formations are defined in their RT version, as drawn in the team diagrams. LT = mirror (x → −x). The defense mirrors too.
- Coordinates in yards: x lateral (+ = right), y depth (0 = line of scrimmage, negative = backfield).
- F rule: without NEAR, F is opposite the strength; with NEAR, on the strength side.
- Rules re-sort receivers by where they stand after motion (use `K.receivers`, not fixed letters).
- A JET motion in a non-4x play is a fake (engine adds it).

## Pass concept rule: slot order
- Routes go by WHERE players stand at the snap (after motion), never by letter.
- Take the concept's route runners (`slots.runners` in `js/data/concepts.js`), sort them by x starting from the
  play-side sideline, and give them the concept's routes in that order. Never QB, T or linemen; T always blocks.
- Ordered concepts (SPRINT OUT, BOOT): fewer runners → drop routes from the end. Symmetric: OUTS = outermost each
  side fade, rest 5-yard out; STOPS/SWORDS = everyone the same. BOOT flat slot by player type
  (`slots.byPlayer`): attached TE = block 1–2 s then flat, receiver = WHIP, back = flat.
  BOOT routes come ONLY from slot order (go · flat · crosser · post); no other TE or per-player override.
- BUBBLE goes to the side with two DETACHED receivers (attached ends, wings and backs don't count; both sides
  have two → strength side). The inner one runs the bubble, the next one out blocks for him, everyone else blocks.
- Route orders live in data only. Change an order there; never add per-formation special cases in `pass.js`.

## Line rule: slots + "who do I block"
- OL jobs go by SLOT (PST, PSG, C, BSG, BST), from the per-concept table in `js/data/ol-rules.js` — coach changes go there.
- Play side: hole side (runs), sprint/boot side, bubble side; slide concepts use `slideToward` (one value).
- Every block (line, TEs, backs, receivers) stores its target defender id from `js/data/defense.js`; double teams store
  the DL + the climber's linebacker; defenders left alone on purpose go in `play.unblocked`. Texts always name the target.
- Attached TEs without a route copy the block of the tackle next to them, unless the concept has a `te` rule.
- Pass plays (every concept with `type: 'pass'`): a lineman never goes downfield. His target is a down lineman,
  never a linebacker or DB, and his path ends at most 1 yd past the LOS. A sliding lineman with nobody in his gap
  blocks the gap (`gap: true`, no target); anyone else without a man helps the teammate next to him (`ol.help`).
  Enforced once in `line.js` (`passGuard`), never per play.
- `ol-rules.js` names targets with selectors (end, playEnd, playLB, backLB, nearLB, holeLB, or a defender label);
  `line.js` only interprets them — no per-call code. A QB read (`read`) is marked "unblocked (read)" in red.

## Assignment texts
- Plain language a new player understands ("Run 5 yards, then turn in"), not coach shorthand.
- Glossary terms in texts are linked automatically; when you add a term to a text, make sure it exists in `js/data/glossary.js` (with `en` + `he`).
- Every player on the field (QB, skill players, linemen) must have an assignment text in both languages.

## Quiz
- Never quiz the QB. Positions: X, Z, H, Y, T, F and the linemen LT, LG, C, RG, RT (they see the box view).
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
- Installable app: `manifest.json` (start_url / scope "./", works under /playbook-app/ on GitHub Pages), PNG icons in
  `icons/` (made from icon.svg; maskable = content inside the safe zone), `sw.js` + `js/pwa.js`.
- `sw.js` caches every app file (cache first), so the app works fully offline after the first visit.
- **Bump `CACHE_VERSION` in sw.js on every deploy**, or phones keep the old version. Users then see
  "New version available – tap to refresh".
- **Every new app file (js, css, icon) goes into `FILES` in sw.js**, or it is missing offline.
- The service worker only runs over http(s); from file:// the app works without it.
- Install UI: "Install app" button (Chrome/Android `beforeinstallprompt`), "Add to Home Screen" card on iPhone Safari
  (dismiss is remembered). Mark browser-only UI with `.browser-only`: hidden when running installed (standalone).

## Git
- Commit after every working change, with a clear message saying what changed.
- Never commit broken code: run the checks below first.
- Push to `origin main` after each round.

## Before reporting a change
- Render every call: no build error, no missing player, no overlapping players (< 2 yd), no path off the field.
- Every lineman has a block type + target; no two linemen on one defender except a double team.
- Check that all texts exist in both languages and no `{param}` is left unfilled.
- Test in a real browser (headless Edge works: `msedge --headless=new --allow-file-access-from-files`).
- Open `tests/*.html` in the browser: every test page must show PASS.
