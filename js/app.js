/* Screens, navigation and state.
 * Routes: #/ (home), #/play/<id>, #/quiz, #/glossary, #/profile (js/profile-ui.js),
 *         #/defense, #/defense/<cover>/<play>, #/defense/quiz (js/defense.js, js/defense-quiz.js)
 * The quiz lives in js/quiz/, the glossary in js/glossary.js.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const $ = U.$, esc = U.esc;

  const TEAM = PB.team;
  const POSITIONS = TEAM.positions;             // "My position" list
  const PERSONNEL_ORDER = TEAM.personnelOrder;  // home filter chips
  const SCREENS = ['home', 'play', 'quiz', 'glossary', 'profile', 'defense'];
  const store = PB.store;                       // localStorage with the team's key prefix (js/team.js)

  const state = {
    screen: 'home',
    myPos: store.get('myPos', ''),
    filter: 'All',
    playId: null,
    tapped: null,     // player tapped on the field (overrides My position)
    navDepth: 0,      // in-app pages pushed on top of the history, so Back can use history.back()
    openFolds: store.get('openFolds', '').split(',').filter(Boolean), // folder list: open personnel groups
    fullField: false, // a lineman chose the full field instead of the box view
    showDef: store.get('showDef', '1') === '1',
    defense: null     // team with defenses to pick (config.defenses): the one shown in the play view
  };
  const DEFENSES = TEAM.defenses || null;
  // config.layout 'folders': the plays are grouped in rows that open (js/folders.js), and every play screen is
  // a title band, the field, "Play 1 of 11" and the job card.
  const FOLDERS = TEAM.layout === 'folders';
  const FUN = TEAM.quiz && TEAM.quiz.gamify;
  if (DEFENSES) {
    const d = store.get('defense', DEFENSES[0]);
    state.defense = DEFENSES.indexOf(d) >= 0 ? d : DEFENSES[0];
  }
  if (!POSITIONS.includes(state.myPos)) state.myPos = '';

  // Build every play once. A broken call shows an error instead of breaking the app.
  // Keeps the order of data/calls.js (extras come right after their color group).
  // With defenses to pick, every play is built against the chosen one (rebuilt when it changes).
  const plays = [];
  function buildAll() {
    plays.length = 0;
    PB.data.calls.forEach(entry => plays.push(build(entry)));
  }
  function build(entry) {
    try { return DEFENSES ? PB.engine.buildPlay(entry, { defense: state.defense }) : PB.engine.buildPlay(entry); } catch (err) {
      console.error('[app] call', entry.id, err);
      return { id: entry.id, extra: !!entry.extra, call: entry.call, personnel: entry.personnel, error: err.message };
    }
  }
  buildAll();
  const byId = id => plays.find(p => String(p.id) === String(id));

  let playField;

  // Push a new in-app page (Back returns to the current one).
  function nav(hash) { state.navDepth++; location.hash = hash; }

  function showScreen(name) {
    state.screen = name;
    SCREENS.forEach(s => { $('#screen-' + s).hidden = s !== name; });
    $('#btn-back').hidden = TABS || name === 'home';
    if (name === 'home' || name === 'play' || name === 'quiz') setTab('#/'); else if (name === 'defense') setTab('#/defense');
    document.body.setAttribute('data-screen', name);
    if (name !== 'play' && playField) playField.stop();
    if (name !== 'defense') PB.defense.leave();
    PB.glossary.close();
    window.scrollTo(0, 0);
    syncHeaderHeight();
  }

  // Offense | Defense tabs (teams with a defense book). The other screens keep the last tab.
  const TABS = FOLDERS && PB.defense.enabled;
  function setTab(hash) {
    document.querySelectorAll('[data-tab]').forEach(b => {
      const on = b.getAttribute('data-tab') === hash;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    });
  }

  // The quiz sizes itself to the screen below the header.
  function syncHeaderHeight() {
    document.documentElement.style.setProperty('--hdr', $('.topbar').offsetHeight + 'px');
  }

  // ---- Header ------------------------------------------------------------------
  function fillPosSelect() {
    const sel = $('#sel-pos');
    sel.innerHTML = `<option value="">${esc(t('pos.none'))}</option>` +
      POSITIONS.map(p => `<option value="${p}">${esc(U.posName(p))}</option>`).join('');
    sel.value = state.myPos;
  }

  function initHeader() {
    fillPosSelect();
    $('#sel-pos').addEventListener('change', e => {
      state.myPos = e.target.value;
      store.set('myPos', state.myPos);
      if (state.screen === 'play') { state.tapped = null; applyPlayFocus(); }
    });
    $('#btn-lang').addEventListener('click', () => PB.i18n.setLang(PB.i18n.lang === 'he' ? 'en' : 'he'));
    $('#btn-profile').addEventListener('click', () => { if (state.screen !== 'profile') nav('#/profile'); });
    $('#tabs').hidden = !TABS;
    if (TABS) $('.app-title').hidden = true;
    $('#tabs').addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (b && location.hash !== b.getAttribute('data-tab')) nav(b.getAttribute('data-tab'));
    });
    $('#btn-back').addEventListener('click', () => {
      if (state.navDepth > 0) { state.navDepth--; history.back(); } else location.replace('#/');
    });
    window.addEventListener('resize', syncHeaderHeight);
  }

  // ---- Home ----------------------------------------------------------------------
  const visiblePlays = () => (FOLDERS ? plays.filter(p => p.personnel === (byId(state.playId) || plays[0]).personnel) : state.filter === 'All' ? plays : plays.filter(p => p.personnel === state.filter));

  function renderFilters() {
    $('#filters').hidden = FOLDERS || !PERSONNEL_ORDER.length; // a team without personnel groups has no filter
    $('#filters').innerHTML = ['All'].concat(PERSONNEL_ORDER).map(k => {
      const p = PB.data.personnel && PB.data.personnel[k];
      const inner = p
        ? `<span class="dot" style="background:${p.color}"></span>${esc(t('pers.' + k))} <small>${p.code}</small>`
        : esc(t('filter.all'));
      return `<button type="button" class="chip${state.filter === k ? ' active' : ''}" data-f="${k}" aria-pressed="${state.filter === k}">${inner}</button>`;
    }).join('');
  }

  function renderFolders() {
    $('#call-list').innerHTML = PB.folders.markup(PERSONNEL_ORDER.map(k => {
      const list = plays.filter(p => p.personnel === k), p = PB.data.personnel[k];
      return { id: k, title: `<span class="fold-color" style="background:${p.color}"></span>${esc(t('pers.' + k))} <small>${p.code}</small>`,
        count: t('home.count', { n: list.length }),
        items: list.map(q => ({ id: q.id, num: q.extra ? '+' : q.id, text: q.call })) };
    }), state.openFolds);
  }

  // Folder layout: the field is always tall enough for the safeties, also on runs.
  function frameOf(play) {
    const v = PB.Field.cropView(play);
    return Object.assign(v, { minY: Math.min(v.minY, -8), maxY: Math.max(v.maxY, 13) });
  }

  function renderList() {
    if (FOLDERS) { renderFolders(); return; }
    const list = visiblePlays();
    $('#call-list').innerHTML = list.length ? list.map(p =>
      `<li><button type="button" class="call-card" data-id="${p.id}">` +
        `<span class="call-num">${p.extra ? '' : p.id}</span>` +
        `<span class="call-main"><bdi class="call-text">${esc(p.call)}</bdi>` +
        (p.personnel ? `<span class="call-pers"><span class="dot" style="background:${U.persColor(p.personnel)}"></span>${esc(t('pers.' + p.personnel))}</span>` : '') +
        '</span>' + (FUN ? starsMarkup(p.id) : '') +
      '</button></li>').join('')
      : `<li class="empty">${esc(t('home.empty'))}</li>`;
  }

  function initHome() {
    $('#filters').addEventListener('click', e => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      state.filter = b.getAttribute('data-f');
      renderFilters(); renderList();
    });
    $('#call-list').addEventListener('click', e => {
      if (FOLDERS && PB.folders.toggle(e, state.openFolds)) { store.set('openFolds', state.openFolds.join(',')); renderList(); return; }
      const b = e.target.closest('[data-id]');
      if (b) nav('#/play/' + b.getAttribute('data-id'));
    });
    $('#btn-quiz').addEventListener('click', () => nav('#/quiz'));
    $('#btn-glossary').addEventListener('click', () => nav('#/glossary'));
  }

  // Gamify: 1–3 stars per play (mastery) and the points / best streak on the home screen.
  const starsMarkup = id => {
    const n = PB.quiz.stars(id);
    return `<span class="stars" aria-label="${esc(t('fun.stars', { n }))}">${'★'.repeat(n)}<span class="off">${'★'.repeat(3 - n)}</span></span>`;
  };
  function renderFun() {
    const bar = $('#fun-bar');
    bar.hidden = !FUN;
    if (FUN) bar.textContent = t('fun.bar', { pts: PB.quiz.points(), best: PB.quiz.bestStreak() });
  }

  function showHome() {
    state.navDepth = 0;
    showScreen('home');
    renderFilters(); renderList(); renderFun();
    PB.profileUI.renderGreet();
  }

  // ---- Play view ----------------------------------------------------------------
  function renderPlayHead(play) {
    const pers = PB.data.personnel && PB.data.personnel[play.personnel];
    $('#play-head').innerHTML = U.headMarkup(play, { plain: !!play.error }) +
      (pers ? `<span class="term pers-tag" role="button" tabindex="0" data-term="personnel">${esc(t('pers.' + play.personnel))} ${pers.code}</span>` : '');
  }

  function renderCard(play) {
    const card = $('#asg-card');
    if (play.error) { card.innerHTML = `<p class="error">${esc(t('play.error', { msg: play.error }))}</p>`; return; }
    const id = state.tapped || state.myPos;
    if (!id) { card.innerHTML = `<p class="hint">${esc(t('play.tapHint'))}</p>`; return; }
    if (!play.players[id] && !(play.defense && play.defense[id] && play.assign[id])) { card.innerHTML = `<p class="off-field">${esc(t('play.notOnField'))}</p>`; return; }
    const pre = play.pre[id], a = play.assign[id];
    const name = U.posName(id);
    // Block jobs of backs / receivers don't name the defender in the text: add it under.
    const target = a && a.target && !/^ol\./.test(a.key)
      ? `<p class="target">${esc(t(a.then ? 'card.targetThen' : 'card.target', { def: a.target, lb: a.then }))}</p>` : '';
    card.innerHTML =
      `<div class="card-title"><span class="badge">${esc(name)}</span>${esc(t(FOLDERS ? 'dfb.job' : 'card.assignment'))}</div>` +
      (pre ? `<p class="pre">${PB.glossary.linkText(t(pre.key, pre.params))}</p>` : '') +
      `<p class="main">${PB.glossary.linkText(U.asgText(a))}</p>` + target;
  }

  // Linemen see the box view (zoomed on the line); the button switches to the full field and back.
  function applyPlayFocus(animate) {
    const play = byId(state.playId);
    if (!play) return;
    const id = state.tapped || state.myPos || null;
    const line = PB.Field.isLine(id) && !!play.players[id];
    if (!play.error) {
      playField.setView(line && !state.fullField ? 'box' : 'full', animate !== false);
      playField.setFocus(id);
    }
    const bv = $('#btn-view');
    bv.hidden = !line || !!play.error;
    bv.textContent = t(state.fullField ? 'play.box' : 'play.full');
    $('#btn-def').textContent = t(FOLDERS ? (state.showDef ? 'play.defHide' : 'play.defShow') : state.showDef ? 'play.defOn' : 'play.defOff');
    if (FOLDERS) { const l = visiblePlays(); $('#play-count').textContent = t('play.count', { n: l.indexOf(play) + 1, total: l.length }); }
    renderCard(play);
  }

  function renderPlayField(play) {
    playField.render(play, { showPaths: true, defense: state.showDef ? 'auto' : 'off', frame: FOLDERS ? frameOf(play) : null });
    applyPlayFocus(false);
  }

  function showPlay(id) {
    const play = byId(id) || plays[0];
    if (!play) { location.replace('#/'); return; }
    showScreen('play');
    state.playId = play.id;
    state.tapped = null;
    renderPlayHead(play);
    setAnimLabel('play.play');
    $('#btn-anim').disabled = !!play.error;
    if (play.error) { $('#play-field').innerHTML = ''; $('#btn-view').hidden = true; renderCard(play); return; }
    renderPlayField(play);
    setTimeout(() => { if (state.screen === 'play' && state.playId === play.id) runPlayAnim(); }, 450);
  }

  function setAnimLabel(key) {
    const btn = $('#btn-anim');
    btn.setAttribute('data-i18n', key);
    btn.textContent = t(key);
  }

  function runPlayAnim() {
    setAnimLabel('play.replay');
    playField.animate();
  }

  function stepPlay(d) {
    let list = visiblePlays();
    if (!list.some(p => p.id === state.playId)) list = plays;
    const i = list.findIndex(p => p.id === state.playId);
    const next = list[(i + d + list.length) % list.length];
    location.replace('#/play/' + next.id); // prev/next don't pile up history
  }

  // Defense picker (teams with config.defenses): the play is drawn against the chosen defense.
  function renderDefPick() {
    const box = $('#def-pick');
    box.hidden = !DEFENSES;
    if (!DEFENSES) return;
    box.innerHTML = DEFENSES.map(d => `<button type="button" class="chip${d === state.defense ? ' active' : ''}" data-def="${d}" ` +
      `aria-pressed="${d === state.defense}">${esc(t('dname.' + d))}</button>`).join('');
  }

  function initPlay() {
    if (FOLDERS) PB.folders.arrangePlay();
    renderDefPick();
    $('#def-pick').addEventListener('click', e => {
      const b = e.target.closest('[data-def]');
      if (!b) return;
      state.defense = b.getAttribute('data-def');
      store.set('defense', state.defense);
      buildAll();
      renderDefPick();
      const play = byId(state.playId);
      if (play && !play.error) renderPlayField(play);
    });
    playField = new PB.Field($('#play-field'), {
      onTap(pid) {
        state.tapped = pid && pid !== state.tapped ? pid : null;
        applyPlayFocus();
      }
    });
    $('#btn-anim').addEventListener('click', runPlayAnim);
    $('#btn-view').addEventListener('click', () => { state.fullField = !state.fullField; applyPlayFocus(); });
    $('#btn-def').addEventListener('click', () => {
      state.showDef = !state.showDef;
      store.set('showDef', state.showDef ? '1' : '0');
      const play = byId(state.playId);
      if (play && !play.error) renderPlayField(play);
    });
    $('#btn-prev').addEventListener('click', () => stepPlay(-1));
    $('#btn-next').addEventListener('click', () => stepPlay(1));
  }

  // ---- Glossary ----------------------------------------------------------------------
  function showGlossary() {
    showScreen('glossary');
    PB.glossary.renderList();
  }

  // ---- Language change: re-render texts without restarting animations ---------------
  function onLangChange() {
    fillPosSelect();
    renderDefPick();
    syncHeaderHeight();
    if (state.screen === 'home') { renderFilters(); renderList(); renderFun(); }
    if (state.screen === 'play') { const p = byId(state.playId); if (p) { renderPlayHead(p); if (!p.error) renderPlayField(p); else renderCard(p); } }
    if (state.screen === 'quiz') PB.quiz.render();
    if (state.screen === 'defense') PB.defense.render();
    if (state.screen === 'glossary') PB.glossary.renderList();
    if (state.screen === 'profile') PB.profileUI.render();
  }

  // ---- Router ------------------------------------------------------------------
  function route() {
    const h = location.hash || '#/';
    const m = h.match(/^#\/play\/(.+)$/);
    if (m) showPlay(decodeURIComponent(m[1]));
    else if (h === '#/quiz') { showScreen('quiz'); PB.quiz.show(state.myPos); }
    else if (PB.defense.enabled && /^#\/defense(\/|$)/.test(h)) { showScreen('defense'); PB.defense.show(h.split('/').slice(2).map(decodeURIComponent)); }
    else if (h === '#/glossary') showGlossary();
    else if (h === '#/profile') { showScreen('profile'); PB.profileUI.show(); }
    else showHome();
  }

  // ---- Boot --------------------------------------------------------------------
  $('#btn-lang').hidden = PB.i18n.languages.length < 2; // a one-language team has no switch
  // Legend: only the line kinds this team uses (config.legend), else all of them.
  if (TEAM.legend) document.querySelectorAll('[data-legend]').forEach(n => { n.hidden = TEAM.legend.indexOf(n.getAttribute('data-legend')) < 0; });
  document.documentElement.setAttribute('data-layout', TEAM.layout || '');
  PB.i18n.apply();
  initHeader();
  initHome();
  initPlay();
  PB.glossary.init();
  PB.quiz.init({ plays, nav });
  PB.defense.init({ nav });
  PB.i18n.onChange(onLangChange);
  PB.profileUI.init(); // header button, greeting; no profile → entry screen
  window.addEventListener('hashchange', route);
  route();

  PB.app = { state, plays }; // handy for debugging in the console
})(window.PB = window.PB || {});
