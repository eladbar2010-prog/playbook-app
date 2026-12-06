/* Profile screens: entry (name → team code), the profile page (#/profile), the header button and the
 * home greeting. Reads and writes the profile ONLY through PB.profile (js/profile.js).
 * The team loads at startup (js/team.js), so joining or switching to another team reopens the app.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const $ = U.$, esc = U.esc;
  const P = PB.profile;
  const T = PB.teams;
  const TEAM = PB.team;

  const initial = name => (Array.from(String(name || '?').trim())[0] || '?').toLocaleUpperCase();
  // Reload the app at home, without ?team= (the profile decides the team). The address must change
  // more than its #hash, or the page would not reload.
  const reopen = () => location.replace(location.pathname);
  const otherLang = () => PB.i18n.languages.find(l => l !== PB.i18n.lang);
  const langButton = act => (PB.i18n.languages.length > 1
    ? `<button type="button" class="btn ghost lang-btn" data-e="${act}" aria-label="${esc(t('lang.aria'))}">${esc(t('lang.toggle'))}</button>` : '');

  // ---- Entry: first launch or after logout ---------------------------------------
  const entry = { open: false, step: 'name', name: '', code: '', err: '', langChanged: false };

  function showEntry() {
    const box = $('#entry');
    entry.open = true;
    document.body.classList.add('entry-open');
    box.hidden = false;
    // Neutral club look until the team is known; a ?team=<id> link preselects that team (and its look).
    if (!P.preselect) Object.keys(T.club.vars).forEach(k => box.style.setProperty(k, T.club.vars[k]));
    renderEntry();
  }

  function hideEntry() {
    const box = $('#entry');
    entry.open = false;
    box.hidden = true;
    box.removeAttribute('style');
    box.innerHTML = '';
    document.body.classList.remove('entry-open');
  }

  function renderEntry() {
    const box = $('#entry');
    const err = entry.err ? `<p class="entry-err" role="alert">${esc(t(entry.err))}</p>` : '';
    let body;
    if (entry.step === 'name') {
      body = `<h1 class="entry-q">${esc(t('entry.name.q'))}</h1>
        <input id="entry-input" class="entry-input" type="text" autocomplete="given-name" autocapitalize="words"
          maxlength="20" placeholder="${esc(t('entry.name.ph'))}" aria-label="${esc(t('entry.name.ph'))}" value="${esc(entry.name)}">
        <p class="entry-hint">${esc(t('entry.name.hint'))}</p>${err}
        <button type="submit" class="btn primary wide entry-go">${esc(t('entry.next'))}</button>`;
    } else {
      const pre = P.preselect ? `<p class="entry-team">${esc(t('entry.code.for', { team: t('team.name') }))}</p>` : '';
      body = `<h1 class="entry-q">${esc(t('entry.code.q', { name: entry.name }))}</h1>${pre}
        <input id="entry-input" class="entry-input entry-code" type="text" autocomplete="off" autocapitalize="characters"
          spellcheck="false" maxlength="30" placeholder="${esc(t('entry.code.ph'))}" aria-label="${esc(t('entry.code.ph'))}" value="${esc(entry.code)}">
        <p class="entry-hint">${esc(t('entry.code.hint'))}</p>${err}
        <button type="submit" class="btn primary wide entry-go">${esc(t('entry.go'))}</button>`;
    }
    const back = entry.step === 'code' ? `<button type="button" class="btn ghost" data-e="back">${esc(t('nav.back'))}</button>` : '<span></span>';
    box.innerHTML = `<div class="entry-top">${back}${langButton('lang')}</div>` +
      `<form class="entry-card" novalidate><img class="entry-logo" src="${esc(T.club.logo)}" alt="" width="128" height="128">${body}</form>`;
  }

  function submitEntry() {
    const v = $('#entry-input').value;
    if (entry.step === 'name') {
      entry.name = v.trim().replace(/\s+/g, ' ');
      if (!P.validName(entry.name)) { entry.err = 'entry.err.name'; renderEntry(); return; }
      entry.err = ''; entry.step = 'code'; renderEntry();
      return;
    }
    entry.code = v;
    const team = P.teamForCode(v);
    if (!team) { entry.err = 'entry.err.code'; renderEntry(); return; }
    // Same team as the one loaded: keep a language picked here. Another team: it opens in this language
    // unless it has its own saved one.
    if (team === TEAM.id && entry.langChanged) PB.store.set('lang', PB.i18n.lang);
    P.setProfile({ name: entry.name, team, lang: PB.i18n.lang }); // onChange opens the team
  }

  function initEntry() {
    const box = $('#entry');
    box.addEventListener('submit', e => { e.preventDefault(); submitEntry(); });
    box.addEventListener('input', e => {
      if (e.target.id !== 'entry-input') return;
      if (entry.step === 'name') entry.name = e.target.value; else entry.code = e.target.value;
    });
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-e]');
      if (!b) return;
      const a = b.getAttribute('data-e');
      if (a === 'back') { entry.step = 'name'; entry.err = ''; renderEntry(); }
      if (a === 'lang') { entry.langChanged = true; PB.i18n.setLang(otherLang(), false); } // re-rendered by onLang
    });
  }

  // ---- Header button + greeting ---------------------------------------------------
  function renderHeader() {
    const p = P.getProfile();
    const b = $('#btn-profile');
    b.hidden = !p;
    if (!p) return;
    b.textContent = initial(p.name);
    b.setAttribute('aria-label', t('profile.aria', { name: p.name }));
  }

  function renderGreet() {
    const p = P.getProfile();
    const g = $('#greet');
    g.hidden = !p;
    if (p) g.textContent = t('home.greet', { name: p.name });
  }

  // ---- Profile page (#/profile) -----------------------------------------------------
  const page = { msg: '', err: '', switching: false, switchErr: '', code: '' };

  function render() {
    const p = P.getProfile();
    const root = $('#profile-root');
    if (!p) { root.innerHTML = ''; return; }
    const msg = page.err ? `<p class="pf-err" role="alert">${esc(t(page.err))}</p>`
      : page.msg ? `<p class="pf-ok" role="status">${esc(t(page.msg))}</p>` : '';
    const sw = page.switching
      ? `<form class="pf-block" data-f="switch" novalidate>
          <label class="pf-label" for="pf-code">${esc(t('profile.switch.q'))}</label>
          <div class="pf-row"><input id="pf-code" class="pf-input entry-code" type="text" autocomplete="off" autocapitalize="characters"
            spellcheck="false" maxlength="30" placeholder="${esc(t('entry.code.ph'))}" value="${esc(page.code)}">
          <button type="submit" class="btn primary">${esc(t('profile.switch.go'))}</button></div>
          ${page.switchErr ? `<p class="pf-err" role="alert">${esc(t(page.switchErr))}</p>` : ''}
        </form>`
      : `<button type="button" class="btn wide" data-p="switch">${esc(t('profile.switch'))}</button>`;
    root.innerHTML = `<div class="profile">
      <div class="profile-avatar" aria-hidden="true">${esc(initial(p.name))}</div>
      <form class="pf-block" data-f="name" novalidate>
        <label class="pf-label" for="pf-name">${esc(t('profile.name'))}</label>
        <div class="pf-row"><input id="pf-name" class="pf-input" type="text" autocomplete="given-name" autocapitalize="words"
          maxlength="20" value="${esc(p.name)}">
        <button type="submit" class="btn primary">${esc(t('profile.save'))}</button></div>${msg}
      </form>
      <div class="pf-team"><span class="pf-label">${esc(t('profile.team'))}</span><b>${esc(t('team.name'))}</b></div>
      ${sw}
      <button type="button" class="btn wide pf-logout" data-p="logout">${esc(t('profile.logout'))}</button>
      <p class="pf-note">${esc(t('profile.logout.note'))}</p>
    </div>`;
  }

  function show() {
    page.msg = ''; page.err = ''; page.switching = false; page.switchErr = ''; page.code = '';
    render();
  }

  function initPage() {
    const root = $('#profile-root');
    root.addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target.getAttribute('data-f');
      if (f === 'name') {
        const v = $('#pf-name').value;
        if (!P.validName(v)) { page.err = 'entry.err.name'; page.msg = ''; render(); return; }
        P.setProfile({ name: v });
        page.err = ''; page.msg = 'profile.saved'; render();
      }
      if (f === 'switch') {
        page.code = $('#pf-code').value;
        const team = P.teamForCode(page.code);
        page.switchErr = !team ? 'entry.err.code' : team === TEAM.id ? 'entry.err.sameTeam' : '';
        if (page.switchErr) { render(); return; }
        P.setProfile({ team, lang: PB.i18n.lang }); // onChange reopens the app in the other team
      }
    });
    root.addEventListener('input', e => {
      if (e.target.id === 'pf-code') page.code = e.target.value;
      if (e.target.id === 'pf-name' && (page.msg || page.err)) { page.msg = ''; page.err = ''; }
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      const a = b.getAttribute('data-p');
      if (a === 'switch') { page.switching = true; render(); const i = $('#pf-code'); if (i) i.focus(); }
      if (a === 'logout') P.clearProfile(); // onChange → entry screen; the teams' progress keys stay
    });
  }

  // ---- Changes (this tab or another one) ------------------------------------------------
  function onProfile(p) {
    if (!p || p.team !== TEAM.id) { reopen(); return; } // logged out, or another team: reload
    if (entry.open) { hideEntry(); location.replace('#/'); }
    renderHeader();
    renderGreet();
  }

  function onLang() {
    if (entry.open) renderEntry();
    renderHeader();
    renderGreet();
  }

  function init() {
    initEntry();
    initPage();
    P.onChange(onProfile);
    PB.i18n.onChange(onLang);
    renderHeader();
    renderGreet();
    if (!P.getProfile()) showEntry();
  }

  PB.profileUI = { init, show, render, renderGreet };
})(window.PB = window.PB || {});
