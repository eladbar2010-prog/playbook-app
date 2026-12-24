/* JV mini glossary. Purely declarative. match: words that become tappable in texts and play names.
 * ALL-CAPS words match only in capitals (so the English word "in" never links to IN).
 */
(function (PB) {
  'use strict';
  PB.data = PB.data || {};

  PB.data.glossary = [
    { id: 'go', term: 'GO', match: ['GO'],
      en: 'Run straight up the field as fast as you can.',
      he: 'ריצה ישר קדימה, הכי מהר שאפשר.' },
    { id: 'post', term: 'POST', match: ['POST'],
      en: 'Run up, then cut deep toward the middle of the field (toward the goal post).',
      he: 'ריצה קדימה ואז חיתוך לעומק לכיוון אמצע המגרש (לכיוון עמוד השער).' },
    { id: 'slant', term: 'SLANT', match: ['SLANT'],
      en: 'A few quick steps, then a sharp cut on an angle.',
      he: 'כמה צעדים מהירים ואז חיתוך חד באלכסון.' },
    { id: 'hitch', term: 'HITCH', match: ['HITCH'],
      en: 'Run 5 yards, stop and turn back to face the QB.',
      he: 'ריצה של 5 יארד, עצירה וסיבוב בחזרה אל ה-QB.' },
    { id: 'flat', term: 'FLAT', match: ['FLAT'],
      en: 'The area close to the line, near the sideline. A flat route runs out there, 3–5 yards deep.',
      he: 'האזור קרוב לקו, ליד הקו הצדדי. מסלול FLAT רץ לשם, בעומק 3–5 יארד.' },
    { id: 'out', term: 'OUT', match: ['OUT'],
      en: 'Toward the sideline. An OUT route runs up, then cuts toward the sideline.',
      he: 'לכיוון הקו הצדדי. מסלול OUT רץ קדימה ואז חותך לכיוון הקו הצדדי.' },
    { id: 'in', term: 'IN', match: ['IN'],
      en: 'Toward the middle of the field. An IN route runs up, then cuts toward the middle.',
      he: 'לכיוון אמצע המגרש. מסלול IN רץ קדימה ואז חותך לכיוון האמצע.' },
    { id: 'wheel', term: 'WHEEL', match: ['WHEEL'],
      en: 'Run out into the flat, then turn and run up the sideline – like a wheel.',
      he: 'ריצה החוצה אל ה-FLAT ואז סיבוב ועלייה לאורך הקו הצדדי – כמו גלגל.' },
    { id: 'swing', term: 'SWING', match: ['SWING'],
      en: 'From behind the line, run out to the side in a round curve.',
      he: 'מאחורי הקו, ריצה החוצה לצד בקשת עגולה.' },
    { id: 'mesh', term: 'MESH', match: ['MESH'],
      en: 'Two receivers cross each other close to the line, one just under the other.',
      he: 'שני שחקנים שחוצים זה את זה קרוב לקו, אחד מתחת לשני.' },
    { id: 'pitch', term: 'PITCH', match: ['PITCH'],
      en: 'A short toss of the ball, sideways or backward, to a teammate behind the line.',
      he: 'מסירה קצרה הצידה או אחורה לחבר לקבוצה, מאחורי הקו.' },
    { id: 'man', term: 'MAN', match: ['MAN'],
      en: 'Man defense: every defender covers one player and stays with him everywhere.',
      he: 'הגנת MAN: כל מגן שומר על שחקן אחד ונשאר צמוד אליו לכל מקום.' },
    { id: 'zone', term: 'ZONE', match: ['ZONE'],
      en: 'Zone defense: every defender guards an area and covers whoever comes into it.',
      he: 'הגנת ZONE: כל מגן שומר על אזור ולוקח את מי שנכנס אליו.' },
    { id: 'rusher', term: 'rusher', match: ['rusher'],
      en: 'The defender who runs at the QB to pull his flag.',
      he: 'המגן שרץ אל ה-QB כדי להוריד לו את הדגל.' },
    { id: 'snapper', term: 'snapper', match: ['snapper'],
      en: 'The player at the ball who snaps it to the QB, then runs his route.',
      he: 'השחקן שעומד ליד הכדור, מוסר אותו ל-QB ואז רץ את המסלול שלו.' }
  ];
})(window.PB = window.PB || {});
