/* Quiz type "What's your job?" — 4 written answers.
 * Distractors come from other categories first (route / block / carry / motion),
 * at most one from the same category, and never two answers that read nearly the same.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const D = PB.data;
  const SIMILAR = 0.5; // word-overlap (Jaccard) above this = "nearly the same text"

  // A job = list of assignment parts (motion + main) and a category.
  const jobOf = (play, id) => ({
    parts: [play.pre[id], play.assign[id]].filter(Boolean),
    cat: play.pre[id] ? 'motion' : (play.assign[id] && play.assign[id].cat) || 'block'
  });
  const textOf = job => job.parts.map(a => t(a.key, a.params)).join(' ');

  // Every job in the playbook + generic ones (all routes, carries through every hole).
  function pool() {
    const out = [];
    PB.quiz.plays().forEach(p => p.order.forEach(id => { if (!PB.quiz.isLine(id)) out.push(jobOf(p, id)); }));
    Object.keys(D.routes).forEach(r => out.push({ parts: [{ key: 'route.' + r }], cat: 'route' }));
    Object.keys(D.numbering.holes).forEach(h => out.push({
      parts: [{ key: 'asg.carry', params: { hole: h, gap: '@gap.' + D.numbering.gaps[h], side: '@side.' + (D.numbering.holes[h] < 0 ? 'left' : 'right') } }],
      cat: 'carry'
    }));
    return out.filter(j => j.cat !== 'qb'); // QB jobs are too obviously wrong for a receiver/back
  }

  const words = s => new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1));
  function similarity(a, b) {
    const A = words(a), B = words(b);
    let inter = 0;
    A.forEach(w => { if (B.has(w)) inter++; });
    return inter / (A.size + B.size - inter || 1);
  }

  /* Linemen: the answers are block TYPES. Wrong answers use other block types, with defenders
   * and teammates from this play so they read like real jobs. */
  const OL_KEYS = ['ol.drive', 'ol.down', 'ol.reach', 'ol.seal', 'ol.hinge', 'ol.double', 'ol.climb',
    'ol.pull.trap', 'ol.pull.hole', 'ol.pull.kick', 'ol.pull.lead', 'ol.slide'];
  const family = k => ({ 'ol.doubleStay': 'ol.double', 'ol.driveRun': 'ol.drive' }[k] || k);
  function lineJobs(play, pos) {
    const a = play.assign[pos], correct = jobOf(play, pos);
    const defs = play.defOrder.filter(id => play.defense[id].kind !== 'db');
    const lbs = play.defOrder.filter(id => play.defense[id].kind === 'lb');
    const mates = ['LT', 'LG', 'C', 'RG', 'RT'].filter(id => id !== pos);
    const wrong = U.shuffle(OL_KEYS.filter(k => k !== family(a.key))).slice(0, 3).map(key => ({
      parts: [{ key, params: {
        def: U.pick(defs.filter(d => d !== a.target)), lb: U.pick(lbs), mate: U.pick(mates),
        hole: U.pick(['1', '2', '3', '4']), dirTo: '@dirTo.' + U.pick(['left', 'right'])
      } }],
      cat: 'block'
    }));
    return { options: U.shuffle([{ job: correct, ok: true }].concat(wrong.map(j => ({ job: j, ok: false })))), answered: null };
  }

  function create(play, pos) {
    if (PB.quiz.isLine(pos)) return lineJobs(play, pos);
    const correct = jobOf(play, pos);
    const chosen = [correct];
    const ok = j => chosen.every(c => similarity(textOf(c), textOf(j)) < SIMILAR);
    const all = U.shuffle(pool());
    const others = all.filter(j => j.cat !== correct.cat);
    const same = all.filter(j => j.cat === correct.cat);

    // 2 from other categories, then 1 clearly different same-category one, then fill from others.
    for (const j of others) { if (chosen.length >= 3) break; if (ok(j)) chosen.push(j); }
    for (const j of same) { if (ok(j)) { chosen.push(j); break; } }
    for (const j of others) { if (chosen.length >= 4) break; if (!chosen.includes(j) && ok(j)) chosen.push(j); }

    return {
      options: U.shuffle(chosen.map(j => ({ job: j, ok: j === correct }))),
      answered: null
    };
  }

  function render(q, body, api) {
    const play = api.play;
    body.innerHTML =
      '<div class="qz-main"><div class="field qz-field"></div></div>' +
      `<div class="qz-side"><p class="qz-prompt">${U.esc(t('quiz.job.prompt', { pos: q.pos }))}</p><div class="answers"></div></div>`;
    const field = new PB.Field(body.querySelector('.qz-field'));
    q.ui = { field };
    const view = PB.quiz.viewFor(q.pos);
    field.render(play, { showPaths: !!q.result, focus: q.pos, view, targets: !!q.result });

    const box = body.querySelector('.answers');
    const paint = () => {
      box.innerHTML = q.options.map((o, i) => {
        let cls = 'answer';
        if (q.result) cls += o.ok ? ' correct' : i === q.answered ? ' wrong' : '';
        return `<button type="button" class="${cls}" data-i="${i}"${q.result ? ' disabled' : ''}>${U.esc(textOf(o.job))}</button>`;
      }).join('');
    };
    paint();
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b || q.result) return;
      q.answered = +b.getAttribute('data-i');
      api.finish(q.options[q.answered].ok ? 'correct' : 'wrong');
      paint();
      field.render(play, { showPaths: true, focus: q.pos, view }); // reveal
      field.animate();
    });
  }

  PB.quiz.register('job', { create, render, watch: q => q.ui.field.animate() });
})(window.PB = window.PB || {});
