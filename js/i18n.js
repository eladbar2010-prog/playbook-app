/* Translations + language switching.
 * t(key, params): {name} placeholders are filled from params; a param value
 * starting with '@' is itself a translation key (e.g. '@side.left').
 * Football terms stay in English in both languages.
 * Shared UI texts live here; the team's own texts (assignments, routes, ...) come from
 * teams/<id>/data/strings.js (PB.data.strings) and are merged in. Languages: the team config's
 * `languages` (the first one is the default).
 */
(function (PB) {
  'use strict';

  const STRINGS = {
    en: {
      'app.title': 'Playbook Trainer',
      'app.titleShort': 'Playbook',
      'nav.back': '‹ Back',
      // Profile: entry (name → team code), profile page, home greeting
      'entry.name.q': "What's your name?",
      'entry.name.ph': 'First name',
      'entry.name.hint': 'First name only.',
      'entry.next': 'Next',
      'entry.code.q': 'Hi {name}! What is your team code?',
      'entry.code.ph': 'Team code',
      'entry.code.hint': 'Your coach gives you the code.',
      'entry.code.for': 'Joining: {team}',
      'entry.go': "Let's go!",
      'entry.err.name': 'Type your first name (2–20 letters).',
      'entry.err.code': "Hmm, that code didn't work. Check it with your coach and try again 🙂",
      'entry.err.sameTeam': "You're already on this team 🙂",
      'profile.aria': 'My profile ({name})',
      'profile.title': 'My profile',
      'profile.name': 'Name',
      'profile.save': 'Save',
      'profile.saved': 'Saved ✓',
      'profile.team': 'Team',
      'profile.switch': 'Switch team',
      'profile.switch.q': "Type the other team's code",
      'profile.switch.go': 'Switch',
      'profile.logout': 'Log out',
      'profile.logout.note': 'Your quiz progress stays saved on this phone.',
      'home.greet': 'Hi {name} 👋',
      'lang.toggle': 'עברית',
      'lang.aria': 'Switch language',
      'pos.label': 'My position',
      'pos.none': '—',

      'filter.all': 'All',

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
      'legend.option': 'Option',
      'legend.zone': 'Zone',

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
      // Teams with defense / route questions and gamify (unused by teams without them)
      'quiz.setup.def': 'Defense',
      'quiz.setup.play': 'Play',
      'quiz.type.route': "What's your route?",
      'quiz.type.cover': 'Who do you cover?',
      'quiz.route.prompt': 'Which route does {pos} run?',
      'quiz.cover.prompt': '{def} defense. You are {pos}. Who do you cover? Tap him.',
      'quiz.cover.nobody': 'Nobody – keep dropping',
      'quiz.progressFun': '{n}/{total} · ⭐ {pts} · 🔥 {streak}',
      'quiz.earned': '+{pts} ⭐',
      'quiz.tryAgain': 'Try again',
      'why.cover.man': 'In MAN you stay with your man: {who}.',
      'why.cover.zone': '{who} is the first one into your zone.',
      'why.cover.nobody': 'Nobody comes into your zone – keep dropping.',
      'why.cover.rush': 'The rusher goes for the QB ({who}).',
      'fun.bar': '🏆 {pts} points · 🔥 best streak {best}',
      'fun.stars': '{n} of 3 stars',

      'side.left': 'left',
      'side.right': 'right',
      'dirTo.left': 'to the left',
      'dirTo.right': 'to the right',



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


      // Defense book (js/defense.js, js/defense-quiz.js)
      'tab.offense': 'Offense',
      'tab.defense': 'Defense',
      'home.count': '{n} plays',
      'play.count': 'Play {n} of {total}',
      'play.defHide': 'Hide defense',
      'play.defShow': 'Show defense',
      'pos.short': 'Position:',
      'home.glossaryShort': 'Glossary',
      'dfb.coverage': 'COVERAGE',
      'dfb.vsTrips': 'vs trips',
      'dfb.play': 'Play',
      'dfb.bases': 'BASE',
      'dfb.stunts': 'STUNTS',
      'dfb.blitzTag': 'Blitz',
      'dfb.addPlay': '+ Add a play',
      'dfb.removePlay': 'Remove play',
      'dfb.pick.cover': 'Cover',
      'dfb.pick.front': 'Base',
      'dfb.pick.stunt': 'Stunt',
      'dfb.pick.blitz': 'Blitz',
      'dfb.nothing': 'None',
      'dfb.tapHint': 'Tap a defender, or pick your position, to see the job.',
      'dfb.job': 'Your job',
      'dfb.run': 'Run',
      'dfb.pass': 'Pass',
      'dfb.quizTitle': 'Defense quiz',
      'dfb.q.spot': 'Tap where you ({pos}) line up.',
      'dfb.q.job': 'What is your job as {pos}?',
      'dfb.q.off': 'You were {d} yards off.',
      'dfb.q.available': '10 questions: bases, stunts, blitzes and covers against every formation.',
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


    },

    he: {
      'app.title': 'מאמן פלייבוק',
      'app.titleShort': 'פלייבוק',
      'nav.back': '‹ חזרה',
      'entry.name.q': 'איך קוראים לך?',
      'entry.name.ph': 'שם פרטי',
      'entry.name.hint': 'רק שם פרטי.',
      'entry.next': 'המשך',
      'entry.code.q': 'היי {name}! מה קוד הקבוצה שלך?',
      'entry.code.ph': 'קוד קבוצה',
      'entry.code.hint': 'את הקוד מקבלים מהמאמן.',
      'entry.code.for': 'מצטרף ל: {team}',
      'entry.go': 'יאללה!',
      'entry.err.name': 'כתוב את השם הפרטי שלך (2–20 אותיות).',
      'entry.err.code': 'הקוד הזה לא עבד. בדוק אותו עם המאמן ונסה שוב 🙂',
      'entry.err.sameTeam': 'אתה כבר בקבוצה הזו 🙂',
      'profile.aria': 'הפרופיל שלי ({name})',
      'profile.title': 'הפרופיל שלי',
      'profile.name': 'שם',
      'profile.save': 'שמור',
      'profile.saved': 'נשמר ✓',
      'profile.team': 'קבוצה',
      'profile.switch': 'החלף קבוצה',
      'profile.switch.q': 'הקלד את הקוד של הקבוצה האחרת',
      'profile.switch.go': 'החלף',
      'profile.logout': 'התנתק',
      'profile.logout.note': 'ההתקדמות שלך בחידונים נשמרת בטלפון הזה.',
      'home.greet': 'היי {name} 👋',
      'lang.toggle': 'English',
      'lang.aria': 'החלפת שפה',
      'pos.label': 'העמדה שלי',
      'pos.none': '—',

      'filter.all': 'הכל',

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
      'legend.option': 'option',
      'legend.zone': 'zone',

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
      // קבוצות עם שאלות הגנה / מסלול ומשחקיות (לא בשימוש בקבוצות בלעדיהן)
      'quiz.setup.def': 'הגנה',
      'quiz.setup.play': 'מהלך',
      'quiz.type.route': 'מה המסלול שלך?',
      'quiz.type.cover': 'את מי אתה שומר?',
      'quiz.route.prompt': 'איזה מסלול רץ {pos}?',
      'quiz.cover.prompt': 'הגנת {def}. אתה {pos}. את מי אתה שומר? הקש עליו.',
      'quiz.cover.nobody': 'אף אחד – ממשיך לרדת אחורה',
      'quiz.progressFun': '{n}/{total} · ⭐ {pts} · 🔥 {streak}',
      'quiz.earned': '+{pts} ⭐',
      'quiz.tryAgain': 'נסה שוב',
      'why.cover.man': 'ב-MAN נשארים עם השחקן שלך: {who}.',
      'why.cover.zone': '{who} הוא הראשון שנכנס ל-zone שלך.',
      'why.cover.nobody': 'אף אחד לא נכנס ל-zone שלך – ממשיכים לרדת אחורה.',
      'why.cover.rush': 'ה-rusher רץ על ה-QB ({who}).',
      'fun.bar': '🏆 {pts} נקודות · 🔥 רצף שיא {best}',
      'fun.stars': '{n} מתוך 3 כוכבים',

      'side.left': 'שמאלי',
      'side.right': 'ימני',
      'dirTo.left': 'שמאלה',
      'dirTo.right': 'ימינה',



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


      // Defense book (js/defense.js, js/defense-quiz.js)
      'tab.offense': 'התקפה',
      'tab.defense': 'הגנה',
      'home.count': '{n} מהלכים',
      'play.count': 'Play {n} of {total}',
      'play.defHide': 'הסתר הגנה',
      'play.defShow': 'הצג הגנה',
      'pos.short': 'עמדה:',
      'home.glossaryShort': 'מילון',
      'dfb.coverage': 'COVERAGE',
      'dfb.vsTrips': 'מול טריפס',
      'dfb.play': 'מהלך',
      'dfb.bases': 'BASE',
      'dfb.stunts': 'STUNTS',
      'dfb.blitzTag': 'בליץ',
      'dfb.addPlay': '+ שים מהלך',
      'dfb.removePlay': 'הסר מהלך',
      'dfb.pick.cover': 'קאבר',
      'dfb.pick.front': 'בסיס',
      'dfb.pick.stunt': 'סטאנט',
      'dfb.pick.blitz': 'בליץ',
      'dfb.nothing': 'בלי',
      'dfb.tapHint': 'הקש על שחקן הגנה, או בחר עמדה, כדי לראות את התפקיד.',
      'dfb.job': 'התפקיד שלך',
      'dfb.run': 'ריצה',
      'dfb.pass': 'מסירה',
      'dfb.quizTitle': 'בוחן הגנה',
      'dfb.q.spot': 'הקש איפה אתה ({pos}) עומד.',
      'dfb.q.job': 'מה התפקיד שלך בתור {pos}?',
      'dfb.q.off': 'פספסת ב-{d} יארד.',
      'dfb.q.available': '10 שאלות: בסיסים, סטאנטים, בליצים וקאברים מול כל המערכים.',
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


    }
  };

  // The team's texts on top of the shared ones; only the team's languages are offered.
  const TEAM = PB.team || {};
  const LANGS = (TEAM.languages || Object.keys(STRINGS)).filter(l => STRINGS[l]);
  const teamStrings = (PB.data && PB.data.strings) || {};
  LANGS.forEach(l => Object.assign(STRINGS[l], teamStrings[l] || {}));

  const KEY = 'lang';
  const store = PB.store;
  const listeners = [];
  let lang = LANGS[0]; // the team's default language
  const saved = store.get(KEY, null);
  const prof = PB.profile && PB.profile.getProfile();
  if (LANGS.includes(saved)) lang = saved;
  else if (prof && LANGS.includes(prof.lang)) lang = prof.lang; // first visit: the language picked on the entry screen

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

  // save = false: only for now (the entry screen, before the player's team is known).
  function setLang(l, save) {
    if (!LANGS.includes(l) || l === lang) return;
    lang = l;
    if (save !== false) store.set(KEY, l);
    apply();
    listeners.forEach(fn => fn(l));
  }

  // true if the key has its own text in that language (used by checks).
  const has = (key, l) => STRINGS[l] && STRINGS[l][key] !== undefined;

  PB.t = t;
  PB.i18n = {
    t, apply, setLang, has,
    get lang() { return lang; },
    languages: LANGS,
    onChange(fn) { listeners.push(fn); }
  };
})(window.PB = window.PB || {});
