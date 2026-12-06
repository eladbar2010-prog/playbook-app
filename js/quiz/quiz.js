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

  // From the team config (quiz): positions asked (never the QB), the question types this team uses,
  // session length, and the mix (how often each type comes up for skill players / linemen).
  const QZ = PB.team.quiz;
  const POSITIONS = QZ.positions;
  const TYPES = QZ.types;
  const LENGTH = QZ.length;
  const MIX = QZ.mix;
  const FALLBACK = QZ.fallback || 'job';      // type used when the picked one can't make a question
  const isLine = pos => PB.Field.isLine(pos);
  // Defensive positions (config quiz.defense): they only get question types marked defense: true.
  const isDef = pos => (QZ.defense || []).indexOf(pos) >= 0;
  const DEFENSES = PB.team.defenses || null;   // defenses the quiz can use (pick one, or mix)
  const FUN = QZ.gamify || null;               // points, streak, stars, confetti, friendly retry

  const types = {};
  let ctx = null;   // { plays, nav } from app.js
  let root = null;

  const st = {
    phase: 'setup',  // 'setup' | 'question' | 'summary'
    pos: '', type: 'mix', pers: 'All', def: 'mix', play: 'All',
    n: 0, score: 0, missed: [], q: null, lastPlayId: null, streak: 0
  };

  // ---- Gamification (config quiz.gamify): saved with the team's key prefix ---------------------
  const fun = {
    points: () => +PB.store.get('points', '0') || 0,
    best: () => +PB.store.get('bestStreak', '0') || 0,
    starsMap() { try { return JSON.parse(PB.store.get('stars', '{}')) || {}; } catch (e) { return {}; } },
    // 1–3 stars per play: correct answers on that play reach the config thresholds.
    stars(playId) { const n = fun.starsMap()[playId] || 0; return FUN ? FUN.stars.filter(k => n >= k).length : 0; },
    win(playId, pts) {
      PB.store.set('points', String(fun.points() + pts));
      const m = fun.starsMap(); m[playId] = (m[playId] || 0) + 1; PB.store.set('stars', JSON.stringify(m));
      if (st.streak > fun.best()) PB.store.set('bestStreak', String(st.streak));
    }
  };
  // Short celebration: confetti pieces fall over the screen, then remove themselves.
  function confetti() {
    const box = document.createElement('div');
    box.className = 'confetti';
    box.setAttribute('aria-hidden', 'true');
    let s = '';
    for (let i = 0; i < 36; i++) {
      s += `<i style="left:${Math.round(Math.random() * 100)}%;animation-delay:${Math.round(Math.random() * 300)}ms;` +
        `background:var(--confetti-${i % 4});transform:rotate(${Math.round(Math.random() * 360)}deg)"></i>`;
    }
    box.innerHTML = s;
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 1700);
  }

  const goodPlays = () => ctx.plays.filter(p => !p.error);
  // A type may only fit some plays (available(play, pos)), e.g. "Who do you block?" needs a block.
  const fits = (type, p) => (!types[type].defense) === !isDef(st.pos) &&
    (!types[type].available || types[type].available(p, st.pos));
  const onField = p => (isDef(st.pos) ? !!(p.defense && p.defense[st.pos]) : !!p.players[st.pos]);
  const candidates = () => goodPlays().filter(p =>
    (st.pers === 'All' || p.personnel === st.pers) && (st.play === 'All' || String(p.id) === st.play) &&
    st.pos && onField(p) && (st.type === 'mix' || fits(st.type, p)));
  // The question types offered for the chosen position (defense: only defense types).
  const typesFor = pos => (QZ.defense ? TYPES.filter(k => types[k] && (!types[k].defense) === !isDef(pos)) : TYPES);

  function pickType(play) {
    if (st.type !== 'mix') return st.type;
    const w = MIX[isLine(st.pos) ? 'line' : isDef(st.pos) ? 'defense' : 'skill'];
    const bag = [];
    TYPES.forEach(k => { if (fits(k, play)) for (let i = 0; i < w[k]; i++) bag.push(k); });
    return bag.length ? U.pick(bag) : FALLBACK;
  }

  // ---- Setup ------------------------------------------------------------------
  function chips(name, values, current, labelFn, dotFn) {
    return `<div class="chip-row" data-group="${name}">` + values.map(v =>
      `<button type="button" class="chip${v === current ? ' active' : ''}" data-v="${v}" aria-pressed="${v === current}">` +
      (dotFn ? dotFn(v) : '') + labelFn(v) + '</button>').join('') + '</div>';
  }

  function renderSetup() {
    const pers = PB.data.personnel;
    const tlist = typesFor(st.pos);
    if (st.type !== 'mix' && tlist.indexOf(st.type) < 0) st.type = 'mix';
    const n = candidates().length;
    // Optional rows: the defense (defensive positions) and one play (config quiz.pickPlay).
    const defRow = DEFENSES && isDef(st.pos)
      ? `<h3 class="setup-h">${U.esc(t('quiz.setup.def'))}</h3>` +
        chips('def', ['mix'].concat(DEFENSES), st.def, v => U.esc(v === 'mix' ? t('quiz.type.mix') : t('dname.' + v))) : '';
    const playRow = QZ.pickPlay
      ? `<h3 class="setup-h">${U.esc(t('quiz.setup.play'))}</h3>` +
        chips('play', ['All'].concat(goodPlays().map(p => String(p.id))), st.play,
          v => U.esc(v === 'All' ? t('filter.all') : goodPlays().find(p => String(p.id) === v).call)) : '';
    const persRow = pers
      ? `<h3 class="setup-h">${U.esc(t('quiz.setup.pers'))}</h3>` +
        chips('pers', ['All'].concat(Object.keys(pers)), st.pers,
          v => (v === 'All' ? U.esc(t('filter.all')) : `${U.esc(t('pers.' + v))} <small>${pers[v].code}</small>`),
          v => (pers[v] ? `<span class="dot" style="background:${pers[v].color}"></span>` : '')) : '';
    root.innerHTML =
      `<div class="qz-setup">
        <h2 class="section-title">${U.esc(t('quiz.title'))}</h2>
        <h3 class="setup-h">${U.esc(t('quiz.setup.pos'))}</h3>
        ${chips('pos', POSITIONS, st.pos, v => U.esc(U.posName(v)))}
        <h3 class="setup-h">${U.esc(t('quiz.setup.type'))}</h3>
        ${chips('type', tlist.concat('mix'), st.type, v => U.esc(t('quiz.type.' + v)))}
        ${defRow}${persRow}${playRow}
        <p class="setup-info">${U.esc(!st.pos ? t('quiz.needPos') : n ? t('quiz.available', { n }) : t('quiz.none'))}</p>
        <button type="button" class="btn primary wide" data-act="start"${st.pos && n ? '' : ' disabled'}>${U.esc(t('quiz.start'))}</button>
      </div>`;
  }

  // ---- Session -------------------------------------------------------------------
  function start() {
    Object.assign(st, { phase: 'question', n: 0, score: 0, missed: [], q: null, lastPlayId: null, streak: 0 });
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
    if (!q) { type = FALLBACK; q = types[type].create(play, st.pos); } // e.g. not enough distinct pictures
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
    if (FUN) {
      // A second try (friendly retry) earns fewer points and never changes the score.
      if (result === 'correct') { st.streak++; fun.win(q.playId, q.retry ? FUN.retryPoints : FUN.points); confetti(); }
      else st.streak = 0;
      q.earned = result === 'correct' ? (q.retry ? FUN.retryPoints : FUN.points) : 0;
    }
    if (!q.retry) {
      if (result === 'correct') st.score++;
      else if (!st.missed.some(m => m.playId === q.playId)) st.missed.push({ playId: q.playId });
    }
    renderBar();
    renderFoot();
  }

  // Friendly retry (gamify): the same play and question type, once.
  function retry() {
    const q = st.q, play = ctx.plays.find(p => p.id === q.playId);
    const q2 = types[q.type].create(play, q.pos);
    if (!q2) return;
    Object.assign(q2, { type: q.type, playId: q.playId, pos: q.pos, result: null, detail: null, retry: true });
    st.q = q2;
    render();
  }

  // ---- Question screen ----------------------------------------------------------------
  function renderQuestion() {
    // q.play: a type may build its own version of the play (e.g. with the chosen defense).
    const q = st.q, play = q.play || ctx.plays.find(p => p.id === q.playId);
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
    if (el) el.textContent = FUN ? t('quiz.progressFun', { n: st.n, total: LENGTH, pts: fun.points(), streak: st.streak })
      : t('quiz.progress', { n: st.n, total: LENGTH, c: st.score });
  }

  function renderFoot() {
    const q = st.q, foot = root.querySelector('.qz-foot');
    if (!foot) return;
    if (!q.result) { foot.innerHTML = ''; return; }
    const cls = q.result === 'correct' ? 'good' : 'bad';
    const last = st.n >= LENGTH;
    const canRetry = FUN && q.result === 'wrong' && !q.retry;
    const earned = FUN && q.earned ? ` <span class="earned">${U.esc(t('quiz.earned', { pts: q.earned }))}</span>` : '';
    foot.innerHTML =
      `<div class="feedback ${cls}"><b>${U.esc(t('quiz.' + q.result))}</b>` + earned +
        (q.detail ? ` <span>${U.esc(t(q.detail.key, q.detail.params))}</span>` : '') + '</div>' +
      (canRetry ? `<button type="button" class="btn" data-act="retry">${U.esc(t('quiz.tryAgain'))}</button>` : '') +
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
      else if (a === 'retry') retry();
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
    isDef,
    setup: () => st,               // the chosen setup (e.g. st.def for the cover question)
    stars: id => fun.stars(id),    // 0–3 (gamify)
    points: () => fun.points(), bestStreak: () => fun.best(),
    register(id, impl) { types[id] = impl; },
    _state: st, _types: types // for debugging / tests
  };
})(window.PB = window.PB || {});
