/* SVG field renderer + animation.
 * Uses yard units directly in the viewBox: svgX = x, svgY = -y (downfield is up).
 * The field is never mirrored by RTL; its container is forced to dir="ltr".
 * Rest state is ALWAYS the pre-snap alignment with all paths drawn.
 * Views: 'full' (portrait phones: cropped to the players and paths) and 'box' (zoomed on the line).
 * Defense (the team's data/defense.js): faint letters in the full view, full circles in the box view.
 * Team-specific: field size and views (config.field), linemen (box view), the center (square body,
 * snaps the ball) and every color (theme CSS variables) come from the team config (PB.team).
 */
(function (PB) {
  'use strict';

  const TEAM = PB.team;
  const FIELD = TEAM.field;
  const VIEW = FIELD.view;          // the normal full view
  const AREA = FIELD.area;          // grass drawn beyond it, so a tall quiz field never shows empty bands
  const BOX = FIELD.box;            // the box view around the line
  const PORTRAIT = FIELD.portrait;  // portrait crop (never cuts a player/path)
  const SIDELINE = FIELD.sideline;
  const HASH = FIELD.hash;          // 0 / none = no hash marks
  const NUM_INSET = FIELD.numberInset || 2.2; // depth numbers, yards in from the sideline
  const OPTION_DASH = '0.7 0.45';   // option routes: both branches dashed
  const LINEMEN = TEAM.linemen || [];
  const CENTER = TEAM.center;       // drawn as a square; the snap starts from him
  const R0 = 1.05;                                                 // base player radius (yards)
  const R_MIN = 0.8;      // smallest player radius (yards) when neighbours are close
  const GAP_PX = 3;       // on-screen gap kept between two circles
  // Colors: the team's theme variables (set on <html> by js/team.js), read once.
  const colors = {};
  const C = name => {
    if (colors[name] === undefined) colors[name] = getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
    return colors[name];
  };
  const DASH = { motion: '0.8 0.55', fake: '0.05 0.5' };
  const PLAY_MS = 3000;   // post-snap phase
  const SNAP_MS = 400;    // short pause between motion and snap
  const HOLD_MS = 700;    // freeze on the final picture...
  const RETURN_MS = 450;  // ...then slide back to the pre-snap alignment
  const ZOOM_MS = 380;
  const BALL_SPOT = FIELD.ballSpot || { x: 0, y: -0.35 }; // where the ball sits before the snap

  const r2 = n => Math.round(n * 100) / 100;
  const SX = x => r2(x);
  const SY = y => r2(-y);
  const ease = u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  const isPortrait = () => window.matchMedia && window.matchMedia('(orientation: portrait)').matches;
  const tt = (k, p) => (PB.t ? PB.t(k, p) : k);

  // Position along a timed polyline at time u (0..1).
  function along(pts, u) {
    if (u <= pts[0].t) return pts[0];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (u <= b.t) return lerp(a, b, b.t > a.t ? (u - a.t) / (b.t - a.t) : 1);
    }
    return pts[pts.length - 1];
  }

  // ---- Static markup --------------------------------------------------------
  function fieldMarkup() {
    const w = VIEW.maxX - VIEW.minX, h = AREA.maxY - AREA.minY;
    let s = `<rect x="${VIEW.minX}" y="${-AREA.maxY}" width="${w}" height="${h}" fill="${C('field-bg')}"/>`;
    for (let y = AREA.minY; y < AREA.maxY; y += 5) { // 5-yard stripes
      const k = ((y / 5) % 2 + 2) % 2;
      s += `<rect x="${-SIDELINE}" y="${SY(y + 5)}" width="${2 * SIDELINE}" height="5" fill="${k ? C('field-stripe-2') : C('field-stripe-1')}"/>`;
    }
    for (let y = AREA.minY; y <= AREA.maxY; y += 5) { // yard lines + depth numbers
      if (y === 0) continue;
      s += `<line x1="${-SIDELINE}" x2="${SIDELINE}" y1="${SY(y)}" y2="${SY(y)}" stroke="${C('field-line')}" stroke-opacity=".8" stroke-width=".14"/>`;
      [-SIDELINE + NUM_INSET, SIDELINE - NUM_INSET].forEach(x => {
        s += `<text x="${x}" y="${SY(y)}" dy="-.35" text-anchor="middle" font-size="1.25" fill="${C('field-line')}" fill-opacity=".55" font-weight="700">${Math.abs(y)}</text>`;
      });
    }
    for (let y = AREA.minY; HASH && y <= AREA.maxY; y++) { // hash marks
      if (y % 5 === 0) continue;
      [-HASH, HASH].forEach(x => {
        s += `<line x1="${x - 0.35}" x2="${x + 0.35}" y1="${SY(y)}" y2="${SY(y)}" stroke="${C('field-line')}" stroke-opacity=".6" stroke-width=".12"/>`;
      });
    }
    [-SIDELINE, SIDELINE].forEach(x => { // sidelines
      s += `<line x1="${x}" x2="${x}" y1="${-AREA.maxY}" y2="${-AREA.minY}" stroke="${C('field-line')}" stroke-width=".35"/>`;
    });
    s += `<line x1="${-SIDELINE}" x2="${SIDELINE}" y1="0" y2="0" stroke="${C('los')}" stroke-width=".32"/>`; // LOS
    return s;
  }

  /* One path: polyline + arrowhead or block bar (T shape).
   * path = { kind, end: 'arrow'|'bar'|'none', pts: [{x,y}], holdAt? } in yards.
   * holdAt = index of a point where a short block bar is drawn (block-and-release).
   * ghost = faint circle at the end. */
  function pathMarkup(id, path, ghost) {
    // Option route: solid stem, then every branch dashed (path.pts = stem + the first branch, for the animation).
    if (path.branches) {
      return pathMarkup(id, { kind: path.kind, end: 'none', pts: path.pts.slice(0, path.stemEnd + 1) }, false) +
        path.branches.map(b => pathMarkup(id, { kind: path.kind, end: 'arrow', pts: b, dash: OPTION_DASH }, ghost)).join('');
    }
    const col = C('path-' + path.kind) || C('path-route');
    const pts = path.pts.map(p => ({ x: SX(p.x), y: SY(p.y) }));
    if (pts.length < 2) return '';
    const a = pts[pts.length - 2], b = pts[pts.length - 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len; // direction of the last segment
    const nx = -uy, ny = ux;                               // perpendicular

    let end = '';
    const line = pts.slice();
    if (path.end === 'arrow') {
      const L = 1.0, W = 0.55;
      const bx = b.x - ux * L, by = b.y - uy * L;
      line[line.length - 1] = { x: b.x - ux * L * 0.6, y: b.y - uy * L * 0.6 };
      end = `<polygon class="head" points="${r2(b.x)},${r2(b.y)} ${r2(bx + nx * W)},${r2(by + ny * W)} ${r2(bx - nx * W)},${r2(by - ny * W)}" fill="${col}"/>`;
    } else if (path.end === 'bar') {
      const H = 0.75;
      end = `<line class="stroke" x1="${r2(b.x + nx * H)}" y1="${r2(b.y + ny * H)}" x2="${r2(b.x - nx * H)}" y2="${r2(b.y - ny * H)}" stroke="${col}" stroke-width=".3" stroke-linecap="round"/>`;
    }
    if (path.holdAt) { // short block bar, then the route goes on
      const h = pts[path.holdAt], p0 = pts[path.holdAt - 1];
      const l2 = Math.hypot(h.x - p0.x, h.y - p0.y) || 1;
      const mx = -(h.y - p0.y) / l2 * 0.6, my = (h.x - p0.x) / l2 * 0.6;
      end += `<line class="stroke" x1="${r2(h.x + mx)}" y1="${r2(h.y + my)}" x2="${r2(h.x - mx)}" y2="${r2(h.y - my)}" stroke="${col}" stroke-width=".3" stroke-linecap="round"/>`;
    }
    if (ghost) end += `<circle class="ghost" cx="${r2(b.x)}" cy="${r2(b.y)}" r=".95" fill="none" stroke="${col}" stroke-opacity=".45" stroke-width=".12" stroke-dasharray=".3 .25"/>`;
    const dashes = path.dash || DASH[path.kind];
    const dash = dashes ? ` stroke-dasharray="${dashes}"` : '';
    const coords = line.map(p => `${r2(p.x)},${r2(p.y)}`).join(' ');
    return `<g class="path ${path.kind}" data-for="${id}">` +
      `<polyline class="stroke" points="${coords}" fill="none" stroke="${col}" stroke-width=".26" stroke-linecap="round" stroke-linejoin="round"${dash}/>` +
      end + '</g>';
  }

  function playerMarkup(p) {
    const body = p.id === CENTER
      ? `<rect class="body" x="${-R0}" y="${-R0}" width="${2 * R0}" height="${2 * R0}" rx=".15"/>`
      : `<circle class="body" r="${R0}"/>`;
    return `<g class="pl ${p.group}" data-pid="${p.id}">` +
      '<circle class="hit" r="2.1" fill="#000" fill-opacity="0"/>' +
      `<circle class="ring" r="${R0 + 0.7}" fill="none" stroke="${C('ring')}" stroke-width=".35"/>` +
      body +
      `<text class="lbl" dy=".37em" text-anchor="middle" font-size="${p.id.length > 1 ? 0.78 : 1.15}">${p.id}</text></g>`;
  }

  // Defender body (under the players); his letter is drawn on the top layer (defLabelMarkup).
  function defenderMarkup(d) {
    return `<g class="df ${d.kind}" data-did="${d.id}" transform="translate(${SX(d.x)} ${SY(d.y)})">` +
      `<circle class="body" r="${R0}"/></g>`;
  }
  // Defender letters: above every path, player, ring and quiz marker, so a defender is never hidden.
  // d.label: the letter shown, when two defenders share one (two C's); else the id.
  function defLabelMarkup(d) {
    const lbl = d.label || d.id;
    return `<g class="df dlt ${d.kind}" data-dlt="${d.id}" transform="translate(${SX(d.x)} ${SY(d.y)})">` +
      `<text class="lbl" dy=".37em" text-anchor="middle" font-size="${lbl.length > 1 ? 0.78 : 1.15}">${lbl}</text></g>`;
  }

  // Zone defense: a soft shaded oval per zone (play.zones), under the defenders.
  function zonesMarkup(play) {
    return (play.zones || []).map(z =>
      `<ellipse class="zone" data-zone="${z.id}" cx="${SX(z.x)}" cy="${SY(z.y)}" rx="${r2(z.rx)}" ry="${r2(z.ry)}"/>`).join('');
  }
  // Arrowhead at the end of a defender's path (path.end = 'arrow').
  function defArrow(id, pts) {
    const b = pts[pts.length - 1], a = pts[pts.length - 2] || b;
    const deg = r2(Math.atan2(SY(b.y) - SY(a.y), SX(b.x) - SX(a.x)) * 180 / Math.PI);
    return `<polygon class="dhead" data-dfor="${id}" points="0.5,0 -0.6,0.55 -0.6,-0.55" transform="translate(${SX(b.x)} ${SY(b.y)}) rotate(${deg})"/>`;
  }
  // Defenders' movement (play.defPaths): thin dashed line, shown for the focused defender.
  function defPathsMarkup(play) {
    return Object.keys(play.defPaths || {}).map(id => {
      const pts = play.defPaths[id].pts.map(p => `${SX(p.x)},${SY(p.y)}`).join(' ');
      const line = `<polyline class="dpath" data-dfor="${id}" points="${pts}" fill="none"/>`;
      return play.defPaths[id].end === 'arrow' ? line + defArrow(id, play.defPaths[id].pts) : line;
    }).join('');
  }

  // Defenders left alone on purpose: small × and a note (shown in the box view).
  function unblockedMarkup(play) {
    return (play.unblocked || []).map(u => {
      const d = play.defense[u.id];
      return `<g class="unbl${u.read ? ' read' : ''}" data-uid="${u.id}" transform="translate(${SX(d.x)} ${SY(d.y)})">` +
        `<path d="M1.1 -1.9 l.9 .9 M2 -1.9 l-.9 .9" stroke="${C('target-then')}" stroke-width=".28" stroke-linecap="round"/>` +
        `<text y="2.4" text-anchor="middle" font-size=".8">${tt(u.note)}</text></g>`;
    }).join('');
  }

  // Free-standing marker (used by the quiz overlays).
  function markerMarkup(x, y, cls, label, r) {
    return `<g class="mk ${cls || ''}" transform="translate(${SX(x)} ${SY(y)})">` +
      `<circle class="mk-body" r="${r || R0}"/>` +
      (label ? `<text class="lbl" dy=".37em" text-anchor="middle" font-size="${r2((r || R0) * (label.length > 1 ? 0.74 : 1.1))}">${label}</text>` : '') +
      '</g>';
  }

  // Portrait: crop to the widest player + 3 yd, ~12 deep and ~8 back, but never cut a player or a path.
  function cropView(play) {
    const xs = [], ys = [];
    const add = p => { xs.push(p.x); ys.push(p.y); };
    play.order.forEach(id => { const p = play.players[id]; add({ x: p.x0, y: p.y0 }); add(p); });
    Object.values(play.paths).forEach(path => path.pts.forEach(add));
    if (play.motion) play.motion.pts.forEach(add);
    if (play.defense) Object.values(play.defense).forEach(d => xs.push(d.x));
    const minX = Math.max(VIEW.minX, Math.min(-8, Math.min.apply(null, xs) - PORTRAIT.side));
    const maxX = Math.min(VIEW.maxX, Math.max(8, Math.max.apply(null, xs) + PORTRAIT.side));
    const minY = Math.max(VIEW.minY, Math.min(-PORTRAIT.back, Math.min.apply(null, ys) - 1.5));
    const maxY = Math.min(VIEW.maxY, Math.max(PORTRAIT.deep, Math.max.apply(null, ys) + 1.5));
    return { minX, maxX, minY, maxY };
  }

  // ---- Field component ---------------------------------------------------------
  class Field {
    /* opts.onTap(playerId|null): tap on a player / background (opts.tapDefense: defenders too).
     * opts.onPoint(x, y): tap anywhere, in yards (takes priority over onTap). */
    constructor(el, opts) {
      opts = opts || {};
      this.el = el;
      this.onTap = opts.onTap || null;
      this.onPoint = opts.onPoint || null;
      this.data = null;
      this.raf = 0;
      this.zoomRaf = 0;
      el.setAttribute('dir', 'ltr');
      el.addEventListener('click', e => {
        if (!this.data) return;
        if (this.onPoint) {
          const p = this.toYards(e.clientX, e.clientY);
          if (p) this.onPoint(p.x, p.y);
          return;
        }
        if (!this.onTap) return;
        const g = e.target.closest ? e.target.closest('[data-pid]') : null;
        // Teams that pick defenders as "my position" (config field.tapDefense) can tap them too.
        const dg = !g && (FIELD.tapDefense || opts.tapDefense) && e.target.closest ? e.target.closest('[data-did]') : null;
        this.onTap(g ? g.getAttribute('data-pid') : dg ? dg.getAttribute('data-did') : null);
      });
      // Turning the phone: new crop + player sizes. A removed field unhooks itself.
      this.onResize = () => {
        if (!this.el.isConnected) { window.removeEventListener('resize', this.onResize); return; }
        if (!this.data) return;
        if (!this.zoomRaf) this.setViewBox(this.target());
        this.applySizes();
      };
      window.addEventListener('resize', this.onResize);
    }

    /* opts: { showPaths (true), focus: id, hide: id, only: id (paths of one player only), ghosts (true),
     *         view: 'full'|'box', defense: 'auto'|'full'|'off', minPx: smallest player size on screen (28),
     *         strictMin: minPx for everyone, close players are nudged apart (spot quiz), frame: fixed yard range,
     *         targets: ring the focused player's block target (true), fill: use the whole field box } */
    render(play, opts) {
      opts = Object.assign({ showPaths: true, ghosts: true, view: 'full', defense: 'auto', minPx: FIELD.minPx || 28, targets: true }, opts);
      this.stop();
      this.data = play;
      this.opts = opts;
      const hide = opts.hide || null;
      const ids = play.order.filter(id => id !== hide);
      let s = `<svg class="field-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">`;
      s += fieldMarkup();
      s += '<g class="defense">' + zonesMarkup(play) + defPathsMarkup(play) + (play.defOrder || []).map(id => defenderMarkup(play.defense[id])).join('') +
        unblockedMarkup(play) + '</g>';
      s += '<g class="targets"></g>';
      if (opts.showPaths) {
        const show = id => id !== hide && (!opts.only || id === opts.only);
        s += '<g class="paths">';
        if (play.motion && show(play.motion.player)) s += pathMarkup(play.motion.player, play.motion, false);
        ids.forEach(id => { if (play.paths[id] && show(id)) s += pathMarkup(id, play.paths[id], opts.ghosts); });
        s += '</g>';
      }
      s += '<g class="players">' + ids.map(id => playerMarkup(play.players[id])).join('') + '</g>';
      s += `<ellipse class="ball" rx=".5" ry=".32" fill="${C('ball')}" stroke="${C('ball-stroke')}" stroke-width=".08"/>`;
      s += '<g class="overlay"></g>';
      s += '<g class="def-top">' + (play.defOrder || []).map(id => defLabelMarkup(play.defense[id])).join('') + '</g></svg>';
      this.el.innerHTML = s;

      this.svg = this.el.querySelector('svg');
      this.overlayG = this.el.querySelector('.overlay');
      this.targetG = this.el.querySelector('.targets');
      this.nodes = {};
      this.el.querySelectorAll('[data-pid]').forEach(n => { this.nodes[n.getAttribute('data-pid')] = n; });
      this.defNodes = {};
      this.el.querySelectorAll('[data-did]').forEach(n => { this.defNodes[n.getAttribute('data-did')] = n; });
      this.defLbls = {};
      this.el.querySelectorAll('[data-dlt]').forEach(n => { this.defLbls[n.getAttribute('data-dlt')] = n; });
      this.unblNodes = Array.from(this.el.querySelectorAll('[data-uid]'));
      this.zoneNodes = Array.from(this.el.querySelectorAll('[data-zone], [data-dfor]'));
      this.pathNodes = Array.from(this.el.querySelectorAll('.path'));
      this.ballNode = this.el.querySelector('.ball');
      this.ids = ids;
      this.layoutIds = play.order.slice(); // a hidden player (spot quiz) still holds his place in the layout
      this._tg = null;     // last drawTargets() call, redrawn after a re-layout
      this.offs = {};      // display-only nudges of the players (pre-snap), in yards
      this.dpos = {};      // display positions of the defenders
      this.radius = {};    // drawn radius of each player / defender
      this.spacing = spacingOf(play, this.layoutIds);
      this.setView(opts.view, false);
      this.setFocus(opts.focus || null);
      this.placeAt('pre', 0);
    }

    fullView() { return isPortrait() && this.data ? cropView(this.data) : VIEW; }

    /* The view to show. opts.fill: the field box is sized by the page (quiz), so show more depth
     * instead of leaving empty bands above and below (deeper first, then further back). */
    target() {
      // opts.frame: a fixed yard range (the 4 pictures of one question share it).
      const v = Object.assign({}, this.viewName === 'box' ? BOX : this.opts.frame || this.fullView());
      if (this.svg) this.svg.style.height = '';
      if (!this.opts.fill) return v;
      const r = this.el.getBoundingClientRect();
      if (!r.width || !r.height) return v;
      let extra = (v.maxX - v.minX) * r.height / r.width - (v.maxY - v.minY);
      if (extra <= 0) return v;
      // Grow 60% downfield / 40% behind, each side only as far as the drawn grass goes.
      const upRoom = AREA.maxY - v.maxY, downRoom = v.minY - AREA.minY;
      let up = Math.min(upRoom, extra * 0.6);
      const down = Math.min(downRoom, extra - up);
      up = Math.min(upRoom, extra - down);
      v.maxY += up; v.minY -= down; extra -= up + down;
      // Still room left (a wide formation on a tall phone): keep the field right under the question.
      if (extra > 0.5) this.svg.style.height = r2(r.width * (v.maxY - v.minY) / (v.maxX - v.minX)) + 'px';
      return v;
    }

    /* 'full' | 'box'. animate = smooth zoom. */
    setView(name, animate) {
      if (!this.svg) return;
      this.viewName = name === 'box' ? 'box' : 'full';
      // config field.defenseFull: the team always shows the defense as circles (not faint letters).
      const full = this.opts.defense === 'full' || this.viewName === 'box' || (this.opts.defense === 'auto' && FIELD.defenseFull);
      const mode = this.opts.defense === 'off' ? 'off' : full ? 'full' : 'faint';
      this.svg.setAttribute('class', `field-svg view-${this.viewName} def-${mode}`);
      this.el.classList.toggle('fill', !!this.opts.fill);
      const to = this.target();
      if (this.zoomRaf) cancelAnimationFrame(this.zoomRaf);
      this.zoomRaf = 0;
      if (!animate || !this.vb) { this.setViewBox(to); this.applySizes(); return; }
      const from = Object.assign({}, this.vb), start = performance.now();
      const step = now => {
        const k = ease(Math.min(1, (now - start) / ZOOM_MS));
        const v = {};
        Object.keys(to).forEach(key => { v[key] = from[key] + (to[key] - from[key]) * k; });
        this.setViewBox(v);
        if (k < 1) this.zoomRaf = requestAnimationFrame(step);
        else { this.zoomRaf = 0; this.applySizes(); }
      };
      this.zoomRaf = requestAnimationFrame(step);
    }

    setViewBox(v) {
      this.vb = { minX: v.minX, maxX: v.maxX, minY: v.minY, maxY: v.maxY };
      const w = v.maxX - v.minX, h = v.maxY - v.minY;
      this.svg.setAttribute('viewBox', `${r2(v.minX)} ${r2(-v.maxY)} ${r2(w)} ${r2(h)}`);
      this.svg.style.aspectRatio = `${r2(w)} / ${r2(h)}`;
    }

    /* Players never smaller than opts.minPx on screen, unless the next player is too close
     * (the line is 2 yards apart: those stay as big as the spacing allows). */
    applySizes() {
      if (!this.svg || !this.vb) return;
      const px = this.svg.getBoundingClientRect().width;
      if (!px) return;
      const ppy = Math.min(px / (this.vb.maxX - this.vb.minX), this.svg.getBoundingClientRect().height / (this.vb.maxY - this.vb.minY) || Infinity);
      const want = Math.max(R0, (this.opts.minPx || 0) / 2 / ppy);
      const gap = GAP_PX / ppy;
      const size = (node, id, r) => {
        const body = node.querySelector('.body');
        if (body && body.tagName === 'rect') {
          ['x', 'y'].forEach(a => body.setAttribute(a, r2(-r)));
          body.setAttribute('width', r2(2 * r)); body.setAttribute('height', r2(2 * r));
        } else if (body) body.setAttribute('r', r2(r));
        const ring = node.querySelector('.ring');
        if (ring) ring.setAttribute('r', r2(r + 0.7));
        const hit = node.querySelector('.hit');
        if (hit) hit.setAttribute('r', r2(Math.max(2.1, r + 0.5)));
        const lbl = node.querySelector('.lbl');
        if (lbl) lbl.setAttribute('font-size', r2(r * (id.length > 1 ? 0.74 : 1.1)));
      };
      // Offense: as big as wanted, but a close neighbour (the 2-yd line spacing) caps it, never below R_MIN.
      const rad = {};
      // opts.strictMin: every player gets the full minimum size; the layout nudges them apart instead.
      this.layoutIds.forEach(id => { rad[id] = this.opts.strictMin ? want : Math.min(want, Math.max(R_MIN, (this.spacing[id] || 9) / 2 - gap / 2)); });
      const defR = Math.min(want, 1.6);
      // Faint defense (full view): only the letter shows, so it needs less room than a circle.
      const defHit = this.svg.classList.contains('def-full') ? defR : defR * 0.6;
      this.radius = rad;
      this.defR = defR;
      this.layout(rad, defHit, gap);
      Object.keys(this.nodes).forEach(id => size(this.nodes[id], id, rad[id]));
      Object.keys(this.defNodes).forEach(id => size(this.defNodes[id], id, defR));
      Object.keys(this.defLbls).forEach(id => size(this.defLbls[id], this.data.defense[id].label || id, defR));
      const tr = p => `translate(${SX(p.x)} ${SY(p.y)})`;
      Object.keys(this.defNodes).forEach(id => this.defNodes[id].setAttribute('transform', tr(this.dpos[id])));
      Object.keys(this.defLbls).forEach(id => this.defLbls[id].setAttribute('transform', tr(this.dpos[id])));
      this.unblNodes.forEach(n => n.setAttribute('transform', tr(this.dpos[n.getAttribute('data-uid')])));
      if (!this.raf) this.placeAt('pre', 0);
      if (this._tg) this.drawTargets.apply(this, this._tg);
    }

    /* Display-only layout (the play data never changes):
     *   offensive circles keep a small gap between them; if the smallest circle size still overlaps,
     *   they are pushed apart a little (linemen move less than the others);
     *   a defender that would sit on an offensive player is pushed up / outward, defenders apart. */
    layout(rad, defHit, gap) {
      const P = this.data.players, ids = this.layoutIds;
      const pos = {};
      ids.forEach(id => { pos[id] = { x: P[id].x0, y: P[id].y0 }; });
      const w = id => (Field.isLine(id) ? 0.25 : 1);
      const apart = (a, b, need, wa, wb) => { // push a and b to distance `need`; false if already there
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= need - 1e-3) return false;
        // Side by side (the line): spread sideways only, so a line stays a line.
        if (Math.abs(dy) < 0.6) {
          const sx = dx >= 0 ? 1 : -1, k = (Math.sqrt(need * need - dy * dy) - Math.abs(dx)) / (wa + wb);
          a.x -= sx * k * wa; b.x += sx * k * wb;
          return true;
        }
        if (d < 1e-3) { dx = 1; dy = 0; d = 1; } else { dx /= d; dy /= d; }
        const k = (need - Math.min(d, need)) / (wa + wb);
        a.x -= dx * k * wa; a.y -= dy * k * wa; b.x += dx * k * wb; b.y += dy * k * wb;
        return true;
      };
      for (let it = 0; it < 40; it++) {
        let moved = false;
        for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
          const a = ids[i], b = ids[j];
          if (apart(pos[a], pos[b], rad[a] + rad[b] + gap, w(a), w(b))) moved = true;
        }
        if (!moved) break;
      }
      this.offs = {};
      ids.forEach(id => { this.offs[id] = { x: pos[id].x - P[id].x0, y: pos[id].y - P[id].y0 }; });

      const defs = this.data.defOrder || [];
      const dp = {};
      defs.forEach(id => { const d = this.data.defense[id]; dp[id] = { x: d.x, y: d.y }; });
      for (let it = 0; it < 40; it++) {
        let moved = false;
        defs.forEach(did => {
          const d = dp[did];
          ids.forEach(id => {
            const o = pos[id], need = defHit + rad[id] + gap;
            let dx = d.x - o.x, dy = d.y - o.y;
            const dd = Math.hypot(dx, dy);
            if (dd >= need - 1e-3) return;
            // Away from the player, and always a bit upfield (the defense side of the ball).
            dx = dd < 1e-3 ? 0 : dx / dd; dy = dd < 1e-3 ? 1 : dy / dd;
            if (dy < 0.5) dy = 0.5;
            const n = Math.hypot(dx, dy);
            const step = need - dd;
            d.x += dx / n * step; d.y += dy / n * step;
            moved = true;
          });
        });
        for (let i = 0; i < defs.length; i++) for (let j = i + 1; j < defs.length; j++) {
          if (apart(dp[defs[i]], dp[defs[j]], 2 * defHit + gap, 1, 1)) moved = true;
        }
        if (!moved) break;
      }
      this.dpos = dp;
    }

    // Where a player / defender is drawn before the snap (after the display nudges).
    shownAt(id) {
      const p = this.data.players[id], o = this.offs[id] || { x: 0, y: 0 };
      return { x: p.x0 + o.x, y: p.y0 + o.y };
    }
    defPos(id) { return this.dpos[id] || this.data.defense[id]; }
    defRadius() { return this.defR || R0; }

    // Highlight one player + his paths; dim everyone else. null = clear. Rings his block target.
    setFocus(id) {
      if (!this.data) return;
      const on = !!(id && this.data.players[id]);
      // A defender as "my position": highlight him, his zone and his movement.
      const def = !on && !!(id && this.data.defense && this.data.defense[id]);
      if (def || this.focusDef) {
        [this.defNodes, this.defLbls].forEach(m => Object.keys(m).forEach(did => m[did].classList.toggle('hl', def && did === id)));
        this.zoneNodes.forEach(n => n.classList.toggle('hl', def && (n.getAttribute('data-zone') || n.getAttribute('data-dfor')) === id));
        this.svg.classList.toggle('focus-def', def);
        this.focusDef = def ? id : null;
      }
      Object.keys(this.nodes).forEach(pid => {
        this.nodes[pid].classList.toggle('hl', on && pid === id);
        this.nodes[pid].classList.toggle('dim', on && pid !== id);
      });
      this.pathNodes.forEach(n => {
        const mine = n.getAttribute('data-for') === id;
        n.classList.toggle('hl', on && mine);
        n.classList.toggle('dim', on && !mine);
      });
      this.focusId = on ? id : null;
      this.drawTargets(this.opts.targets !== false && on ? id : null);
    }

    /* Red ring on the defender `id` blocks (+ the linebacker he climbs to, marked "then"),
     * dashed line from the player to him. ids: override { target, then } (quiz reveal). */
    drawTargets(id, override) {
      if (!this.targetG) return;
      this.targetG.innerHTML = '';
      this._tg = [id, override];
      const a = override || (id && this.data.assign[id]);
      if (!a || !a.target || !this.data.defense[a.target]) return;
      const p = this.data.players[id], d1 = this.defPos(a.target), d2 = a.then && this.defPos(a.then);
      const from = p ? this.shownAt(id) : null;
      let s = '';
      if (from) s += `<line class="tg-line" x1="${SX(from.x)}" y1="${SY(from.y)}" x2="${SX(d1.x)}" y2="${SY(d1.y)}"/>`;
      s += `<circle class="tg-ring" cx="${SX(d1.x)}" cy="${SY(d1.y)}" r="1.9"/>`;
      if (d2) {
        s += `<line class="tg-line" x1="${SX(d1.x)}" y1="${SY(d1.y)}" x2="${SX(d2.x)}" y2="${SY(d2.y)}"/>` +
          `<circle class="tg-ring then" cx="${SX(d2.x)}" cy="${SY(d2.y)}" r="1.9"/>` +
          `<text class="tg-then" x="${SX(d2.x + 2.2)}" y="${SY(d2.y + 1.2)}" font-size="1">${tt('box.then')}</text>`;
      }
      this.targetG.innerHTML = s;
    }

    // Defender nearest to a point (quiz taps), within maxD yards.
    defenderAt(x, y, maxD) {
      let best = null, bd = maxD || 2.5;
      Object.values(this.data.defense || {}).forEach(d0 => {
        const d = this.defPos(d0.id), v = Math.hypot(d.x - x, d.y - y);
        if (v <= bd) { bd = v; best = d0.id; }
      });
      return best;
    }

    // Player position in a phase: 'pre', 'motion', 'play' (after the snap), 'return' (back to pre).
    posAt(id, phase, u) {
      const d = this.data, p = d.players[id];
      const pre = { x: p.x0, y: p.y0 };
      if (phase === 'pre') return pre;
      if (phase === 'motion') return d.motion && d.motion.player === id ? along(d.motion.pts, u) : pre;
      if (phase === 'return') return lerp(this.posAt(id, 'play', 1), pre, u);
      const path = d.paths[id];
      return path ? along(path.pts, u) : { x: p.x, y: p.y };
    }

    /* Ball: on the spot, snapped to the QB, then carried by whoever holds it.
     * Keyframes { t, who, t0? }: the ball flies from the previous holder between t0 and t
     * (the snap always flies from the center). */
    ballAt(phase, u) {
      const kf = this.data.ball;
      if (phase === 'return') return lerp(this.ballAt('play', 1), BALL_SPOT, u);
      if (phase !== 'play' || !kf) return BALL_SPOT;
      const at = who => {
        if (who === CENTER) return BALL_SPOT;
        const p = this.posAt(who, 'play', u);
        return { x: p.x + 0.8, y: p.y + 0.2 };
      };
      let i = 0;
      while (i + 1 < kf.length && kf[i + 1].t <= u) i++;
      const cur = kf[i], nxt = kf[i + 1];
      if (nxt) {
        const t0 = nxt.t0 !== undefined ? nxt.t0 : cur.who === CENTER ? cur.t : null;
        if (t0 !== null && u >= t0) return lerp(at(cur.who), at(nxt.who), (u - t0) / (nxt.t - t0));
      }
      return at(cur.who);
    }

    placeAt(phase, u) {
      const m = this.data.motion;
      Object.keys(this.nodes).forEach(id => {
        const q = this.posAt(id, phase, u), p = { x: q.x, y: q.y }, o = this.offs[id]; // copy: never move path data
        // The display nudge belongs to the pre-snap picture: it fades out once he moves.
        const k = !o ? 0 : phase === 'pre' ? 1 : phase === 'motion' ? (m && m.player === id ? 1 - u : 1)
          : phase === 'play' ? Math.max(0, 1 - u * 4) : u;
        if (k) { p.x += o.x * k; p.y += o.y * k; }
        this.nodes[id].setAttribute('transform', `translate(${SX(p.x)} ${SY(p.y)})`);
      });
      if (this.data.defPaths) this.placeDefense(phase, u);
      const b = this.ballAt(phase, u);
      this.ballNode.setAttribute('cx', SX(b.x));
      this.ballNode.setAttribute('cy', SY(b.y));
    }

    // Defenders who move (play.defPaths): from their drawn spot along their path after the snap.
    placeDefense(phase, u) {
      Object.keys(this.data.defPaths).forEach(id => {
        const pre = this.defPos(id), pts = this.data.defPaths[id].pts;
        const p = phase === 'play' ? along(pts, u) : phase === 'return' ? lerp(along(pts, 1), pre, u) : pre;
        const tr = `translate(${SX(p.x)} ${SY(p.y)})`;
        if (this.defNodes[id]) this.defNodes[id].setAttribute('transform', tr);
        if (this.defLbls[id]) this.defLbls[id].setAttribute('transform', tr);
      });
    }

    // Motion (if any) -> snap pause -> ~3 s of play -> short hold -> back to the pre-snap picture.
    animate(onDone) {
      if (!this.data) return;
      this.stop();
      const m = this.data.motion;
      const t1 = m ? m.duration * 1000 : 0;
      const t2 = t1 + SNAP_MS, t3 = t2 + PLAY_MS, t4 = t3 + HOLD_MS, t5 = t4 + RETURN_MS;
      const start = performance.now();
      const step = now => {
        const el = now - start;
        if (el < t1) this.placeAt('motion', ease(el / t1));
        else if (el < t2) this.placeAt('motion', 1);
        else if (el < t3) this.placeAt('play', (el - t2) / PLAY_MS);
        else if (el < t4) this.placeAt('play', 1);
        else if (el < t5) this.placeAt('return', ease((el - t4) / RETURN_MS));
        else { this.placeAt('pre', 0); this.raf = 0; if (onDone) onDone(); return; }
        this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    }

    stop() {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (this.data && this.nodes) this.placeAt('pre', 0); // rest state = pre-snap picture
    }

    // ---- Quiz helpers ----
    // Screen point -> yards (null if not rendered).
    toYards(clientX, clientY) {
      const m = this.svg && this.svg.getScreenCTM();
      if (!m) return null;
      const p = this.svg.createSVGPoint();
      p.x = clientX; p.y = clientY;
      const r = p.matrixTransform(m.inverse());
      return { x: r.x, y: -r.y };
    }
    addOverlay(markup) { if (this.overlayG) this.overlayG.insertAdjacentHTML('beforeend', markup); }
    clearOverlay() { if (this.overlayG) this.overlayG.innerHTML = ''; }
  }

  // Distance from each player to the nearest other player (pre-snap): limits how big he can be drawn.
  function spacingOf(play, ids) {
    const out = {};
    ids.forEach(a => {
      const A = play.players[a];
      let m = Infinity;
      ids.forEach(b => { if (b !== a) { const B = play.players[b]; m = Math.min(m, Math.hypot(A.x0 - B.x0, A.y0 - B.y0)); } });
      out[a] = m;
    });
    return out;
  }

  // Markup builders for overlays (wrap in a class to restyle with CSS).
  Field.pathMarkup = (pts, kind, end, cls) => `<g class="${cls || ''}">${pathMarkup('ov', { kind, end, pts }, false)}</g>`;
  Field.markerMarkup = markerMarkup;
  Field.lineMarkup = (a, b, cls) => `<line class="${cls || ''}" x1="${SX(a.x)}" y1="${SY(a.y)}" x2="${SX(b.x)}" y2="${SY(b.y)}"/>`;
  Field.cropView = cropView;
  // Field.ringMarkup: hollow ring (quiz taps), the letter under it stays readable.
  Field.ringMarkup = (x, y, cls, r) => `<circle class="mk-ring ${cls || ''}" cx="${SX(x)}" cy="${SY(y)}" r="${r2(r)}"/>`;
  Field.isLine = id => LINEMEN.includes(id);

  PB.Field = Field;
})(window.PB = window.PB || {});
