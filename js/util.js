/* Small shared helpers (DOM, random, text). */
(function (PB) {
  'use strict';
  const t = PB.t;

  const U = {
    $: sel => document.querySelector(sel),
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
    pick: arr => arr[Math.floor(Math.random() * arr.length)],
    dist: (a, b) => Math.hypot(b.x - a.x, b.y - a.y),

    persColor: name => (PB.data.personnel[name] ? PB.data.personnel[name].color : '#888'),
    asgText: a => (a ? t(a.key, a.params) : t('asg.none')),
    // Shown name of a position: the team's 'posname.<id>' text if it has one (two C's: "C (left)"), else the id.
    posName: id => (PB.i18n.has('posname.' + id, PB.i18n.lang) ? t('posname.' + id) : id),

    // Text of a player's whole job: pre-snap motion (if any) + main assignment.
    jobText(play, id) {
      const pre = play.pre[id];
      return (pre ? t(pre.key, pre.params) + ' ' : '') + U.asgText(play.assign[id]);
    },

    // "19 ● GOAT LT Z BUS 21 ISO" with tappable glossary terms in the call.
    headMarkup(play, opts) {
      const call = opts && opts.plain ? U.esc(play.call) : PB.glossary.linkCall(play.call);
      return `<span class="call-num">${play.extra ? '' : play.id}</span>` +
        (play.personnel ? `<span class="dot" style="background:${U.persColor(play.personnel)}"></span>` : '') +
        `<bdi class="call-text">${call}</bdi>`;
    }
  };

  PB.util = U;
})(window.PB = window.PB || {});
