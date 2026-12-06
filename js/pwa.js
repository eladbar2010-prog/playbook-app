/* Installable app (PWA): service worker + update banner, "Install app" button (Android / Chrome),
 * "Add to Home Screen" card (iPhone Safari), and standalone mode (installed: browser-only things hidden).
 * The service worker (sw.js) needs http(s); opened from file:// the app runs without it.
 */
(function (PB) {
  'use strict';
  const $ = s => document.querySelector(s);
  const root = document.documentElement;
  const IOS_KEY = 'iosHintOff'; // PB.store adds the team's prefix

  // ---- Standalone (installed) -----------------------------------------------------------
  const standalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;
  function markStandalone() { root.classList.toggle('standalone', standalone()); refresh(); }

  // ---- Install button (Chrome / Edge / Android) ----------------------------------------------
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();          // show our own button instead of the browser's mini bar
    deferred = e;
    refresh();
  });
  window.addEventListener('appinstalled', () => { deferred = null; refresh(); });

  // ---- iPhone / iPad Safari: no install prompt, show how to add it ------------------------------
  function isIosSafari() {
    const ua = navigator.userAgent || '';
    const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios && /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
  }
  const iosOff = () => PB.store.get(IOS_KEY, '') === '1';

  function refresh() {
    const btn = $('#btn-install'), card = $('#ios-install');
    if (btn) btn.hidden = !deferred || standalone();
    if (card) card.hidden = !isIosSafari() || standalone() || iosOff();
  }

  function initUi() {
    const btn = $('#btn-install'), card = $('#ios-install');
    if (btn) btn.addEventListener('click', () => {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.finally(() => { deferred = null; refresh(); });
    });
    if (card) card.querySelector('[data-act="ios-close"]').addEventListener('click', () => {
      PB.store.set(IOS_KEY, '1');
      refresh();
    });
    if (window.matchMedia) {
      const mq = window.matchMedia('(display-mode: standalone)');
      if (mq.addEventListener) mq.addEventListener('change', markStandalone);
    }
    markStandalone();
  }

  // ---- Service worker + "new version" banner ------------------------------------------------
  function initSw() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    let tapped = false;
    const banner = $('#update-banner');
    const offer = w => {
      if (!banner || !navigator.serviceWorker.controller) return; // first install: nothing to refresh
      banner.hidden = false;
      banner.onclick = () => { tapped = true; banner.disabled = true; w.postMessage('skipWaiting'); };
    };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tapped) location.reload(); });
    navigator.serviceWorker.register('sw.js').then(reg => {
      if (reg.waiting) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
      });
      // A phone keeps the app open for days: look for a new version when it comes back to the front.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => { /* no offline mode, the app still works */ });
  }

  PB.pwa = { standalone, isIosSafari };
  initUi();
  if (document.readyState === 'complete') initSw(); else window.addEventListener('load', initSw);
})(window.PB = window.PB || {});
