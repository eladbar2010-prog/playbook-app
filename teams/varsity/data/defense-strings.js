/* Varsity defense texts (merged into PB.data.strings). dj = one job for every play (line, blitz),
 * dr = run job, dp = pass job. Football terms stay in English. Every key in BOTH en and he.
 */
(function (PB) {
  'use strict';
  const S = PB.data.strings;
  Object.assign(S.en, {
    'dside.strong': 'strong', 'dside.weak': 'weak',
    'dscreen.left': 'left on the screen', 'dscreen.right': 'right on the screen',
    'dj.gap': 'Attack the {gap} on the {side} side ({screen}). Nobody runs through it.',
    'dj.tankN': 'TANK: you go first. Cross in front of the center into the {gap} on the {side} side ({screen}).',
    'dj.tankT': 'TANK: wait for the N to cross, then loop behind him into the {gap} on the {side} side ({screen}).',
    'dj.twistT': 'TWIST: you go first. Go outside into the {gap} on the {side} side ({screen}).',
    'dj.twistEnd': 'TWIST: wait for the T to go outside, then loop behind him into the {gap} on the {side} side ({screen}).',
    'dj.blitz': 'Blitz! Run through the {gap} on the {side} side ({screen}) and go get the QB.',
    'dr.gap': 'Fill the {gap} on the {side} side ({screen}).',
    'dr.edge': 'Stay outside on the {side} side ({screen}) and don\'t let the run get around you.',
    'dp.deepThird': 'Drop to the deep third on the {side} side ({screen}). Nobody gets behind you.',
    'dp.deepMiddle': 'Drop to the deep third in the middle. Nobody gets behind you.',
    'dp.flat': 'Drop to the flat zone on the {side} side: short and outside.',
    'dp.hook': 'Drop to the hook zone on the {side} side: short and inside.',
    'dp.middle': 'The other inside linebacker is blitzing, so the short middle is all yours.',
    'dp.man': 'Man coverage on {who}. Go wherever he goes.',
    'dp.manT': 'Man coverage on the T (the running back).',
    'dp.free': 'You are alone deep in the middle. Help on every long pass.',
    'dp.stubbyJ': 'Take #2 ({two}), unless #3 ({three}) comes to you. Then take #3.',
    'dp.stubbyFS': 'Take #3 ({three}), unless he cuts in or out. Then move to #2 ({two}).',
    'dp.stubbyS': 'Take the first receiver who comes inside.',
    'dp.stubbyW': 'Run first. On a pass, jump the slant. No slant? Drop deep along the hash.',
    'dnote.stubby': 'Trips: the cover becomes STUBBY.',
    'dnote.stubbyBlitz': 'Trips: the cover becomes STUBBY and the blitz is off.'
  });
  Object.assign(S.he, {
    'dside.strong': 'החזק', 'dside.weak': 'החלש',
    'dscreen.left': 'שמאל במסך', 'dscreen.right': 'ימין במסך',
    'dj.gap': 'תקוף את ה-{gap} בצד {side} ({screen}). אף אחד לא רץ דרכו.',
    'dj.tankN': 'TANK: אתה יוצא ראשון. חצה לפני הסנטר אל ה-{gap} בצד {side} ({screen}).',
    'dj.tankT': 'TANK: חכה שה-N יחצה, ואז היכנס מאחוריו אל ה-{gap} בצד {side} ({screen}).',
    'dj.twistT': 'TWIST: אתה יוצא ראשון. צא החוצה אל ה-{gap} בצד {side} ({screen}).',
    'dj.twistEnd': 'TWIST: חכה שה-T יצא החוצה, ואז היכנס מאחוריו אל ה-{gap} בצד {side} ({screen}).',
    'dj.blitz': 'בליץ! רוץ דרך ה-{gap} בצד {side} ({screen}) אל ה-QB.',
    'dr.gap': 'סגור את ה-{gap} בצד {side} ({screen}).',
    'dr.edge': 'תישאר בחוץ בצד {side} ({screen}) ואל תיתן לריצה לעקוף אותך.',
    'dp.deepThird': 'רד לשליש העמוק בצד {side} ({screen}). אף אחד לא עובר מאחוריך.',
    'dp.deepMiddle': 'רד לשליש העמוק באמצע. אף אחד לא עובר מאחוריך.',
    'dp.flat': 'רד ל-flat zone בצד {side}: קצר ובחוץ.',
    'dp.hook': 'רד ל-hook zone בצד {side}: קצר ובפנים.',
    'dp.middle': 'הליינבקר הפנימי השני בבליץ, אז כל האמצע הקצר שלך.',
    'dp.man': 'שמירה אישית על {who}. לך איתו לכל מקום.',
    'dp.manT': 'שמירה אישית על ה-T (הרץ).',
    'dp.free': 'אתה לבד בעומק באמצע. עזור בכל מסירה ארוכה.',
    'dp.stubbyJ': 'קח את מספר 2 ({two}), אלא אם מספר 3 ({three}) בא אליך. אז קח את 3.',
    'dp.stubbyFS': 'קח את מספר 3 ({three}), אלא אם הוא חותך פנימה או החוצה. אז עבור למספר 2 ({two}).',
    'dp.stubbyS': 'קח את הרסיבר הראשון שנכנס פנימה.',
    'dp.stubbyW': 'קודם ריצה. במסירה, קפוץ על ה-slant. אין slant? רד לעומק לאורך ה-hash.',
    'dnote.stubby': 'טריפס: הקאבר הופך ל-STUBBY.',
    'dnote.stubbyBlitz': 'טריפס: הקאבר הופך ל-STUBBY והבליץ מתבטל.'
  });
})(window.PB = window.PB || {});
