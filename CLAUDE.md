# Playbook Trainer — project rules

Mobile-first web app for learning the offensive playbook. Plain HTML/CSS/vanilla JS.

## Tech
- Classic `<script>` tags only, one global namespace `window.PB`. No ES modules, no build step, no npm.
- Must work when index.html is opened from `file://` (no fetch of local files, no modules).
- Script order matters (see index.html): i18n → data/* → engine → concepts/* → field → util → glossary → quiz/* → app.
- Keep files small and split by feature. New concept family → new file in `js/concepts/`; new quiz type → `js/quiz/q-*.js`.

## Folders
- `js/data/` — declarative data ONLY (formations, motions, concepts, calls, glossary). No logic.
- `js/engine.js` — parse a call → place players → apply motion → run the concept rule. Exposes `PB.engine.kit` helpers.
- `js/concepts/run.js`, `pass.js` — concept rules, registered in `PB.engine.rules[name]`.
- `js/field.js` — SVG field render + animation. `js/quiz/` — quiz controller + one file per question type.
- `js/i18n.js` — all UI and assignment strings. `js/glossary.js` — term linking + popup.

## Language
- Hebrew is the default (RTL); English is the second language. Every visible string goes through `PB.t()`.
- Add every new key in BOTH `en` and `he`.
- Football terms stay in English in both languages (formation names, concepts, positions, WOLF, ISO, JET…).
- The field is never mirrored for RTL.

## Plays
- Plays are COMPOSED, never hand-drawn: formation + side + motion + number + concept (`js/data/calls.js` holds call strings).
- Formations are defined in their RT version, as drawn in the team diagrams. LT = mirror (x → −x).
- Coordinates in yards: x lateral (+ = right), y depth (0 = line of scrimmage, negative = backfield).
- F rule: without NEAR, F is opposite the strength; with NEAR, on the strength side.
- Rules re-sort receivers by where they stand after motion (use `K.receivers`, not fixed letters).
- A JET motion in a non-4x play is a fake (engine adds it).
- The far/near guard pull rule in `run.js` (`guards()`) is TEMPORARY until the coach confirms it.

## Pass concept rule: slot order
- Routes go by WHERE players stand at the snap (after motion), never by letter.
- Take the concept's route runners (`slots.runners` in `js/data/concepts.js`), sort them by x starting from the
  play-side sideline, and give them the concept's routes in that order. Never QB, T or linemen; T always blocks.
- Ordered concepts (SPRINT OUT, BOOT): fewer runners → drop routes from the end. Symmetric: OUTS = outermost each
  side fade, rest 5-yard out; STOPS/SWORDS = everyone the same.
- BUBBLE goes to the side with two DETACHED receivers (attached ends, wings and backs don't count; both sides
  have two → strength side). The inner one runs the bubble, the next one out blocks for him, everyone else blocks.
- Route orders live in data only. Change an order there; never add per-formation special cases in `pass.js`.

## Assignment texts
- Plain language a new player understands ("Run 5 yards, then turn in"), not coach shorthand.
- Glossary terms in texts are linked automatically; when you add a term to a text, make sure it exists in `js/data/glossary.js` (with `en` + `he`).
- Every skill player (QB, T, F, X, Y, Z, H) on the field must have an assignment text in both languages.

## Quiz
- Never quiz the QB or the linemen. Positions: X, Z, H, Y, T, F.
- Draw grading judges the idea (start direction, break depth, direction after the break; blocks = reach the spot). Correct / wrong only, with a one-line reason.

## Layout
- Mobile-first. Every screen must fit 375×667 (portrait) and 667×375 (landscape) with no page scroll during a quiz question.

## Git
- Commit after every working change, with a clear message saying what changed.
- Never commit broken code: run the checks below first.
- Push to `origin main` after each round.

## Before reporting a change
- Render every call: no build error, no missing player, no overlapping players (< 2 yd), no path off the field.
- Check that all texts exist in both languages and no `{param}` is left unfilled.
- Test in a real browser (headless Edge works: `msedge --headless=new --allow-file-access-from-files`).
