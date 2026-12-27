/* Defense quiz: "Where do you line up?" (tap) and "What's your job?" (4 answers), 10 questions.
 * Every question = a random call against a random formation, for one defensive position.
 * Looks like the play quiz (same CSS classes); runs inside the defense screen (js/defense.js).
 */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util, esc = U.esc;
  const BOOK = PB.engine.defenseBook || null;
  const LENGTH = 10;
  const TYPES = ['spot', 'job'];
  const TOL = { dl: 2, lb: 3, db: 4 };   // yards, by kind of player: a lineman's spot is exact, a safety's is not

  // A random call: any base and cover, sometimes a stunt, sometimes a blitz.
  function randomCall() {
    const any = part => U.pick(BOOK.choices(part)).id;
    let set;
    do {
      set = { front: any('front'), stunt: Math.random() < 0.5 ? any('stunt') : '', blitz: Math.random() < 0.35 ? any('blitz') : '', cover: any('cover') };
    } while (!BOOK.allowed(set));
    return set;
  }

  const st = { phase: 'setup', pos: '', type: 'mix', n: 0, score: 0, q: null, last: '' };
  let root = null, field = null;

  const same = (a, b) => PB.defense.jobText(a) === PB.defense.jobText(b);

  // The same zone with a small extra in another cover (pass.like) is too close to be a wrong answer.
  const zoneOf = a => (a ? (a.like || a.key) + ((a.params || {}).side || '') : '');
  const text = a => (a ? t(a.key, a.params) : '');
  const close = (a, b) => !!a.pass && !!b.pass && (a.pass.like || b.pass.like) && zoneOf(a.pass) === zoneOf(b.pass) && text(a.run) === text(b.run);

  /* Wrong answers: jobs of other defenders of the same kind in this play first (and, against trips, the job
   * he would have had without the trips rule), then the same position / kind in other calls and formations.
   * Man rules of COVER 1 and STUBBY look alike, so one is never offered as wrong against the other. */
  function wrongJobs(play, pos) {
    const right = play.jobs[pos], out = [];
    const clash = p => p.cover !== play.cover && p.cover !== 'C3' && play.cover !== 'C3';
    const add = (p, id) => {
      const j = p.jobs[id];
      if (!j || (clash(p) && !j.all) || close(j, right)) return;
      if (!same(j, right) && !out.some(o => same(o, j))) out.push(j);
    };
    if (play.trips) add(BOOK.build(play.set, play.look, play.side, { raw: true }), pos);
    const first = out.length;
    const mates = p => p.defOrder.filter(id => BOOK.kind(id) === BOOK.kind(pos) && id !== pos);
    U.shuffle(mates(play)).forEach(id => add(play, id));
    if (out.length < 3 + first) {
      // Same position / kind with every base, stunt and blitz next to this cover, on both sides.
      ['front', 'stunt', 'blitz', 'cover'].forEach(part => BOOK.choices(part).forEach(c => {
        const set = Object.assign({}, play.set, { [part]: c.id });
        if (BOOK.allowed(set)) PB.defense.sides.forEach(s => { const p = BOOK.build(set, play.look, s, { raw: true }); add(p, pos); mates(p).forEach(id => add(p, id)); });
      }));
    }
    return out.slice(0, first).concat(U.shuffle(out.slice(first))).slice(0, 3);
  }

  function next() {
    if (st.n >= LENGTH) { st.phase = 'summary'; st.q = null; draw(); return; }
    let set, look, side, key;
    do {
      set = randomCall(); look = U.pick(BOOK.looks); side = U.pick(PB.defense.sides);
      key = BOOK.callText(set) + look.id + side;
    } while (key === st.last);
    st.last = key;
    const play = BOOK.build(set, look.id, side);
    const type = st.type === 'mix' ? U.pick(TYPES) : st.type;
    st.q = { type, play, result: null, detail: '' };
    if (type === 'job') {
      st.q.options = U.shuffle([{ job: play.jobs[st.pos], ok: true }].concat(wrongJobs(play, st.pos).map(job => ({ job, ok: false }))));
    }
    st.n++;
    draw();
  }

  function finish(ok, detail) {
    const q = st.q;
    q.result = ok ? 'correct' : 'wrong';
    if (ok) st.score++;
    q.detail = [detail, PB.defense.noteOf(q.play)].filter(Boolean).join(' ');
    foot();
  }

  // ---- Screens
  function chips(name, list, cur, text) {
    return `<div class="chip-row" data-group="${name}">` + list.map(v =>
      `<button type="button" class="chip${v === cur ? ' active' : ''}" data-v="${v}" aria-pressed="${v === cur}">${esc(text(v))}</button>`).join('') + '</div>';
  }
  function drawSetup() {
    root.innerHTML =
      `<div class="qz-setup"><h2 class="section-title">${esc(t('dfb.quizTitle'))}</h2>
        <h3 class="setup-h">${esc(t('quiz.setup.pos'))}</h3>${chips('pos', BOOK.positions, st.pos, PB.defense.label)}
        <h3 class="setup-h">${esc(t('quiz.setup.type'))}</h3>${chips('type', TYPES.concat('mix'), st.type, v => t('quiz.type.' + v))}
        <p class="setup-info">${esc(t(st.pos ? 'dfb.q.available' : 'quiz.needPos'))}</p>
        <button type="button" class="btn primary wide" data-q="start"${st.pos ? '' : ' disabled'}>${esc(t('quiz.start'))}</button></div>`;
  }
  function drawSummary() {
    root.innerHTML =
      `<div class="qz-summary"><h2 class="section-title">${esc(t('quiz.summary.title'))}</h2>
        <p class="big-score">${esc(t('quiz.summary.score', { c: st.score, n: LENGTH }))}</p>
        <div class="summary-actions"><button type="button" class="btn primary" data-q="start">${esc(t('quiz.again'))}</button>
        <button type="button" class="btn" data-q="setup">${esc(t('quiz.newSetup'))}</button></div></div>`;
  }

  function foot() {
    const q = st.q;
    root.querySelector('.qz-progress').textContent = t('quiz.progress', { n: st.n, total: LENGTH, c: st.score });
    root.querySelector('.qz-foot').innerHTML = !q.result ? '' :
      `<div class="feedback ${q.result === 'correct' ? 'good' : 'bad'}"><b>${esc(t('quiz.' + q.result))}</b> <span>${esc(q.detail)}</span></div>` +
      `<button type="button" class="btn primary" data-q="next">${esc(t(st.n >= LENGTH ? 'quiz.finish' : 'quiz.next'))}</button>`;
  }

  function drawQuestion() {
    const q = st.q, pos = st.pos, play = q.play, name = PB.defense.label(pos);
    const prompt = `<p class="qz-prompt">${esc(t('dfb.q.' + q.type, { pos: name }))}</p>`;
    const main = '<div class="qz-main"><div class="field qz-field"></div></div>';
    root.innerHTML =
      `<div class="qz qz-d${q.type}${q.type === 'spot' ? ' qz-spot' : ''}">
        <div class="qz-bar"><div class="qz-head dfb-head"><bdi class="call-text">${esc(play.call)}</bdi><bdi class="dfb-vs">vs ${esc(play.look)} ${esc(play.side)}</bdi></div>
          <span class="qz-progress"></span>
          <button type="button" class="btn ghost qz-quit" data-q="setup" aria-label="${esc(t('quiz.quit'))}">✕</button></div>
        <div class="qz-body">${q.type === 'spot' ? `<div class="qz-side top">${prompt}</div>${main}` : `${main}<div class="qz-side">${prompt}<div class="answers"></div></div>`}</div>
        <div class="qz-foot"></div></div>`;
    (q.type === 'spot' ? drawSpot : drawJob)(q, play, pos);
    foot();
  }

  const bare = play => Object.assign({}, play, { zones: [], defPaths: null });
  const fieldOpts = (play, pos, extra) => Object.assign({ defense: 'full', targets: false, frame: PB.defense.frameOf(play),
    view: BOOK.isBox(pos) ? 'box' : 'full' }, extra);

  function drawSpot(q, play, pos) {
    const el = root.querySelector('.qz-field');
    el.classList.add('tappable');
    const mark = () => {
      field.clearOverlay();
      if (!q.tap) return;
      const s = field.defPos(pos);
      field.addOverlay(PB.Field.lineMarkup(q.tap, s, 'ov-gap') +
        PB.Field.markerMarkup(s.x, s.y, 'ov-answer', PB.defense.label(pos), field.defRadius()) +
        PB.Field.markerMarkup(q.tap.x, q.tap.y, 'ov-tap ' + (q.result === 'correct' ? 'ok' : 'bad'), '', 0.6));
    };
    field = new PB.Field(el, {
      onPoint(x, y) {
        if (q.result) return;
        q.tap = { x, y };
        const d = U.dist(q.tap, field.defPos(pos)); // the spot as drawn
        const ok = d <= TOL[BOOK.kind(pos)];
        finish(ok, ok ? '' : t('dfb.q.off', { d: d.toFixed(1) }));
        mark();
      }
    });
    field.render(bare(play), fieldOpts(play, pos, { fill: true }));
    [field.defNodes[pos], field.defLbls[pos]].forEach(n => { n.style.display = 'none'; }); // my spot stays empty
    mark();
  }

  function drawJob(q, play, pos) {
    field = new PB.Field(root.querySelector('.qz-field'));
    const paint = () => {
      field.render(q.result ? play : bare(play), fieldOpts(play, pos));
      field.setFocus(pos);
      root.querySelector('.answers').innerHTML = q.options.map((o, i) =>
        `<button type="button" class="answer${q.result ? (o.ok ? ' correct' : i === q.answered ? ' wrong' : '') : ''}" data-i="${i}"${q.result ? ' disabled' : ''}>` +
        `${esc(PB.defense.jobText(o.job))}</button>`).join('');
    };
    paint();
    root.querySelector('.answers').addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b || q.result) return;
      q.answered = +b.getAttribute('data-i');
      finish(q.options[q.answered].ok, '');
      paint();
      field.animate();
    });
  }

  function draw() {
    if (field) field.stop();
    field = null;
    document.body.setAttribute('data-dq', st.phase);
    if (st.phase === 'question') drawQuestion();
    else if (st.phase === 'summary') drawSummary();
    else drawSetup();
  }

  let wired = false;
  function render(el) {
    root = el;
    if (!wired) {
      wired = true;
      el.addEventListener('click', e => {
        const chip = e.target.closest('.qz-setup .chip');
        if (chip) { st[chip.parentElement.getAttribute('data-group')] = chip.getAttribute('data-v'); draw(); return; }
        const b = e.target.closest('[data-q]');
        if (!b) return;
        const a = b.getAttribute('data-q');
        if (a === 'start') { Object.assign(st, { phase: 'question', n: 0, score: 0, last: '' }); next(); }
        else if (a === 'next') next();
        else { st.phase = 'setup'; st.q = null; draw(); }
      });
    }
    draw();
  }

  PB.defenseQuiz = { render, show(pos) { if (!st.pos) st.pos = pos; }, wrongJobs, _state: st };
})(window.PB = window.PB || {});
