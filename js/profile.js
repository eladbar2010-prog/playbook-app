/* Player profile: { name, team }. The ONE place that stores and reads it.
 * Now: localStorage (key 'hcf.profile', shared by all teams; never a team's own keys).
 * Later: Firebase (anonymous auth + coach roster) behind the same API, so nothing else may read the
 * profile from storage directly. Runs before js/team.js: the profile decides which team opens.
 *
 *   PB.profile.getProfile()      → { name, team } or null (no profile → entry screen)
 *   PB.profile.setProfile(p)     → merges p into the profile, validates, saves, notifies
 *   PB.profile.clearProfile()    → log out (the teams' own progress keys stay)
 *   PB.profile.onChange(fn)      → fn(profile or null) after every change (also from another tab)
 *   PB.profile.teamForCode(code) → team id or null (codes in teams/index.js; case, spaces and dashes don't matter)
 *   PB.profile.validName(name)   → first name, 2–20 letters
 *   PB.profile.bootTeam()        → the team to load: the profile's; without one, ?team=<id> (only a
 *                                  preselection for the code screen) or the default team
 */
(function (PB) {
  'use strict';
  const T = PB.teams;
  const KEY = 'hcf.profile';
  const listeners = [];

  const clean = s => String(s == null ? '' : s).trim().replace(/\s+/g, ' ');
  const NAME = /^\p{L}[\p{L}\p{M}' .-]*$/u;
  const validName = n => { const s = clean(n); return s.length >= 2 && s.length <= 20 && NAME.test(s); };
  const validTeam = id => T.ids.indexOf(id) >= 0;

  function read() {
    try {
      const p = JSON.parse(localStorage.getItem(KEY));
      if (!p || !validName(p.name) || !validTeam(p.team)) return null;
      const out = { name: clean(p.name), team: p.team };
      if (p.lang) out.lang = p.lang;
      return out;
    } catch (e) { return null; }
  }
  function write(p) {
    try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
  }

  let current = read();
  const copy = p => (p ? Object.assign({}, p) : null);
  function emit() { listeners.forEach(fn => { try { fn(copy(current)); } catch (e) { console.error('[profile]', e); } }); }

  function getProfile() { return copy(current); }

  function setProfile(p) {
    const next = Object.assign({}, current || {}, p || {});
    next.name = clean(next.name);
    if (!validName(next.name)) throw new Error('profile: bad name');
    if (!validTeam(next.team)) throw new Error('profile: bad team');
    current = { name: next.name, team: next.team };
    if (next.lang) current.lang = next.lang; // the language picked on the entry screen (first visit of a team)
    write(current);
    emit();
    return copy(current);
  }

  function clearProfile() { current = null; write(null); emit(); }

  function onChange(fn) { listeners.push(fn); }

  function teamForCode(code) {
    const norm = s => String(s == null ? '' : s).replace(/[\s\-_]+/g, '').toUpperCase(); // "hcf jv" = "HCF-JV"
    const c = norm(code);
    const codes = T.codes || {};
    const k = c && Object.keys(codes).find(x => norm(x) === c);
    return k && validTeam(codes[k]) ? codes[k] : null;
  }

  // ?team=<id> only preselects the team on the code screen; it never opens a team by itself.
  const m = /[?&]team=([\w-]+)/.exec(location.search);
  const preselect = m && validTeam(m[1].toLowerCase()) ? m[1].toLowerCase() : null;
  const bootTeam = () => (current ? current.team : preselect || T.default);

  // Another tab logged in / out or changed the name.
  window.addEventListener('storage', e => { if (e.key === KEY) { current = read(); emit(); } });

  PB.profile = { getProfile, setProfile, clearProfile, onChange, teamForCode, validName, bootTeam, preselect };
})(window.PB = window.PB || {});
