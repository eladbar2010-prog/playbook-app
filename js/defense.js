/* Defense tab: rows of covers, bases and stunts. Each opens clean; the player adds the rest: an offensive play,
 * a cover, a base, a stunt, a blitz. Shows the job of every defender.
 * Routes: #/defense (list), #/defense/<row>, #/defense/<row>/<play id>, #/defense/quiz (js/defense-quiz.js).
 * Same look as the offense (js/folders.js, layout 'folders').
 * Only for teams whose rules register PB.engine.defenseBook (rules/defense.js); nothing here names a team's
 * calls or players.
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util, $ = U.$, esc = U.esc;
  const BOOK = PB.engine.defenseBook || null;
  const store = PB.store;
  const SIDES = Object.keys((PB.team.call || {}).sides || {});

  const st = { page: 'list', row: null, set: null, playId: '', pos: '', tapped: null, wide: false, folds: [] };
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
    if (!play.cover && !play.offense) return { minX: -13, maxX: 13, minY: -6.5, maxY: 8 }; // only the box plays
    const xs = play.order.map(id => play.players[id].x0).concat(play.defOrder.map(id => play.defense[id].x));
    return { minX: Math.min.apply(null, xs) - 3, maxX: Math.max.apply(null, xs) + 3, minY: -9, maxY: 17.2 };
  }
  // What changes against this formation.
  const noteOf = play => (!play.trips ? '' : play.cover ? t(play.blitzOff ? 'dnote.stubbyBlitz' : 'dnote.stubby') : play.blitzOff ? t('dnote.blitzOff') : '');

  // The rows of the list: COVERAGE, BASE, STUNTS (line stunts, then blitzes).
  const GROUPS = BOOK ? [
    { id: 'coverage', title: 'dfb.coverage', rows: BOOK.rows.cover },
    { id: 'bases', title: 'dfb.bases', rows: BOOK.rows.front },
    { id: 'stunts', title: 'dfb.stunts', rows: BOOK.rows.stunt.concat(BOOK.rows.blitz) }
  ] : [];
  const rowOf = id => GROUPS.reduce((r, g) => r || g.rows.find(x => x.id === id), null);
  const open = (row, play) => '#/defense/' + encodeURIComponent(row) + (play ? '/' + encodeURIComponent(play) : '');

  // Offensive plays this defense can be drawn against ({ play, at: { look, side, trips } }), built on first use.
  let offense = null;
  function offensePlays(row) {
    offense = offense || PB.data.calls.map(entry => {
      try { const play = PB.engine.buildPlay(entry); return { play, at: BOOK.lookFor(play) }; } catch (err) { return { at: null }; }
    }).filter(o => o.at);
    return row.trips ? offense.filter(o => o.at.trips) : offense;
  }
  const chosen = () => offensePlays(st.row).find(o => String(o.play.id) === st.playId) || null;

  // ---- List: three rows that open
  function renderList() {
    root.innerHTML =
      `<div class="home-actions">
        <label class="pos-select"><span class="pos-label">${esc(t('pos.short'))}</span>
          <select id="dfb-pos" aria-label="${esc(t('pos.label'))}">${[''].concat(BOOK.positions).map(p =>
            `<option value="${p}"${p === st.pos ? ' selected' : ''}>${esc(p ? label(p) : t('pos.none'))}</option>`).join('')}</select></label>
        <button type="button" class="btn primary" data-go="#/defense/quiz">${esc(t('home.quiz'))}</button>
        <button type="button" class="btn" data-go="#/glossary">${esc(t('home.glossaryShort'))}</button>
      </div>
      <ul class="call-list">` + PB.folders.markup(GROUPS.map(g => ({
        id: g.id, title: `<bdi>${esc(t(g.title))}</bdi>`, count: String(g.rows.length),
        items: g.rows.map(r => ({ id: open(r.id), num: '', text: r.text, tag: r.trips ? t('dfb.vsTrips') : r.part === 'blitz' ? t('dfb.blitzTag') : '' }))
      })), st.folds) + '</ul>';
    $('#dfb-pos').addEventListener('change', e => { st.pos = e.target.value; store.set('defPos', st.pos); });
  }

  // ---- One row (a cover, a base or a stunt), alone or with whatever the player adds to it
  function pickers(row, on) {
    const groups = [];
    offensePlays(row).forEach(({ play }) => {
      let g = groups.find(x => x.id === play.personnel);
      if (!g) groups.push(g = { id: play.personnel, list: [] });
      g.list.push(play);
    });
    const opt = (v, text, sel) => `<option value="${esc(v)}"${sel ? ' selected' : ''}>${esc(text)}</option>`;
    const trips = row.trips || (on && on.at.trips);
    const pick = part => {
      const off = part === 'blitz' && trips;  // no blitz against trips
      const none = part === 'front' ? [] : [{ id: '', text: t('dfb.nothing') }];
      const list = none.concat(off ? [] : BOOK.choices(part).filter(c => BOOK.allowed(Object.assign({}, st.set, { [part]: c.id }))));
      const cur = list.find(c => c.id === st.set[part]) || list[0];
      const name = t('dfb.pick.' + part);
      return `<label class="pick"><span>${esc(name)}</span><b><bdi>${esc(cur.text)}</bdi></b><select data-pick="${part}" aria-label="${esc(name)}"${off ? ' disabled' : ''}>${
        list.map(c => opt(c.id, c.text, c === cur)).join('')}</select></label>`;
    };
    return `<div class="picks">
      <label class="pick${on ? '' : ' add'}"><span>${esc(t('dfb.play'))}</span><b><bdi>${esc(on ? on.play.call : t('dfb.addPlay'))}</bdi></b><select data-pick="play" aria-label="${esc(t('dfb.play'))}">${opt('', t('dfb.addPlay'), !on)}${groups.map(g =>
        `<optgroup label="${esc(t('pers.' + g.id))}">${g.list.map(p => opt(p.id, p.call, on && on.play === p)).join('')}</optgroup>`).join('')}</select></label>
      ${['cover', 'front', 'stunt', 'blitz'].filter(p => p !== row.part).map(pick).join('')}</div>`;
  }
  // The row's own name until something is added to it; then the whole call.
  const titleOf = () => (Object.keys(st.set).every(k => st.set[k] === st.row.set[k]) ? st.row.text : BOOK.callText(st.set));

  function renderPlay() {
    const on = chosen();
    root.innerHTML =
      `<div class="dfb">
        <div class="play-head"><bdi class="call-text">${PB.glossary.linkCall(titleOf())}</bdi>${on ? ` <bdi class="call-text">vs. ${PB.glossary.linkCall(on.play.call)}</bdi>` : ''}</div>
        ${pickers(st.row, on)}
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
    const on = chosen();
    st.play = on ? BOOK.build(st.set, on.at.look, on.at.side, { play: on.play }) : BOOK.build(st.set, BOOK.look(st.row.trips), SIDES[0]);
    const note = st.row.trips ? '' : noteOf(st.play);
    root.querySelector('.dfb-info').innerHTML = note ? `<b>${PB.glossary.linkText(note)}</b>` : '';
    field.render(st.play, { defense: 'full', frame: frameOf(st.play), targets: false });
    // No play on the field: only the defense, the line (with its tight end: he shows the strong side) and the QB.
    // The receivers are faint when they are covered man to man.
    const QB = PB.team.qb, man = BOOK.isMan(st.play.cover);
    if (!on) st.play.order.filter(id => id !== QB && !PB.Field.isLine(id) && !st.play.players[id].attached).forEach(id => {
      const n = root.querySelector(`.pl[data-pid="${id}"]`);
      if (n) n.classList.add(man ? 'faint' : 'gone');
    });
    root.querySelector('.dfb-field').classList.toggle('box-only', !st.play.cover);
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
    else location.replace(open(st.row.id)); // clear
  }
  // Pickers. Another play replaces the page, so Back still returns to the list.
  function onChange(e) {
    const what = e.target.getAttribute('data-pick');
    if (what === 'play') location.replace(open(st.row.id, e.target.value));
    else if (what) { st.set[what] = e.target.value; render(); }
  }

  function render() {
    if (field) field.stop();
    field = null;
    document.body.setAttribute('data-dq', '');
    if (st.page === 'quiz') PB.defenseQuiz.render(root); else if (st.page === 'play') renderPlay(); else renderList();
  }
  // path: [] = the list, ['quiz'], [row], [row, id of an offensive play]
  function show(path) {
    const row = path[0] ? rowOf(path[0]) : null;
    st.page = path[0] === 'quiz' ? 'quiz' : row ? 'play' : 'list';
    if (st.page === 'list') st.row = null;           // back in the list: the next row opens clean
    if (row) {
      if (row !== st.row) { st.tapped = null; st.set = Object.assign({}, row.set); }
      st.row = row;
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
