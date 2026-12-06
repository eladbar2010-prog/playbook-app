/* Team loader. Runs before everything else (right after teams/index.js).
 *   1. Picks the team: the player's profile (js/profile.js); without a profile ?team=<id> (preselection for
 *      the code screen) or the default. Pages without js/profile.js (tests/) use ?team=<id>.
 *   2. Loads teams/<id>/team.js, which calls PB.teams.define(config).
 *   3. define(): stores the config as PB.team, applies the theme (CSS variables + theme-color),
 *      and loads the team's data files (config.files.data) before the shared scripts run.
 *   4. index.html calls PB.teams.load('rules') right after js/engine.js for the team's rule files.
 * Classic scripts written with document.write: keeps the order and works from file://.
 * PB.store: localStorage with the team's key prefix (config.storagePrefix), so teams never share
 * progress or settings.
 */
(function (PB) {
  'use strict';
  const T = PB.teams;
  // The app root, from this script's own address (also right for pages in tests/).
  const me = document.currentScript;
  const root = me && me.src ? me.src.replace(/js\/team\.js(?:[?#].*)?$/, '') : '';
  const m = /[?&]team=([\w-]+)/.exec(location.search);
  let id = PB.profile ? PB.profile.bootTeam() : m ? m[1].toLowerCase() : T.default;
  if (T.ids.indexOf(id) < 0) {
    console.warn('[team] unknown team "' + id + '", using ' + T.default);
    id = T.default;
  }
  const dir = root + 'teams/' + id + '/';
  const write = src => document.write('<script src="' + src + '"><\/script>');

  function applyTheme(theme) {
    const html = document.documentElement;
    Object.keys(theme.vars || {}).forEach(k => html.style.setProperty(k, theme.vars[k]));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && theme.color) meta.setAttribute('content', theme.color);
  }

  T.define = cfg => {
    cfg.dir = dir;
    PB.team = cfg;
    const prefix = cfg.storagePrefix;
    PB.store = {
      get(k, d) { try { const v = localStorage.getItem(prefix + k); return v === null ? d : v; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(prefix + k, v); } catch (e) { /* storage blocked */ } }
    };
    applyTheme(cfg.theme || {});
    // The team's own stylesheets (config.css), after css/styles.css: a completely different look.
    (cfg.css || []).forEach(f => document.write('<link rel="stylesheet" href="' + dir + f + '">'));
    // A team with its own install (home-screen app) names its manifest; else the root manifest.json.
    if (cfg.manifest) {
      const link = document.querySelector('link[rel="manifest"]');
      if (link) link.setAttribute('href', dir + cfg.manifest);
    }
    document.documentElement.setAttribute('data-team', cfg.id);
    T.load('data');
  };

  // Load one group of the team's files (config.files[stage]), in order.
  T.load = stage => ((PB.team.files || {})[stage] || []).forEach(f => write(dir + f));

  T.current = id;
  write(dir + 'team.js');
})(window.PB = window.PB || {});
