/* Translations + language switching.
 * t(key, params): {name} placeholders are filled from params; a param value
 * starting with '@' is itself a translation key (e.g. '@side.left').
 * Football terms stay in English in both languages.
 * Assignment texts are written in plain words a young player understands.
 */
(function (PB) {
  'use strict';

  const STRINGS = {
    en: {
      'app.title': 'Playbook Trainer',
      'nav.back': '‹ Back',
      'lang.toggle': 'עברית',
      'lang.aria': 'Switch language',
      'pos.label': 'My position',
      'pos.none': '—',

      'filter.all': 'All',
      'pers.White': 'White',
      'pers.Gold': 'Gold',
      'pers.Green': 'Green',
      'pers.Black': 'Black',

      'home.quiz': 'Quiz me',
      'home.glossary': 'Glossary',
      'home.plays': 'Plays',
      'home.empty': 'No plays for this personnel yet.',

      'play.play': '▶ Play',
      'play.replay': '↻ Replay',
      'play.prev': '‹ Prev',
      'play.next': 'Next ›',
      'play.tapHint': 'Tap any player to see his assignment.',
      'play.notOnField': "You're not on the field in this play.",
      'play.error': 'This call could not be built: {msg}',
      'play.rotate': 'Tip: rotate your phone for a bigger field.',
      'card.assignment': 'Assignment',

      'legend.route': 'Route',
      'legend.block': 'Block',
      'legend.motion': 'Motion',
      'legend.carry': 'Ball carrier',
      'legend.fake': 'Fake',

      // Glossary
      'gloss.title': 'Glossary',
      'gloss.search': 'Search a term…',
      'gloss.empty': 'No terms found.',
      'gloss.close': 'Got it',

      // Quiz
      'quiz.title': 'Quiz',
      'quiz.setup.pos': '1. Your position',
      'quiz.setup.type': '2. Quiz type',
      'quiz.setup.pers': '3. Personnel (optional)',
      'quiz.type.job': "What's your job?",
      'quiz.type.picture': 'Which picture is right?',
      'quiz.type.spot': 'Where do you line up?',
      'quiz.type.draw': 'Draw your route',
      'quiz.type.who': 'Who do you block?',
      'quiz.type.mix': 'Mix',
      'quiz.who.prompt': 'Who do you ({pos}) block? Tap the defender.',
      'quiz.who.then': 'Right! And then? Tap the linebacker you climb to.',
      'quiz.who.detail': 'You block the {def}.',
      'quiz.who.detailThen': 'You block the {def}, then the {lb}.',
      'quiz.needPos': 'Choose your position first.',
      'quiz.available': '{n} plays available. 10 questions.',
      'quiz.none': 'No plays with this position and personnel.',
      'quiz.start': 'Start quiz',
      'quiz.progress': '{n}/{total} · ✓{c}',
      'quiz.quit': 'End quiz',
      'quiz.correct': 'Correct!',
      'quiz.wrong': 'Wrong.',
      'quiz.next': 'Next ›',
      'quiz.finish': 'Results ›',
      'quiz.watch': '▶ Watch',
      'quiz.job.prompt': 'What is your job as {pos}?',
      'quiz.picture.prompt': 'Which picture shows this call? (you = {pos})',
      'quiz.spot.prompt': 'Tap where you ({pos}) line up.',
      'quiz.spot.detail': 'You were {d} yards off.',
      'quiz.draw.prompt': 'Draw your path ({pos}) with your finger, from your player.',
      'quiz.draw.clear': 'Clear',
      'quiz.draw.check': 'Check',
      'quiz.draw.legend': 'Yellow = yours, white = correct.',
      'quiz.summary.title': 'Quiz finished',
      'quiz.summary.score': '{c} / {n}',
      'quiz.summary.missed': 'Calls to review (tap to open):',
      'quiz.summary.perfect': 'Perfect! No mistakes.',
      'quiz.again': 'Play again',
      'quiz.newSetup': 'Change settings',

      'gap.A': 'A gap',
      'gap.B': 'B gap',
      'gap.C': 'C gap',
      'gap.EDGE': 'outside',
      'side.left': 'left',
      'side.right': 'right',
      'dirTo.left': 'to the left',
      'dirTo.right': 'to the right',

      // Assignments (plain language)
      'asg.block': 'Block the player right in front of you. Don\'t let him get past you.',
      'asg.stalk': 'Stalk block: go at the cornerback in front of you, stay in front of him and don\'t let him get past.',
      'asg.carry': 'You get the ball! Take the handoff from the QB and run straight through hole {hole} ({side} {gap}).',
      'asg.qbKeep': 'Keep the ball and run through hole {hole} ({side} {gap}).',
      'asg.lead': 'Run ahead of the ball carrier through hole {hole} and block the {def} (lead block).',
      'asg.qbHandoff': 'Give the ball to the {carrier} (handoff), then pretend you still have it and run {dirTo}.',
      'asg.edgePlay': 'Run outside on the side the ball goes and block the first defender there (edge block).',
      'asg.sprintQB': 'Take 2 steps back, then run {dirTo} behind the line and throw while running (SPRINT OUT).',
      'asg.edgeSprint': 'Run outside on the side the QB runs to and kick out the {def}: hit him from the inside and push him toward the sideline.',
      'asg.protectBack': 'Stay back and protect the QB: block anyone coming from the other side.',
      'asg.motion': 'Before the snap: {desc} ({type} motion).',
      'asg.none': 'No assignment defined yet.',
      'asg.dive': 'You get the ball! Take the handoff and hit hole {hole} ({side} {gap}) fast and straight (DIVE).',
      'asg.fakeWide': 'Fake: run wide {dirTo} like you have the ball.',
      'asg.blockDeep': 'Run at the nearest safety or corner downfield and block him.',
      'asg.kickOut': 'Block the end on the {side} side from the inside out (kick-out).',
      'asg.counterCarry': 'Take one step away, then cut back, take the handoff and run through hole {hole} ({side} {gap}) (COUNTER).',
      'asg.pitchCarry': 'Run wide to the {side} edge, catch the PITCH from the QB and run around the edge.',
      'asg.qbPitch': 'PITCH the ball to the {carrier} running wide to the {side}.',
      'asg.crack': 'Crack block: go inside and block the nearest linebacker or safety.',
      'asg.jetCarry': 'You get the ball! Take the handoff on the run and go around the {side} edge (JET).',
      'asg.jetT': 'Fake that you get the ball up the middle, then block.',
      'asg.blockOut': 'Block the defender in front of you and push him toward the sideline.',
      'asg.optionQB': 'Keep the ball and attack the {side} edge (OPTION / SPEED).',
      'asg.optionDive': 'Dive inside on the {side} side like you have the ball, then block.',
      'asg.pitchPath': 'Run wide and stay about 4 yards outside and 1 yard behind the QB (pitch path).',
      'asg.qbDrop': 'Take the snap, drop back 2 steps and throw.',
      'asg.protect': 'Stay in and protect the QB: block anyone who comes at him.',
      'asg.qbBubble': 'Take the snap and throw fast to the BUBBLE receiver.',
      'asg.blockBubble': 'Block for the BUBBLE: take the defender over him or the nearest one outside, so he has room.',
      'asg.blockNear': 'Block the defender closest to you and stay in front of him.',
      'asg.bootQB': 'Fake the handoff, then roll out {dirTo} (BOOT) and throw on the run.',
      'asg.bootFakeT': 'Fake that you get the ball in hole {hole}, then block the A gap: anyone coming through between the C and a guard.',
      'asg.jetFake': 'After the snap keep running across at full speed. You are a fake, no ball.',

      'route.stop': 'Run 8 yards, stop and turn back to the QB (STOPS).',
      'route.sword': 'Run on a diagonal toward the middle, to about 6–7 yards (SWORDS).',
      'route.go': 'Run straight up the field as fast as you can (vertical).',
      'route.fade': 'Release a little outside and run deep up the field near the sideline (fade).',
      'route.out': 'Run 5 yards straight up, then cut toward your sideline (5-yard out).',
      'route.post': 'Run 10 yards straight up, then cut on a diagonal toward the middle, deep (post).',
      'route.crosser': 'Run up a few yards, then across the field deep, about 15 yards, toward the side the QB rolls to (crosser).',
      'route.bubble': 'Step back and out toward the sideline and catch the quick pass (BUBBLE).',

      // "Draw your route" – why it is wrong
      'why.start': 'You started {mine}, the route starts {right}.',
      'why.noBreak': "You didn't cut. This route cuts at about {c} yards.",
      'why.extraBreak': 'This route goes straight, without a cut.',
      'why.depth': 'You cut at {d} yards, the cut is at about {c} yards.',
      'why.after': 'You broke {mine}, the route breaks {right}.',
      'why.block': 'Your block ends {d} yards from the right spot.',
      'why.motion': 'Your motion goes to the wrong place.',
      'why.short': 'Draw a longer path.',
      'dirw.in': 'inside',
      'dirw.out': 'outside',
      'dirw.back': 'back toward the line',
      'dirw.up': 'upfield',
      'dirw.upIn': 'upfield and inside',
      'dirw.upOut': 'upfield and outside',
      'dirw.left': 'to the left',
      'dirw.right': 'to the right',
      'dirw.pullLeft': 'behind the line to the left (pull)',
      'dirw.pullRight': 'behind the line to the right (pull)',
      'why.lineDir': 'You blocked {mine}, the block goes {right}.',

      // Offensive line (by slot). {def} = the defender you block.
      'ol.drive': 'Drive block the {def}: fire straight out at him and push him back.',
      'ol.down': 'Down block on the {def}: step inside toward the ball and push him down the line.',
      'ol.reach': 'Reach block the {def}: step {dirTo}, then up, and get on his outside shoulder.',
      'ol.seal': "Seal the {def}: step inside and wall him off so he can't chase the play.",
      'ol.double': 'Double team the {def} with the {mate}, then climb to the {lb}.',
      'ol.doubleStay': 'Double team the {def} with the {mate}. Stay on him while the {mate} climbs to the {lb}.',
      'ol.hinge': 'Hinge: step back and outside and wall off the {def}, so nobody chases the play from behind.',
      'ol.driveRun': 'Block the {def} like a run play: fire out at him so the defense believes the fake.',
      'ol.climb': 'Climb to the {def}: go straight up to the linebacker level and block him.',
      'ol.pull.trap': 'Pull and trap the {def}: step back, run behind the line and hit him from the inside.',
      'ol.pull.hole': 'Pull: run behind the line, go up through hole {hole} and block the {def}.',
      'ol.pull.kick': 'Pull and kick out the {def}: run behind the line and push him out from the inside.',
      'ol.pull.lead': 'Pull outside and lead for the ball carrier: block the {def}.',
      'ol.slide': 'Slide {dirTo} with the whole line, about 1 yard back, and block the {def} in your gap.',
      'ol.slideGap': 'Slide {dirTo} with the whole line, about 1 yard back. Nobody is in your gap: block whoever comes through it. Stay at the line.',
      'ol.help': 'Help the {mate} on the {def}: hit him together with the {mate} and stay at the line (pass play: never go downfield).',
      'route.blockFlat': 'Block for 1–2 seconds, then release to the flat: out toward the sideline on the side the QB rolls to (block-and-release).',
      'route.blockCrosser': 'Block for 1–2 seconds, then release: go up 4 yards and cross the field to the other side, about 15 yards deep (block-and-release).',

      // Defense / box view
      'def.leftKick': 'left for the kick-out',
      'def.read': 'unblocked (read)',
      'pwa.install': 'Install app',
      'pwa.update': 'New version available – tap to refresh',
      'pwa.ios.title': 'Install on your iPhone',
      'pwa.ios.step1': '1. In Safari, tap Share',
      'pwa.ios.step2': '2. Choose "Add to Home Screen"',
      'pwa.ios.close': 'Close',
      'box.then': 'then',
      'play.box': 'Box',
      'play.full': 'Full field',
      'play.defOn': 'Defense ✓',
      'play.defOff': 'Defense ✗',
      'card.target': 'You block: {def}',
      'card.targetThen': 'You block: {def}, then {lb}',

      'route.comeback': 'Run 12 yards straight up, stop, and come back toward the sideline to 10 yards (comeback).',
      'route.corner': 'Run 10 yards straight up, then cut on a diagonal toward the sideline, going deep (corner).',
      'route.in': 'Run 10 yards straight up, then cut across toward the middle of the field (10-yard in).',
      'route.drag': 'Run across the field close to the line, about 3 yards deep, toward the side the QB runs to (drag).',
      'route.flat': 'Run a few steps, then out toward the sideline on the side the QB rolls to, close to the line (flat).',
      'route.whip': 'Take 3–4 steps angled inside, like a slant, to about 3 yards. Plant your foot, turn back outside toward your sideline and run flat at about 3 yards (whip).',

      'motion.CAB': 'come in and stop next to the last player on the line',
      'motion.BUS': 'run across the formation to the other side',
      'motion.JET': 'run full speed across, just behind the line, and take the ball',
      'motion.SUB': 'run across deep, behind the QB and the T'
    },

    he: {
      'app.title': 'מאמן פלייבוק',
      'nav.back': '‹ חזרה',
      'lang.toggle': 'English',
      'lang.aria': 'החלפת שפה',
      'pos.label': 'העמדה שלי',
      'pos.none': '—',

      'filter.all': 'הכל',
      'pers.White': 'לבן',
      'pers.Gold': 'זהב',
      'pers.Green': 'ירוק',
      'pers.Black': 'שחור',

      'home.quiz': 'בחן אותי',
      'home.glossary': 'מילון מונחים',
      'home.plays': 'מהלכים',
      'home.empty': 'אין עדיין מהלכים בפרסונל הזה.',

      'play.play': '▶ הפעל',
      'play.replay': '↻ שוב',
      'play.prev': '‹ הקודם',
      'play.next': 'הבא ›',
      'play.tapHint': 'הקש על שחקן כדי לראות את המשימה שלו.',
      'play.notOnField': 'אתה לא על המגרש במהלך הזה.',
      'play.error': 'לא ניתן לבנות את הקריאה: {msg}',
      'play.rotate': 'טיפ: סובב את הטלפון לתצוגת מגרש גדולה יותר.',
      'card.assignment': 'משימה',

      'legend.route': 'route',
      'legend.block': 'חסימה',
      'legend.motion': 'motion',
      'legend.carry': 'נושא הכדור',
      'legend.fake': 'fake',

      'gloss.title': 'מילון מונחים',
      'gloss.search': 'חפש מונח…',
      'gloss.empty': 'לא נמצאו מונחים.',
      'gloss.close': 'הבנתי',

      'quiz.title': 'בוחן',
      'quiz.setup.pos': '1. העמדה שלך',
      'quiz.setup.type': '2. סוג בוחן',
      'quiz.setup.pers': '3. פרסונל (לא חובה)',
      'quiz.type.job': 'מה התפקיד שלך?',
      'quiz.type.picture': 'איזו תמונה נכונה?',
      'quiz.type.spot': 'איפה אתה עומד?',
      'quiz.type.draw': 'צייר את המסלול',
      'quiz.type.who': 'את מי אתה חוסם?',
      'quiz.type.mix': 'מיקס',
      'quiz.who.prompt': 'את מי אתה ({pos}) חוסם? הקש על שחקן ההגנה.',
      'quiz.who.then': 'נכון! ואז? הקש על ה-linebacker שאתה עולה אליו.',
      'quiz.who.detail': 'אתה חוסם את ה-{def}.',
      'quiz.who.detailThen': 'אתה חוסם את ה-{def}, ואז את ה-{lb}.',
      'quiz.needPos': 'בחר קודם את העמדה שלך.',
      'quiz.available': '{n} מהלכים זמינים. 10 שאלות.',
      'quiz.none': 'אין מהלכים עם העמדה והפרסונל האלה.',
      'quiz.start': 'התחל בוחן',
      'quiz.progress': '{n}/{total} · ✓{c}',
      'quiz.quit': 'סיים בוחן',
      'quiz.correct': 'נכון!',
      'quiz.wrong': 'לא נכון.',
      'quiz.next': 'הבא ›',
      'quiz.finish': 'לתוצאות ›',
      'quiz.watch': '▶ צפה',
      'quiz.job.prompt': 'מה התפקיד שלך בתור {pos}?',
      'quiz.picture.prompt': 'איזו תמונה מראה את הקריאה? (אתה = {pos})',
      'quiz.spot.prompt': 'הקש איפה אתה ({pos}) עומד.',
      'quiz.spot.detail': 'פספסת ב-{d} יארד.',
      'quiz.draw.prompt': 'צייר באצבע את המסלול שלך ({pos}), מהשחקן שלך.',
      'quiz.draw.clear': 'נקה',
      'quiz.draw.check': 'בדוק',
      'quiz.draw.legend': 'צהוב = שלך, לבן = הנכון.',
      'quiz.summary.title': 'הבוחן הסתיים',
      'quiz.summary.score': '{c} / {n}',
      'quiz.summary.missed': 'קריאות לחזרה (הקש כדי לפתוח):',
      'quiz.summary.perfect': 'מושלם! בלי טעויות.',
      'quiz.again': 'שחק שוב',
      'quiz.newSetup': 'שינוי הגדרות',

      'gap.A': 'A gap',
      'gap.B': 'B gap',
      'gap.C': 'C gap',
      'gap.EDGE': 'בחוץ',
      'side.left': 'שמאלי',
      'side.right': 'ימני',
      'dirTo.left': 'שמאלה',
      'dirTo.right': 'ימינה',

      'asg.block': 'חסום את השחקן שעומד מולך. אל תיתן לו לעבור אותך.',
      'asg.stalk': 'stalk block: חסום את הקורנר שמולך – תישאר מולו ואל תיתן לו לעבור.',
      'asg.carry': 'אתה מקבל את הכדור! קח את ה-handoff מה-QB ורוץ ישר דרך חור {hole} ({gap} {side}).',
      'asg.qbKeep': 'שמור את הכדור ורוץ דרך חור {hole} ({gap} {side}).',
      'asg.lead': 'רוץ לפני נושא הכדור דרך חור {hole} וחסום את ה-{def} (lead block).',
      'asg.qbHandoff': 'תן את הכדור ל-{carrier} (handoff), ואז תעמיד פנים שהכדור אצלך ורוץ {dirTo}.',
      'asg.edgePlay': 'רוץ החוצה לצד שאליו הולך הכדור וחסום את המגן הראשון שם (edge block).',
      'asg.sprintQB': 'קח 2 צעדים אחורה, רוץ {dirTo} מאחורי הקו וזרוק תוך כדי ריצה (SPRINT OUT).',
      'asg.edgeSprint': 'רוץ החוצה בצד שאליו רץ ה-QB ועשה kick-out ל-{def}: פגע בו מבפנים ודחוף אותו לכיוון הקו הצדדי.',
      'asg.protectBack': 'תישאר מאחור ותגן על ה-QB: חסום כל מי שמגיע מהצד השני.',
      'asg.motion': 'לפני ה-snap: {desc} ({type} motion).',
      'asg.none': 'עדיין לא הוגדרה משימה.',
      'asg.dive': 'אתה מקבל את הכדור! קח את ה-handoff ותיכנס לחור {hole} ({gap} {side}) מהר וישר (DIVE).',
      'asg.fakeWide': 'fake: רוץ רחב {dirTo} כאילו הכדור אצלך.',
      'asg.blockDeep': 'רוץ אל ה-safety או הקורנר הכי קרוב בעומק וחסום אותו.',
      'asg.kickOut': 'חסום את ה-end בצד ה{side} מבפנים החוצה (kick-out).',
      'asg.counterCarry': 'קח צעד אחד לצד השני, חזור, קח את ה-handoff ורוץ דרך חור {hole} ({gap} {side}) (COUNTER).',
      'asg.pitchCarry': 'רוץ רחב ל-edge ה{side}, תפוס את ה-PITCH מה-QB ורוץ מסביב ל-edge.',
      'asg.qbPitch': 'זרוק PITCH ל-{carrier} שרץ רחב לצד ה{side}.',
      'asg.crack': 'crack block: היכנס פנימה וחסום את ה-linebacker או ה-safety הכי קרוב.',
      'asg.jetCarry': 'אתה מקבל את הכדור! קח את ה-handoff בריצה ורוץ מסביב ל-edge ה{side} (JET).',
      'asg.jetT': 'תעמיד פנים שאתה מקבל את הכדור באמצע, ואז חסום.',
      'asg.blockOut': 'חסום את המגן שמולך ודחוף אותו לכיוון הקו הצדדי.',
      'asg.optionQB': 'שמור את הכדור ותתקוף את ה-edge ה{side} (OPTION / SPEED).',
      'asg.optionDive': 'תיכנס פנימה בצד ה{side} כאילו הכדור אצלך, ואז חסום.',
      'asg.pitchPath': 'רוץ רחב ותישאר בערך 4 יארד בחוץ ויארד אחד מאחורי ה-QB (pitch path).',
      'asg.qbDrop': 'קח את ה-snap, קח 2 צעדים אחורה וזרוק.',
      'asg.protect': 'תישאר ותגן על ה-QB: חסום כל מי שמגיע אליו.',
      'asg.qbBubble': 'קח את ה-snap וזרוק מהר לרסיבר של ה-BUBBLE.',
      'asg.blockBubble': 'חסום בשביל ה-BUBBLE: קח את המגן שמולו או את הכי קרוב מבחוץ, כדי שיהיה לו מקום.',
      'asg.blockNear': 'חסום את המגן הכי קרוב אליך ותישאר מולו.',
      'asg.bootQB': 'תעמיד פנים שאתה מוסר, ואז צא {dirTo} (BOOT) וזרוק תוך כדי ריצה.',
      'asg.bootFakeT': 'תעמיד פנים שאתה מקבל את הכדור בחור {hole}, ואז חסום את ה-A gap: כל מי שעובר בין ה-C לגארד.',
      'asg.jetFake': 'אחרי ה-snap תמשיך לרוץ לרוחב במהירות מלאה. אתה fake, בלי כדור.',

      'route.stop': 'רוץ 8 יארד, עצור והסתובב אל ה-QB (STOPS).',
      'route.sword': 'רוץ באלכסון לכיוון האמצע, לעומק 6–7 יארד בערך (SWORDS).',
      'route.go': 'רוץ ישר קדימה הכי מהר שאתה יכול (vertical).',
      'route.fade': 'צא קצת החוצה ורוץ עמוק קדימה, קרוב לקו הצדדי (fade).',
      'route.out': 'רוץ 5 יארד ישר קדימה, ואז חתוך לכיוון הקו הצדדי שלך (5-yard out).',
      'route.post': 'רוץ 10 יארד ישר קדימה, ואז חתוך באלכסון לכיוון האמצע, לעומק (post).',
      'route.crosser': 'רוץ כמה יארד קדימה, ואז לרוחב המגרש בעומק, בערך 15 יארד, לכיוון הצד שאליו יוצא ה-QB (crosser).',
      'route.bubble': 'צעד אחורה והחוצה לכיוון הקו הצדדי ותפוס את המסירה המהירה (BUBBLE).',

      'why.start': 'התחלת {mine}, המסלול מתחיל {right}.',
      'why.noBreak': 'לא חתכת. במסלול הזה חותכים בעומק של כ-{c} יארד.',
      'why.extraBreak': 'המסלול הזה ישר, בלי חיתוך.',
      'why.depth': 'חתכת בעומק {d} יארד, החיתוך הוא בערך ב-{c} יארד.',
      'why.after': 'חתכת {mine}, המסלול חותך {right}.',
      'why.block': 'החסימה שלך נגמרת {d} יארד מהמקום הנכון.',
      'why.motion': 'ה-motion שלך הולך למקום הלא נכון.',
      'why.short': 'צייר מסלול ארוך יותר.',
      'dirw.in': 'פנימה',
      'dirw.out': 'החוצה',
      'dirw.back': 'אחורה לכיוון הקו',
      'dirw.up': 'קדימה',
      'dirw.upIn': 'קדימה ופנימה',
      'dirw.upOut': 'קדימה והחוצה',
      'dirw.left': 'שמאלה',
      'dirw.right': 'ימינה',
      'dirw.pullLeft': 'מאחורי הקו שמאלה (pull)',
      'dirw.pullRight': 'מאחורי הקו ימינה (pull)',
      'why.lineDir': 'חסמת {mine}, החסימה הולכת {right}.',

      'ol.drive': 'drive block על ה-{def}: צא ישר עליו ודחוף אותו אחורה.',
      'ol.down': 'down block על ה-{def}: צעד פנימה לכיוון הכדור ודחוף אותו לאורך הקו.',
      'ol.reach': 'reach block על ה-{def}: צעד {dirTo}, ואז קדימה, ותגיע לכתף החיצונית שלו.',
      'ol.seal': 'seal על ה-{def}: צעד פנימה ותעמוד כמו קיר, כדי שלא ירדוף אחרי המהלך.',
      'ol.double': 'double team על ה-{def} יחד עם ה-{mate}, ואז climb ל-{lb}.',
      'ol.doubleStay': 'double team על ה-{def} יחד עם ה-{mate}. תישאר עליו בזמן שה-{mate} עולה ל-{lb}.',
      'ol.hinge': 'hinge: צעד אחורה והחוצה ותעמוד כקיר מול ה-{def}, כדי שאף אחד לא ירדוף אחרי המהלך מאחור.',
      'ol.driveRun': 'חסום את ה-{def} כמו במהלך ריצה: צא עליו חזק כדי שההגנה תאמין להטעיה.',
      'ol.climb': 'climb ל-{def}: עלה ישר לגובה של ה-linebackers וחסום אותו.',
      'ol.pull.trap': 'pull ו-trap על ה-{def}: צעד אחורה, רוץ מאחורי הקו ופגע בו מבפנים.',
      'ol.pull.hole': 'pull: רוץ מאחורי הקו, עלה דרך חור {hole} וחסום את ה-{def}.',
      'ol.pull.kick': 'pull ו-kick-out על ה-{def}: רוץ מאחורי הקו ודחוף אותו החוצה מבפנים.',
      'ol.pull.lead': 'pull החוצה והובל את נושא הכדור: חסום את ה-{def}.',
      'ol.slide': 'slide {dirTo} עם כל הקו, בערך יארד אחורה, וחסום את ה-{def} ב-gap שלך.',
      'ol.slideGap': 'slide {dirTo} עם כל הקו, בערך יארד אחורה. אין אף אחד ב-gap שלך: חסום את מי שעובר בו. תישאר על הקו.',
      'ol.help': 'עזור ל-{mate} על ה-{def}: פגע בו יחד עם ה-{mate} ותישאר על הקו (מהלך מסירה: אסור לעלות קדימה).',
      'route.blockFlat': 'חסום 1–2 שניות, ואז צא ל-flat: החוצה לכיוון הקו הצדדי בצד שאליו יוצא ה-QB (block-and-release).',
      'route.blockCrosser': 'חסום 1–2 שניות, ואז צא: עלה 4 יארד וחצה את המגרש לצד השני, בעומק של בערך 15 יארד (block-and-release).',

      'def.leftKick': 'נשאר ל-kick-out',
      'def.read': 'unblocked (read)',
      'pwa.install': 'התקן את האפליקציה',
      'pwa.update': 'יש גרסה חדשה – הקש לרענון',
      'pwa.ios.title': 'התקנה באייפון',
      'pwa.ios.step1': '1. ב-Safari, הקש על כפתור השיתוף',
      'pwa.ios.step2': '2. בחר "הוסף למסך הבית"',
      'pwa.ios.close': 'סגור',
      'box.then': 'ואז',
      'play.box': 'box',
      'play.full': 'כל המגרש',
      'play.defOn': 'הגנה ✓',
      'play.defOff': 'הגנה ✗',
      'card.target': 'אתה חוסם: {def}',
      'card.targetThen': 'אתה חוסם: {def}, ואז {lb}',

      'route.comeback': 'רוץ 12 יארד ישר קדימה, עצור וחזור לכיוון הקו הצדדי, לעומק 10 יארד (comeback).',
      'route.corner': 'רוץ 10 יארד ישר קדימה, ואז חתוך באלכסון לכיוון הקו הצדדי, לעומק (corner).',
      'route.in': 'רוץ 10 יארד ישר קדימה, ואז חתוך לרוחב לכיוון אמצע המגרש (10-yard in).',
      'route.drag': 'רוץ לרוחב המגרש קרוב לקו, בעומק של בערך 3 יארד, לכיוון הצד שאליו רץ ה-QB (drag).',
      'route.flat': 'רוץ כמה צעדים ואז החוצה לכיוון הקו הצדדי בצד שאליו יוצא ה-QB, קרוב לקו (flat).',
      'route.whip': 'צעד 3–4 צעדים באלכסון פנימה, כמו slant, לעומק של בערך 3 יארד. נעץ רגל, הסתובב חזרה החוצה לכיוון הקו הצדדי שלך ורוץ ישר בעומק של בערך 3 יארד (whip).',

      'motion.CAB': 'התקרב פנימה ועצור ליד השחקן האחרון על הקו',
      'motion.BUS': 'רוץ לרוחב המערך לצד השני',
      'motion.JET': 'רוץ במהירות מלאה לרוחב, ממש מאחורי הקו, וקח את הכדור',
      'motion.SUB': 'רוץ לצד השני בעומק, מאחורי ה-QB וה-T'
    }
  };

  const KEY = 'pb.lang';
  const listeners = [];
  let lang = 'he'; // Hebrew is the default
  try { const saved = localStorage.getItem(KEY); if (STRINGS[saved]) lang = saved; } catch (e) { /* storage blocked */ }

  function t(key, params) {
    let s = STRINGS[lang][key];
    if (s === undefined) s = STRINGS.en[key];
    if (s === undefined) return key;
    if (params) {
      s = s.replace(/\{(\w+)\}/g, (m, k) => {
        const v = params[k];
        if (v === undefined || v === null) return m;
        const str = String(v);
        return str[0] === '@' ? t(str.slice(1)) : str;
      });
    }
    return s;
  }

  // Translate [data-i18n] text, [data-i18n-aria] labels, [data-i18n-ph] placeholders; set lang/dir.
  function apply(root) {
    const html = document.documentElement;
    const r = root || document;
    html.lang = lang;
    html.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.title = t('app.title');
    r.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.getAttribute('data-i18n')); });
    r.querySelectorAll('[data-i18n-aria]').forEach(n => { n.setAttribute('aria-label', t(n.getAttribute('data-i18n-aria'))); });
    r.querySelectorAll('[data-i18n-ph]').forEach(n => { n.setAttribute('placeholder', t(n.getAttribute('data-i18n-ph'))); });
  }

  function setLang(l) {
    if (!STRINGS[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
    apply();
    listeners.forEach(fn => fn(l));
  }

  // true if the key has its own text in that language (used by checks).
  const has = (key, l) => STRINGS[l] && STRINGS[l][key] !== undefined;

  PB.t = t;
  PB.i18n = {
    t, apply, setLang, has,
    get lang() { return lang; },
    onChange(fn) { listeners.push(fn); }
  };
})(window.PB = window.PB || {});
