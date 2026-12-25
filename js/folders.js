/* Folder layout (config layout: 'folders'): rows that open to show their plays, and the play screen's parts
 * in the same order for offense (index.html, moved here) and defense (js/defense.js).
 */
(function (PB) {
  'use strict';
  const U = PB.util, $ = U.$, esc = U.esc;

  /* folds: [{ id, title (markup), count, items: [{ id, num, text, tag? }] }]; open = ids of the open ones. */
  function markup(folds, open) {
    return folds.map(f => {
      const on = open.indexOf(f.id) >= 0;
      return `<li><button type="button" class="fold${on ? ' open' : ''}" data-fold="${esc(f.id)}" aria-expanded="${on}">` +
        `<span class="fold-title">${f.title}</span><span class="fold-count">${esc(f.count)}</span></button>` +
        (on ? '<ul class="fold-items">' + f.items.map(i =>
          `<li><button type="button" class="fold-item" data-id="${esc(i.id)}"><span class="fold-num">${esc(i.num)}</span><bdi>${esc(i.text)}</bdi>` +
          (i.tag ? `<span class="fold-tag">${esc(i.tag)}</span>` : '') + '</button></li>').join('') + '</ul>' : '') + '</li>';
    }).join('');
  }

  // A click on a row: open / close it in the `open` list. true = handled, draw the list again.
  function toggle(e, open) {
    const b = e.target.closest('[data-fold]');
    if (!b) return false;
    const id = b.getAttribute('data-fold'), i = open.indexOf(id);
    if (i >= 0) open.splice(i, 1); else open.push(id);
    return true;
  }

  // Offense screens: the position picker joins the home buttons; play screen = field, counter, card, buttons.
  function arrangePlay() {
    $('.home-actions').prepend($('.pos-select'));
    [['.pos-select .pos-label', 'pos.short'], ['#btn-glossary', 'home.glossaryShort']].forEach(([sel, key]) => {
      $(sel).setAttribute('data-i18n', key); $(sel).textContent = PB.t(key);
    });
    const nav = $('#screen-play .controls'), panel = $('#screen-play .side-panel');
    const count = document.createElement('span'), btns = document.createElement('div');
    count.id = 'play-count';
    nav.className = 'play-nav';
    nav.append($('#btn-prev'), count, $('#btn-next'));
    [['#btn-prev', '◀', 'play.prev'], ['#btn-next', '▶', 'play.next']].forEach(([id, sign, key]) => {
      const b = $(id);
      b.removeAttribute('data-i18n'); b.textContent = sign;
      b.setAttribute('data-i18n-aria', key); b.setAttribute('aria-label', PB.t(key));
    });
    btns.className = 'play-btns';
    btns.append($('#btn-anim'), $('#btn-view'), $('#btn-def'));
    panel.insertBefore(btns, $('#asg-card').nextSibling);
  }

  PB.folders = { markup, toggle, arrangePlay };
})(window.PB = window.PB || {});
