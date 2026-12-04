/* Screens, navigation and state.
 * Routes: #/ (home), #/play/<id>, #/quiz, #/glossary
 * The quiz lives in js/quiz/, the glossary in js/glossary.js.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const $ = U.$, esc = U.esc;

  const POSITIONS = ['QB', 'T', 'F', 'X', 'Y', 'Z', 'H', 'LT', 'LG', 'C', 'RG', 'RT'];
  const PERSONNEL_ORDER = ['White', 'Gold', 'Green', 'Black'];
  const SCREENS = ['home', 'play', 'quiz', 'glossary'];

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  const state = {
    screen: 'home',
    myPos: store.get('pb.myPos', ''),
    filter: 'All',
    playId: null,
    tapped: null,     // player tapped on the field (overrides My position)
    navDepth: 0,      // in-app pages pushed on top of the history, so Back can use history.back()
    fullField: false, // a lineman chose the full field instead of the box view
    showDef: store.get('pb.showDef', '1') === '1'
  };
  if (!POSITIONS.includes(state.myPos)) state.myPos = '';

  // Build every play once. A broken call shows an error instead of breaking the app.
  // Keeps the order of data/calls.js (extras come right after their color group).
  const plays = PB.data.calls.map(entry => {
    try { return PB.engine.buildPlay(entry); } catch (err) {
      console.error('[app] call', entry.id, err);
      return { id: entry.id, extra: !!entry.extra, call: entry.call, personnel: entry.personnel, error: err.message };
    }
  });
  const byId = id => plays.find(p => String(p.id) === String(id));

  let playField;

  // Push a new in-app page (Back returns to the current one).
  function nav(hash) { state.navDepth++; location.hash = hash; }

  function showScreen(name) {
    state.screen = name;
    SCREENS.forEach(s => { $('#screen-' + s).hidden = s !== name; });
    $('#btn-back').hidden = name === 'home';
    document.body.setAttribute('data-screen', name);
    if (name !== 'play' && playField) playField.stop();
    PB.glossary.close();
    window.scrollTo(0, 0);
    syncHeaderHeight();
  }

  // The quiz sizes itself to the screen below the header.
  function syncHeaderHeight() {
    document.documentElement.style.setProperty('--hdr', $('.topbar').offsetHeight + 'px');
  }

  // ---- Header ------------------------------------------------------------------
  function fillPosSelect() {
    const sel = $('#sel-pos');
    sel.innerHTML = `<option value="">${esc(t('pos.none'))}</option>` +
      POSITIONS.map(p => `<option value="${p}">${p}</option>`).join('');
    sel.value = state.myPos;
  }

  function initHeader() {
    fillPosSelect();
    $('#sel-pos').addEventListener('change', e => {
      state.myPos = e.target.value;
      store.set('pb.myPos', state.myPos);
      if (state.screen === 'play') { state.tapped = null; applyPlayFocus(); }
    });
    $('#btn-lang').addEventListener('click', () => PB.i18n.setLang(PB.i18n.lang === 'he' ? 'en' : 'he'));
    $('#btn-back').addEventListener('click', () => {
      if (state.navDepth > 0) { state.navDepth--; history.back(); } else location.replace('#/');
    });
    window.addEventListener('resize', syncHeaderHeight);
  }

  // ---- Home ----------------------------------------------------------------------
  const visiblePlays = () => (state.filter === 'All' ? plays : plays.filter(p => p.personnel === state.filter));

  function renderFilters() {
    $('#filters').innerHTML = ['All'].concat(PERSONNEL_ORDER).map(k => {
      const p = PB.data.personnel[k];
      const inner = p
        ? `<span class="dot" style="background:${p.color}"></span>${esc(t('pers.' + k))} <small>${p.code}</small>`
        : esc(t('filter.all'));
      return `<button type="button" class="chip${state.filter === k ? ' active' : ''}" data-f="${k}" aria-pressed="${state.filter === k}">${inner}</button>`;
    }).join('');
  }

  function renderList() {
    const list = visiblePlays();
    $('#call-list').innerHTML = list.length ? list.map(p =>
      `<li><button type="button" class="call-card" data-id="${p.id}">` +
        `<span class="call-num">${p.extra ? '' : p.id}</span>` +
        `<span class="call-main"><bdi class="call-text">${esc(p.call)}</bdi>` +
        `<span class="call-pers"><span class="dot" style="background:${U.persColor(p.personnel)}"></span>${esc(t('pers.' + p.personnel))}</span></span>` +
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
      const b = e.target.closest('[data-id]');
      if (b) nav('#/play/' + b.getAttribute('data-id'));
    });
    $('#btn-quiz').addEventListener('click', () => nav('#/quiz'));
    $('#btn-glossary').addEventListener('click', () => nav('#/glossary'));
  }

  function showHome() {
    state.navDepth = 0;
    showScreen('home');
    renderFilters(); renderList();
  }

  // ---- Play view ----------------------------------------------------------------
  function renderPlayHead(play) {
    const pers = PB.data.personnel[play.personnel];
    $('#play-head').innerHTML = U.headMarkup(play, { plain: !!play.error }) +
      (pers ? `<span class="term pers-tag" role="button" tabindex="0" data-term="personnel">${esc(t('pers.' + play.personnel))} ${pers.code}</span>` : '');
  }

  function renderCard(play) {
    const card = $('#asg-card');
    if (play.error) { card.innerHTML = `<p class="error">${esc(t('play.error', { msg: play.error }))}</p>`; return; }
    const id = state.tapped || state.myPos;
    if (!id) { card.innerHTML = `<p class="hint">${esc(t('play.tapHint'))}</p>`; return; }
    if (!play.players[id]) { card.innerHTML = `<p class="off-field">${esc(t('play.notOnField'))}</p>`; return; }
    const pre = play.pre[id], a = play.assign[id];
    // Block jobs of backs / receivers don't name the defender in the text: add it under.
    const target = a && a.target && !/^ol\./.test(a.key)
      ? `<p class="target">${esc(t(a.then ? 'card.targetThen' : 'card.target', { def: a.target, lb: a.then }))}</p>` : '';
    card.innerHTML =
      `<div class="card-title"><span class="badge">${id}</span>${esc(t('card.assignment'))}</div>` +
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
    $('#btn-def').textContent = t(state.showDef ? 'play.defOn' : 'play.defOff');
    renderCard(play);
  }

  function renderPlayField(play) {
    playField.render(play, { showPaths: true, defense: state.showDef ? 'auto' : 'off' });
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

  function initPlay() {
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
      store.set('pb.showDef', state.showDef ? '1' : '0');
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
    syncHeaderHeight();
    if (state.screen === 'home') { renderFilters(); renderList(); }
    if (state.screen === 'play') { const p = byId(state.playId); if (p) { renderPlayHead(p); if (!p.error) renderPlayField(p); else renderCard(p); } }
    if (state.screen === 'quiz') PB.quiz.render();
    if (state.screen === 'glossary') PB.glossary.renderList();
  }

  // ---- Router ------------------------------------------------------------------
  function route() {
    const h = location.hash || '#/';
    const m = h.match(/^#\/play\/(.+)$/);
    if (m) showPlay(decodeURIComponent(m[1]));
    else if (h === '#/quiz') { showScreen('quiz'); PB.quiz.show(state.myPos); }
    else if (h === '#/glossary') showGlossary();
    else showHome();
  }

  // ---- Boot --------------------------------------------------------------------
  PB.i18n.apply();
  initHeader();
  initHome();
  initPlay();
  PB.glossary.init();
  PB.quiz.init({ plays, nav });
  PB.i18n.onChange(onLangChange);
  window.addEventListener('hashchange', route);
  route();

  PB.app = { state, plays }; // handy for debugging in the console
})(window.PB = window.PB || {});
