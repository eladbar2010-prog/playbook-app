/* Defense tab: the covers, and one cover (alone or against an offensive play) with the job of every defender.
 * Routes: #/defense (list), #/defense/<cover>, #/defense/<cover>/<play id>, #/defense/quiz (js/defense-quiz.js).
 * Same look as the offense (js/folders.js, layout 'folders').
 * Only for teams whose rules register PB.engine.defenseBook (calls, covers, looks, lookFor, positions,
 * label, kind, isBox, build(callId, lookId, side, opts)); nothing here names a team's calls or players.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util, $ = U.$, esc = U.esc;
  const BOOK = PB.engine.defenseBook || null;
  const store = PB.store;
  const SIDES = Object.keys((PB.team.call || {}).sides || {});

  const st = { page: 'list', cover: '', call: '', playId: '', pos: '', tapped: null, wide: false, folds: [] };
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

  const coverOf = id => BOOK.covers.find(c => c.id === id);
  const callOf = id => BOOK.calls.find(c => c.id === id);
  const open = (cover, play) => '#/defense/' + encodeURIComponent(cover) + (play ? '/' + encodeURIComponent(play) : '');

  // Offensive plays this defense can be drawn against ({ play, at: { look, side, trips } }), built on first use.
  let offense = null;
  function offensePlays(cover) {
    offense = offense || PB.data.calls.map(entry => {
      try { const play = PB.engine.buildPlay(entry); return { play, at: BOOK.lookFor(play) }; } catch (err) { return { at: null }; }
    }).filter(o => o.at);
    return cover.trips ? offense.filter(o => o.at.trips) : offense;
  }
  const chosen = () => offensePlays(coverOf(st.cover)).find(o => String(o.play.id) === st.playId) || null;

  // ---- List: COVERAGE opens to the covers
  function renderList() {
    root.innerHTML =
      `<div class="home-actions">
        <label class="pos-select"><span class="pos-label">${esc(t('pos.short'))}</span>
          <select id="dfb-pos" aria-label="${esc(t('pos.label'))}">${[''].concat(BOOK.positions).map(p =>
            `<option value="${p}"${p === st.pos ? ' selected' : ''}>${esc(p ? label(p) : t('pos.none'))}</option>`).join('')}</select></label>
        <button type="button" class="btn primary" data-go="#/defense/quiz">${esc(t('home.quiz'))}</button>
        <button type="button" class="btn" data-go="#/glossary">${esc(t('home.glossaryShort'))}</button>
      </div>
      <ul class="call-list">` + PB.folders.markup([{
        id: 'coverage', title: `<bdi>${esc(t('dfb.coverage'))}</bdi>`, count: String(BOOK.covers.length),
        items: BOOK.covers.map(c => ({ id: open(c.id), num: '', text: c.text, tag: c.trips ? t('dfb.vsTrips') : '' }))
      }], st.folds) + '</ul>';
    $('#dfb-pos').addEventListener('change', e => { st.pos = e.target.value; store.set('defPos', st.pos); });
  }

  // ---- One cover, alone or against an offensive play
  function pickers(cover, on) {
    const groups = [];
    offensePlays(cover).forEach(({ play }) => {
      let g = groups.find(x => x.id === play.personnel);
      if (!g) groups.push(g = { id: play.personnel, list: [] });
      g.list.push(play);
    });
    const opt = (v, text, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(text)}</option>`;
    const words = cover.trips || (on && on.at.trips) ? 'line' : 'words'; // no blitz against trips
    const stunt = id => callOf(id)[words] || t('dfb.noStunt');
    return `<div class="picks">
      <label class="pick${on ? '' : ' add'}"><span>${esc(t('dfb.play'))}</span><b>${esc(on ? on.play.call : t('dfb.addPlay'))}</b><select data-pick="play" aria-label="${esc(t('dfb.play'))}">${opt('', t('dfb.addPlay'), !on)}${groups.map(g =>
        `<optgroup label="${esc(t('pers.' + g.id))}">${g.list.map(p => opt(p.id, p.call, on && on.play === p)).join('')}</optgroup>`).join('')}</select></label>
      <label class="pick"><span>${esc(t('dfb.stunt'))}</span><b>${esc(stunt(st.call))}</b><select data-pick="stunt" aria-label="${esc(t('dfb.stunt'))}"${cover.calls.length < 2 ? ' disabled' : ''}>${cover.calls.map(id => opt(id, stunt(id), id === st.call)).join('')}</select></label></div>`;
  }

  function renderPlay() {
    const cover = coverOf(st.cover), on = chosen();
    root.innerHTML =
      `<div class="dfb">
        <div class="play-head"><bdi class="call-text">${PB.glossary.linkCall(cover.text)}</bdi>${on ? ` <bdi class="call-text">vs. ${PB.glossary.linkCall(on.play.call)}</bdi>` : ''}</div>
        ${pickers(cover, on)}
        <div class="play-body">
          <div class="field-wrap"><div class="field dfb-field"></div></div>
          <div class="side-panel">
            <p class="dfb-info"></p>
            <div class="card dfb-card" aria-live="polite"></div>
            <div class="play-btns">
              <button class="btn primary" type="button" data-d="play">${esc(t('play.play'))}</button>
              <button class="btn" type="button" data-d="view"></button>
              ${on ? `<button class="btn" type="button" data-d="clear">${esc(t('dfb.removePlay'))}</button>` : ''}
            </div>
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
    draw();
  }

  function draw() {
    const cover = coverOf(st.cover), on = chosen();
    st.play = on ? BOOK.build(st.call, on.at.look, on.at.side, { play: on.play }) : BOOK.build(st.call, cover.look, SIDES[0]);
    const note = on && !cover.trips ? noteOf(st.play) : '';
    root.querySelector('.dfb-info').innerHTML = note ? `<b>${PB.glossary.linkText(note)}</b>` : '';
    field.render(st.play, { defense: 'full', frame: frameOf(st.play), targets: false });
    // No play on the field: only the defense, the line and the QB (receivers faint when he covers a man).
    const QB = PB.team.qb;
    if (!on) st.play.order.filter(id => id !== QB && !PB.Field.isLine(id)).forEach(id => {
      const n = root.querySelector(`.pl[data-pid="${id}"]`);
      if (n) n.classList.add(cover.man ? 'faint' : 'gone');
    });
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
    if (st.page === 'quiz') return;
    if (st.page === 'list') {
      if (PB.folders.toggle(e, st.folds)) { store.set('defFolds', st.folds.join(',')); renderList(); return; }
      const go = e.target.closest('[data-go], [data-id]');
      if (go) nav(go.getAttribute('data-go') || go.getAttribute('data-id'));
      return;
    }
    const b = e.target.closest('[data-d]');
    if (!b) return;
    const a = b.getAttribute('data-d');
    if (a === 'view') { st.wide = !st.wide; focus(true); }
    else if (a === 'play') field.animate();
    else location.replace(open(st.cover)); // clear
  }
  // Pickers. Another play replaces the page, so Back still returns to the list.
  function onChange(e) {
    const what = e.target.getAttribute('data-pick');
    if (what === 'play') location.replace(open(st.cover, e.target.value));
    else if (what === 'stunt') { st.call = e.target.value; render(); }
  }

  function render() {
    if (field) field.stop();
    field = null;
    document.body.setAttribute('data-dq', '');
    if (st.page === 'quiz') PB.defenseQuiz.render(root); else if (st.page === 'play') renderPlay(); else renderList();
  }
  // path: [] = the list, ['quiz'], [cover], [cover, id of an offensive play]
  function show(path) {
    const cover = path[0] !== 'quiz' && coverOf(path[0]);
    st.page = path[0] === 'quiz' ? 'quiz' : cover ? 'play' : 'list';
    if (st.page !== 'play' || path[0] !== st.cover) st.tapped = null;
    if (cover) {
      if (cover.id !== st.cover || cover.calls.indexOf(st.call) < 0) st.call = cover.calls[0];
      st.cover = cover.id;
      st.playId = path[1] || '';
    }
    if (st.page === 'quiz') PB.defenseQuiz.show(st.pos);
    render();
  }

  function init(api) {
    if (!BOOK) return;
    nav = api.nav;
    root = $('#defense-root');
    const pos = store.get('defPos', '');
    st.pos = BOOK.positions.indexOf(pos) >= 0 ? pos : '';
    st.folds = store.get('defFolds', 'coverage').split(',').filter(Boolean);
    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
  }

  PB.defense = {
    enabled: !!BOOK, init, show, render,
    leave() { if (field) field.stop(); document.body.setAttribute('data-dq', ''); },
    label, jobText, frameOf, noteOf, sides: SIDES, _state: st
  };
})(window.PB = window.PB || {});
