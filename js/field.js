/* SVG field renderer + animation.
 * Uses yard units directly in the viewBox: svgX = x, svgY = -y (downfield is up).
 * The field is never mirrored by RTL; its container is forced to dir="ltr".
 * Rest state is ALWAYS the pre-snap alignment with all paths drawn.
 */
(function (PB) {
  'use strict';

  const VIEW = { minX: -27, maxX: 27, minY: -10.5, maxY: 16.5 }; // ~10 yds behind, ~16 downfield
  const SIDELINE = 26.67;
  const HASH = 3.08;
  const COLORS = { route: '#ffffff', block: '#ffffff', carry: '#ff3b30', fake: '#c9d3e0', motion: '#ffd60a' };
  const DASH = { motion: '0.8 0.55', fake: '0.05 0.5' };
  const PLAY_MS = 3000;   // post-snap phase
  const SNAP_MS = 400;    // short pause between motion and snap
  const HOLD_MS = 700;    // freeze on the final picture...
  const RETURN_MS = 450;  // ...then slide back to the pre-snap alignment
  const BALL_SPOT = { x: 0, y: -0.35 };

  const r2 = n => Math.round(n * 100) / 100;
  const SX = x => r2(x);
  const SY = y => r2(-y);
  const ease = u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
  const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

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
    const w = VIEW.maxX - VIEW.minX, h = VIEW.maxY - VIEW.minY;
    let s = `<rect x="${VIEW.minX}" y="${-VIEW.maxY}" width="${w}" height="${h}" fill="#1c6630"/>`;
    for (let y = -15; y < 20; y += 5) { // 5-yard stripes
      const k = ((y / 5) % 2 + 2) % 2;
      s += `<rect x="${-SIDELINE}" y="${SY(y + 5)}" width="${2 * SIDELINE}" height="5" fill="${k ? '#2c8a3e' : '#309545'}"/>`;
    }
    for (let y = -10; y <= 15; y += 5) { // yard lines + depth numbers
      if (y === 0) continue;
      s += `<line x1="${-SIDELINE}" x2="${SIDELINE}" y1="${SY(y)}" y2="${SY(y)}" stroke="#fff" stroke-opacity=".8" stroke-width=".14"/>`;
      [-SIDELINE + 2.2, SIDELINE - 2.2].forEach(x => {
        s += `<text x="${x}" y="${SY(y)}" dy="-.35" text-anchor="middle" font-size="1.25" fill="#fff" fill-opacity=".55" font-weight="700">${Math.abs(y)}</text>`;
      });
    }
    for (let y = -10; y <= 16; y++) { // hash marks
      if (y % 5 === 0) continue;
      [-HASH, HASH].forEach(x => {
        s += `<line x1="${x - 0.35}" x2="${x + 0.35}" y1="${SY(y)}" y2="${SY(y)}" stroke="#fff" stroke-opacity=".6" stroke-width=".12"/>`;
      });
    }
    [-SIDELINE, SIDELINE].forEach(x => { // sidelines
      s += `<line x1="${x}" x2="${x}" y1="${-VIEW.maxY}" y2="${-VIEW.minY}" stroke="#fff" stroke-width=".35"/>`;
    });
    s += `<line x1="${-SIDELINE}" x2="${SIDELINE}" y1="0" y2="0" stroke="#2f7bff" stroke-width=".32"/>`; // LOS
    return s;
  }

  /* One path: polyline + arrowhead or block bar (T shape).
   * path = { kind, end: 'arrow'|'bar'|'none', pts: [{x,y}] } in yards. ghost = faint circle at the end. */
  function pathMarkup(id, path, ghost) {
    const col = COLORS[path.kind] || '#fff';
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
    if (ghost) end += `<circle class="ghost" cx="${r2(b.x)}" cy="${r2(b.y)}" r=".95" fill="none" stroke="${col}" stroke-opacity=".45" stroke-width=".12" stroke-dasharray=".3 .25"/>`;
    const dash = DASH[path.kind] ? ` stroke-dasharray="${DASH[path.kind]}"` : '';
    const coords = line.map(p => `${r2(p.x)},${r2(p.y)}`).join(' ');
    return `<g class="path ${path.kind}" data-for="${id}">` +
      `<polyline class="stroke" points="${coords}" fill="none" stroke="${col}" stroke-width=".26" stroke-linecap="round" stroke-linejoin="round"${dash}/>` +
      end + '</g>';
  }

  function playerMarkup(p) {
    const fs = p.id.length > 1 ? 0.78 : 1.15;
    const body = p.id === 'C'
      ? '<rect class="body" x="-1" y="-1" width="2" height="2" rx=".15"/>'
      : '<circle class="body" r="1.05"/>';
    return `<g class="pl ${p.group}" data-pid="${p.id}">` +
      '<circle class="hit" r="2.1" fill="#000" fill-opacity="0"/>' +
      '<circle class="ring" r="1.75" fill="none" stroke="#ffd60a" stroke-width=".35"/>' +
      body +
      `<text class="lbl" dy=".37em" text-anchor="middle" font-size="${fs}">${p.id}</text></g>`;
  }

  // Free-standing marker (used by the quiz overlays).
  function markerMarkup(x, y, cls, label, r) {
    return `<g class="mk ${cls || ''}" transform="translate(${SX(x)} ${SY(y)})">` +
      `<circle class="mk-body" r="${r || 1.05}"/>` +
      (label ? `<text class="lbl" dy=".37em" text-anchor="middle" font-size="${label.length > 1 ? 0.78 : 1.15}">${label}</text>` : '') +
      '</g>';
  }

  // ---- Field component ---------------------------------------------------------
  class Field {
    /* opts.onTap(playerId|null): tap on a player / background.
     * opts.onPoint(x, y): tap anywhere, in yards (takes priority over onTap). */
    constructor(el, opts) {
      opts = opts || {};
      this.el = el;
      this.onTap = opts.onTap || null;
      this.onPoint = opts.onPoint || null;
      this.data = null;
      this.raf = 0;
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
        this.onTap(g ? g.getAttribute('data-pid') : null);
      });
    }

    /* opts: { showPaths: bool (default true), focus: player id, hide: player id, ghosts: bool (default true) } */
    render(play, opts) {
      opts = opts || {};
      this.stop();
      this.data = play;
      const hide = opts.hide || null;
      const ids = play.order.filter(id => id !== hide);
      const w = VIEW.maxX - VIEW.minX, h = VIEW.maxY - VIEW.minY;
      let s = `<svg class="field-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.minX} ${-VIEW.maxY} ${w} ${h}" preserveAspectRatio="xMidYMid meet">`;
      s += fieldMarkup();
      if (opts.showPaths !== false) {
        const ghosts = opts.ghosts !== false;
        s += '<g class="paths">';
        if (play.motion && play.motion.player !== hide) s += pathMarkup(play.motion.player, play.motion, false);
        ids.forEach(id => { if (play.paths[id]) s += pathMarkup(id, play.paths[id], ghosts); });
        s += '</g>';
      }
      s += '<g class="players">' + ids.map(id => playerMarkup(play.players[id])).join('') + '</g>';
      s += '<ellipse class="ball" rx=".5" ry=".32" fill="#8a4b1c" stroke="#fff" stroke-width=".08"/>';
      s += '<g class="overlay"></g></svg>';
      this.el.innerHTML = s;

      this.svg = this.el.querySelector('svg');
      this.overlayG = this.el.querySelector('.overlay');
      this.nodes = {};
      this.el.querySelectorAll('[data-pid]').forEach(n => { this.nodes[n.getAttribute('data-pid')] = n; });
      this.pathNodes = Array.from(this.el.querySelectorAll('.path'));
      this.ballNode = this.el.querySelector('.ball');
      this.setFocus(opts.focus || null);
      this.placeAt('pre', 0);
    }

    // Highlight one player + his paths; dim everyone else. null = clear.
    setFocus(id) {
      if (!this.data) return;
      const on = !!(id && this.data.players[id]);
      Object.keys(this.nodes).forEach(pid => {
        this.nodes[pid].classList.toggle('hl', on && pid === id);
        this.nodes[pid].classList.toggle('dim', on && pid !== id);
      });
      this.pathNodes.forEach(n => {
        const mine = n.getAttribute('data-for') === id;
        n.classList.toggle('hl', on && mine);
        n.classList.toggle('dim', on && !mine);
      });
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
     * (the snap always flies from the C). */
    ballAt(phase, u) {
      const kf = this.data.ball;
      if (phase === 'return') return lerp(this.ballAt('play', 1), BALL_SPOT, u);
      if (phase !== 'play' || !kf) return BALL_SPOT;
      const at = who => {
        if (who === 'C') return BALL_SPOT;
        const p = this.posAt(who, 'play', u);
        return { x: p.x + 0.8, y: p.y + 0.2 };
      };
      let i = 0;
      while (i + 1 < kf.length && kf[i + 1].t <= u) i++;
      const cur = kf[i], nxt = kf[i + 1];
      if (nxt) {
        const t0 = nxt.t0 !== undefined ? nxt.t0 : cur.who === 'C' ? cur.t : null;
        if (t0 !== null && u >= t0) return lerp(at(cur.who), at(nxt.who), (u - t0) / (nxt.t - t0));
      }
      return at(cur.who);
    }

    placeAt(phase, u) {
      Object.keys(this.nodes).forEach(id => {
        const p = this.posAt(id, phase, u);
        this.nodes[id].setAttribute('transform', `translate(${SX(p.x)} ${SY(p.y)})`);
      });
      const b = this.ballAt(phase, u);
      this.ballNode.setAttribute('cx', SX(b.x));
      this.ballNode.setAttribute('cy', SY(b.y));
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

  // Markup builders for overlays (wrap in a class to restyle with CSS).
  Field.pathMarkup = (pts, kind, end, cls) => `<g class="${cls || ''}">${pathMarkup('ov', { kind, end, pts }, false)}</g>`;
  Field.markerMarkup = markerMarkup;
  Field.lineMarkup = (a, b, cls) => `<line class="${cls || ''}" x1="${SX(a.x)}" y1="${SY(a.y)}" x2="${SX(b.x)}" y2="${SY(b.y)}"/>`;

  PB.Field = Field;
})(window.PB = window.PB || {});
