/* Defense screen: a defensive call against an offensive formation, and the job of every defender.
 * Routes: #/defense (this screen), #/defense/quiz (js/defense-quiz.js).
 * Only for teams whose rules register PB.engine.defenseBook (calls, looks, positions, label, kind, isBox,
 * build(callId, lookId, side, opts)); nothing here names a team's calls or players.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util, $ = U.$, esc = U.esc;
  const BOOK = PB.engine.defenseBook || null;
  const store = PB.store;
  const SIDES = Object.keys((PB.team.call || {}).sides || {});

  const st = { quiz: false, call: '', look: '', side: SIDES[0], pos: '', tapped: null, wide: false };
  let nav = null, root = null, field = null;

  const label = id => BOOK.label(id);
  // The parts of a defender's job: [[heading key, assignment], ...]
  const parts = job => (job.all ? [['', job.all]] : [['dfb.run', job.run], ['dfb.pass', job.pass]].filter(p => p[1]));
  // headings: 'Run: … Pass: …' only when he has both jobs.
  const jobText = job => {
    const p = parts(job);
    return p.map(([h, a]) => (p.length > 1 ? t(h) + ': ' : '') + t(a.key, a.params)).join(' ');
  };
  // Yards shown on the full view: everyone on both teams + the deep zones.
  function frameOf(play) {
    const xs = play.order.map(id => play.players[id].x0).concat(play.defOrder.map(id => play.defense[id].x));
    return { minX: Math.min.apply(null, xs) - 3, maxX: Math.max.apply(null, xs) + 3, minY: -9, maxY: 17.2 };
  }
  // What changes against this formation.
  const noteOf = play => (play.trips ? t(play.blitzOff ? 'dnote.stubbyBlitz' : 'dnote.stubby') : '');

  const options = (list, cur) => list.map(([v, text]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(text)}</option>`).join('');

  function renderBook() {
    root.innerHTML =
      `<div class="dfb">
        <div class="dfb-top">
          <select id="dfb-call" dir="ltr" aria-label="${esc(t('dfb.call'))}">${options(BOOK.calls.map(c => [c.id, c.text]), st.call)}</select>
          <select id="dfb-pos" aria-label="${esc(t('dfb.pos'))}">${options([['', t('dfb.none')]].concat(BOOK.positions.map(p => [p, label(p)])), st.pos)}</select>
        <div class="filters dfb-looks" role="toolbar" aria-label="${esc(t('dfb.look'))}"></div>
        </div>
        <p class="dfb-info"></p>
        <div class="play-body">
          <div class="field-wrap">
            <div class="field dfb-field"></div>
            <div class="field-tools"><button class="btn tool" type="button" data-d="view"></button></div>
          </div>
          <div class="side-panel">
            <div class="controls dfb-controls">
              <button class="btn" type="button" data-d="play">${esc(t('play.play'))}</button>
              <button class="btn primary" type="button" data-d="quiz">${esc(t('dfb.quiz'))}</button>
            </div>
            <div class="card dfb-card" aria-live="polite"></div>
          </div>
        </div>
      </div>`;
    field = new PB.Field(root.querySelector('.dfb-field'), {
      tapDefense: true,
      onTap(id) {
        const did = id && st.play.defense[id] ? id : null;
        st.tapped = did && did !== st.tapped ? did : null;
        focus(true);
      }
    });
    $('#dfb-call').addEventListener('change', e => { st.call = e.target.value; store.set('defCall', st.call); draw(); });
    $('#dfb-pos').addEventListener('change', e => { st.pos = e.target.value; st.tapped = null; store.set('defPos', st.pos); focus(true); });
    draw();
  }

  function draw() {
    st.play = BOOK.build(st.call, st.look, st.side);
    root.querySelector('.dfb-looks').innerHTML =
      `<button type="button" class="chip dfb-flip" data-d="flip" aria-label="${esc(t('dfb.flipAria'))}"><bdi>${esc(t('dfb.flip', { side: st.side }))}</bdi></button>` +
      BOOK.looks.map(l => `<button type="button" class="chip${l.id === st.look ? ' active' : ''}" data-look="${l.id}" aria-pressed="${l.id === st.look}">${l.id}</button>`).join('');
    const note = noteOf(st.play);
    root.querySelector('.dfb-info').innerHTML =
      `<span>${esc(t('dfb.strong', { side: t(st.play.strong > 0 ? 'dscreen.right' : 'dscreen.left') }))}</span>` +
      (note ? `<b>${PB.glossary.linkText(note)}</b>` : '');
    field.render(st.play, { defense: 'full', frame: frameOf(st.play), targets: false });
    focus(false);
  }

  function focus(animate) {
    const id = st.tapped || st.pos || null;
    const box = id && BOOK.isBox(id);
    field.setView(box && !st.wide ? 'box' : 'full', animate);
    field.setFocus(id);
    const bv = root.querySelector('[data-d="view"]');
    bv.hidden = !box;
    bv.textContent = t(st.wide ? 'play.box' : 'play.full');
    root.querySelector('.dfb-card').innerHTML = !id ? `<p class="hint">${esc(t('dfb.tapHint'))}</p>`
      : `<div class="card-title"><span class="badge">${esc(label(id))}</span>${esc(t('dfb.job'))}</div>` +
        parts(st.play.jobs[id]).map(([h, a], i, all) =>
          `<p class="main">${all.length > 1 ? `<span class="dfb-h">${esc(t(h))}:</span> ` : ''}${PB.glossary.linkText(t(a.key, a.params))}</p>`).join('');
  }

  function onClick(e) {
    if (st.quiz) return;
    const look = e.target.closest('[data-look]');
    if (look) { st.look = look.getAttribute('data-look'); store.set('defLook', st.look); draw(); return; }
    const b = e.target.closest('[data-d]');
    if (!b) return;
    const a = b.getAttribute('data-d');
    if (a === 'flip') { st.side = SIDES[(SIDES.indexOf(st.side) + 1) % SIDES.length]; draw(); }
    else if (a === 'view') { st.wide = !st.wide; focus(true); }
    else if (a === 'play') field.animate();
    else if (a === 'quiz') nav('#/defense/quiz');
  }

  function render() {
    if (field) field.stop();
    field = null;
    document.body.setAttribute('data-dq', '');
    if (st.quiz) PB.defenseQuiz.render(root); else renderBook();
  }
  function show(quiz) {
    st.quiz = !!quiz;
    st.tapped = null;
    if (quiz) PB.defenseQuiz.show(st.pos);
    render();
  }

  function init(api) {
    if (!BOOK) return;
    nav = api.nav;
    root = $('#defense-root');
    const saved = (key, list, d) => { const v = store.get(key, d); return list.indexOf(v) >= 0 ? v : d; };
    st.call = saved('defCall', BOOK.calls.map(c => c.id), BOOK.calls[0].id);
    st.look = saved('defLook', BOOK.looks.map(l => l.id), BOOK.looks[0].id);
    st.pos = saved('defPos', BOOK.positions, '');
    root.addEventListener('click', onClick);
  }

  PB.defense = {
    enabled: !!BOOK, init, show, render,
    leave() { if (field) field.stop(); document.body.setAttribute('data-dq', ''); },
    label, jobText, frameOf, noteOf, sides: SIDES, _state: st
  };
})(window.PB = window.PB || {});
