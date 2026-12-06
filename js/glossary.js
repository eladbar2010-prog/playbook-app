/* Glossary: tappable terms (dotted underline) + popup + the Glossary screen. */
(function (PB) {
  'use strict';
  const t = PB.t;
  const U = PB.util;
  const ENTRIES = PB.data.glossary;
  const byId = {};
  const byWord = {}; // lower-cased match word -> entry id
  ENTRIES.forEach(e => { byId[e.id] = e; e.match.forEach(m => { byWord[m.toLowerCase()] = e.id; }); });

  // One regex for all match words, longest first. Boundaries exclude Latin/Hebrew letters and
  // digits (no lookbehind, for older mobile Safari).
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const words = Object.keys(byWord).sort((a, b) => b.length - a.length).map(reEsc).join('|');
  const B = 'A-Za-z0-9\\u0590-\\u05FF';
  const TEXT_RE = new RegExp(`(^|[^${B}])(${words})(?=[^${B}]|$)`, 'gi');
  const CALL_RE = new RegExp(`(^|[^${B}])(${words}|\\d{2,3})(?=[^${B}]|$)`, 'gi');

  const termSpan = (id, text) => `<span class="term" role="button" tabindex="0" data-term="${id}">${text}</span>`;

  // ALL-CAPS match words (play names) only match in capitals: "full speed" is not SPEED.
  const exact = new Set();
  ENTRIES.forEach(e => e.match.forEach(m => { if (/[A-Z]/.test(m) && m === m.toUpperCase()) exact.add(m); }));
  const ok = w => { const k = w.toLowerCase(); return !!byWord[k] && (!exact.has(w.toUpperCase()) || w === w.toUpperCase()); };

  // Escape a plain text and wrap glossary words.
  function linkText(text) {
    return U.esc(text).replace(TEXT_RE, (m, pre, w) => (ok(w) ? pre + termSpan(byWord[w.toLowerCase()], w) : m));
  }
  // Play numbers in a call link to the team's numbering entry (config glossary.numberTerm).
  const NUMBER_TERM = (PB.team.glossary || {}).numberTerm;
  function linkCall(call) {
    return U.esc(call).replace(CALL_RE, (m, pre, w) =>
      /^\d{2,3}$/.test(w) ? (NUMBER_TERM ? pre + termSpan(NUMBER_TERM, w) : m) : ok(w) ? pre + termSpan(byWord[w.toLowerCase()], w) : m);
  }

  // ---- Popup ----
  function open(id) {
    const e = byId[id];
    if (!e) return;
    const pop = U.$('#gloss-pop');
    pop.querySelector('.gloss-term').textContent = e.term;
    pop.querySelector('.gloss-text').textContent = PB.i18n.lang === 'he' ? e.he : e.en;
    pop.hidden = false;
    pop.querySelector('.gloss-close').focus();
  }
  function close() { U.$('#gloss-pop').hidden = true; }

  // ---- Glossary screen ----
  function renderList() {
    const q = U.$('#gloss-search').value.trim().toLowerCase();
    const lang = PB.i18n.lang;
    const list = ENTRIES.slice()
      .sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
      .filter(e => !q || (e.term + ' ' + e.en + ' ' + e.he).toLowerCase().includes(q));
    U.$('#gloss-list').innerHTML = list.length
      ? list.map(e => `<li class="gloss-item"><bdi class="gloss-item-term">${U.esc(e.term)}</bdi><p>${U.esc(lang === 'he' ? e.he : e.en)}</p></li>`).join('')
      : `<li class="empty">${U.esc(t('gloss.empty'))}</li>`;
  }

  function init() {
    // Capture phase: a term inside a clickable card/button opens the popup only.
    document.addEventListener('click', e => {
      const el = e.target.closest && e.target.closest('.term');
      if (!el) return;
      e.preventDefault(); e.stopPropagation();
      open(el.getAttribute('data-term'));
    }, true);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('term')) {
        e.preventDefault(); open(e.target.getAttribute('data-term'));
      }
    });
    const pop = U.$('#gloss-pop');
    pop.addEventListener('click', e => { if (e.target === pop || e.target.closest('.gloss-close')) close(); });
    U.$('#gloss-search').addEventListener('input', renderList);
  }

  PB.glossary = { init, open, close, linkText, linkCall, renderList, entries: ENTRIES };
})(window.PB = window.PB || {});
