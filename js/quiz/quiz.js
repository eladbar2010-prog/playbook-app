/* Quiz controller: setup screen, 10-question session, summary.
 * Question types live in js/quiz/q-*.js and register themselves with PB.quiz.register().
 * A type implements:
 *   create(play, pos)        -> question state object, or null if it can't make one
 *   render(q, body, api)     -> draw the question into `body` (must work again for re-render)
 *   watch(q)                 -> optional: replay the animation after answering
 * and calls api.finish(result, detail) once, with result 'correct' | 'wrong'
 * and an optional detail { key, params } shown under the result.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;

  const POSITIONS = ['X', 'Z', 'H', 'Y', 'T', 'F', 'LT', 'LG', 'C', 'RG', 'RT']; // never the QB
  const TYPES = ['job', 'picture', 'spot', 'draw', 'who'];
  const LENGTH = 10;
  // Mix: how often each type comes up. Linemen mostly get "Who do you block?".
  const MIX = { skill: { job: 3, picture: 3, spot: 2, draw: 3, who: 1 }, line: { job: 2, picture: 1, spot: 0, draw: 2, who: 6 } };
  const isLine = pos => PB.Field.isLine(pos);

  const types = {};
  let ctx = null;   // { plays, nav } from app.js
  let root = null;

  const st = {
    phase: 'setup',  // 'setup' | 'question' | 'summary'
    pos: '', type: 'mix', pers: 'All',
    n: 0, score: 0, missed: [], q: null, lastPlayId: null
  };

  const goodPlays = () => ctx.plays.filter(p => !p.error);
  // A type may only fit some plays (available(play, pos)), e.g. "Who do you block?" needs a block.
  const fits = (type, p) => !types[type].available || types[type].available(p, st.pos);
  const candidates = () => goodPlays().filter(p =>
    (st.pers === 'All' || p.personnel === st.pers) && st.pos && p.players[st.pos] &&
    (st.type === 'mix' || fits(st.type, p)));

  function pickType(play) {
    if (st.type !== 'mix') return st.type;
    const w = MIX[isLine(st.pos) ? 'line' : 'skill'];
    const bag = [];
    TYPES.forEach(k => { if (fits(k, play)) for (let i = 0; i < w[k]; i++) bag.push(k); });
    return bag.length ? U.pick(bag) : 'job';
  }

  // ---- Setup ------------------------------------------------------------------
  function chips(name, values, current, labelFn, dotFn) {
    return `<div class="chip-row" data-group="${name}">` + values.map(v =>
      `<button type="button" class="chip${v === current ? ' active' : ''}" data-v="${v}" aria-pressed="${v === current}">` +
      (dotFn ? dotFn(v) : '') + labelFn(v) + '</button>').join('') + '</div>';
  }

  function renderSetup() {
    const pers = PB.data.personnel;
    const n = candidates().length;
    root.innerHTML =
      `<div class="qz-setup">
        <h2 class="section-title">${U.esc(t('quiz.title'))}</h2>
        <h3 class="setup-h">${U.esc(t('quiz.setup.pos'))}</h3>
        ${chips('pos', POSITIONS, st.pos, v => v)}
        <h3 class="setup-h">${U.esc(t('quiz.setup.type'))}</h3>
        ${chips('type', TYPES.concat('mix'), st.type, v => U.esc(t('quiz.type.' + v)))}
        <h3 class="setup-h">${U.esc(t('quiz.setup.pers'))}</h3>
        ${chips('pers', ['All'].concat(Object.keys(pers)), st.pers,
          v => (v === 'All' ? U.esc(t('filter.all')) : `${U.esc(t('pers.' + v))} <small>${pers[v].code}</small>`),
          v => (pers[v] ? `<span class="dot" style="background:${pers[v].color}"></span>` : ''))}
        <p class="setup-info">${U.esc(!st.pos ? t('quiz.needPos') : n ? t('quiz.available', { n }) : t('quiz.none'))}</p>
        <button type="button" class="btn primary wide" data-act="start"${st.pos && n ? '' : ' disabled'}>${U.esc(t('quiz.start'))}</button>
      </div>`;
  }

  // ---- Session -------------------------------------------------------------------
  function start() {
    Object.assign(st, { phase: 'question', n: 0, score: 0, missed: [], q: null, lastPlayId: null });
    next();
  }

  function next() {
    if (st.n >= LENGTH) { st.phase = 'summary'; st.q = null; render(); return; }
    let list = candidates();
    if (!list.length) { st.phase = 'setup'; render(); return; }
    if (list.length > 1) list = list.filter(p => p.id !== st.lastPlayId);
    const play = U.pick(list);
    let type = pickType(play);
    let q = types[type].create(play, st.pos);
    if (!q) { type = 'job'; q = types.job.create(play, st.pos); } // e.g. not enough distinct pictures
    Object.assign(q, { type, playId: play.id, pos: st.pos, result: null, detail: null });
    st.q = q;
    st.lastPlayId = play.id;
    st.n++;
    render();
  }

  // Called by a question type when the player answered.
  function finish(result, detail) {
    const q = st.q;
    if (!q || q.result) return;
    q.result = result;
    q.detail = detail || null;
    if (result === 'correct') st.score++;
    else if (!st.missed.some(m => m.playId === q.playId)) st.missed.push({ playId: q.playId });
    renderBar();
    renderFoot();
  }

  // ---- Question screen ----------------------------------------------------------------
  function renderQuestion() {
    const q = st.q, play = ctx.plays.find(p => p.id === q.playId);
    root.innerHTML =
      `<div class="qz qz-${q.type}">
        <div class="qz-bar">
          <div class="qz-head">${U.headMarkup(play)}</div>
          <span class="qz-progress"></span>
          <button type="button" class="btn ghost qz-quit" data-act="quit" aria-label="${U.esc(t('quiz.quit'))}">✕</button>
        </div>
        <div class="qz-body"></div>
        <div class="qz-foot"></div>
      </div>`;
    renderBar();
    types[q.type].render(q, root.querySelector('.qz-body'), { finish, play });
    renderFoot();
  }

  function renderBar() {
    const el = root.querySelector('.qz-progress');
    if (el) el.textContent = t('quiz.progress', { n: st.n, total: LENGTH, c: st.score });
  }

  function renderFoot() {
    const q = st.q, foot = root.querySelector('.qz-foot');
    if (!foot) return;
    if (!q.result) { foot.innerHTML = ''; return; }
    const cls = q.result === 'correct' ? 'good' : 'bad';
    const last = st.n >= LENGTH;
    foot.innerHTML =
      `<div class="feedback ${cls}"><b>${U.esc(t('quiz.' + q.result))}</b>` +
        (q.detail ? ` <span>${U.esc(t(q.detail.key, q.detail.params))}</span>` : '') + '</div>' +
      (types[q.type].watch ? `<button type="button" class="btn" data-act="watch">${U.esc(t('quiz.watch'))}</button>` : '') +
      `<button type="button" class="btn primary" data-act="next">${U.esc(t(last ? 'quiz.finish' : 'quiz.next'))}</button>`;
  }

  // ---- Summary ----------------------------------------------------------------------------
  function renderSummary() {
    const missed = st.missed.map(m => ctx.plays.find(p => p.id === m.playId)).filter(Boolean);
    root.innerHTML =
      `<div class="qz-summary">
        <h2 class="section-title">${U.esc(t('quiz.summary.title'))}</h2>
        <p class="big-score">${U.esc(t('quiz.summary.score', { c: st.score, n: LENGTH }))}</p>
        <p class="hint">${U.esc(missed.length ? t('quiz.summary.missed') : t('quiz.summary.perfect'))}</p>
        <ul class="call-list">${missed.map(p =>
          `<li><button type="button" class="call-card" data-open="${p.id}">${U.headMarkup(p, { plain: true })}</button></li>`).join('')}</ul>
        <div class="summary-actions">
          <button type="button" class="btn primary" data-act="start">${U.esc(t('quiz.again'))}</button>
          <button type="button" class="btn" data-act="setup">${U.esc(t('quiz.newSetup'))}</button>
        </div>
      </div>`;
  }

  // ---- Wiring -------------------------------------------------------------------------------
  function render() {
    document.body.setAttribute('data-qz', st.phase); // CSS hides the app header during a landscape question
    if (st.phase === 'question' && st.q) renderQuestion();
    else if (st.phase === 'summary') renderSummary();
    else { st.phase = 'setup'; renderSetup(); }
  }

  function init(api) {
    ctx = api;
    root = U.$('#quiz-root');
    root.addEventListener('click', e => {
      const chip = e.target.closest('.chip-row .chip');
      if (chip) {
        const group = chip.parentElement.getAttribute('data-group');
        st[group] = chip.getAttribute('data-v');
        renderSetup();
        return;
      }
      const open = e.target.closest('[data-open]');
      if (open) { ctx.nav('#/play/' + open.getAttribute('data-open')); return; }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.getAttribute('data-act');
      if (a === 'start') start();
      else if (a === 'next') next();
      else if (a === 'watch') types[st.q.type].watch(st.q);
      else if (a === 'quit' || a === 'setup') { st.phase = 'setup'; st.q = null; render(); }
    });
  }

  // Entering the quiz screen: pre-fill the position from "My position" (once).
  function show(myPos) {
    if (st.phase === 'setup' && !st.pos && POSITIONS.includes(myPos)) st.pos = myPos;
    render();
  }

  PB.quiz = {
    POSITIONS, init, show, render,
    viewFor: pos => (isLine(pos) ? 'box' : 'full'), // linemen see the box view
    isLine,
    plays: () => goodPlays(),
    register(id, impl) { types[id] = impl; },
    _state: st, _types: types // for debugging / tests
  };
})(window.PB = window.PB || {});
