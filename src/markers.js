// DOM marker layer: tethered card, cut-out sticker, moving photo and glyph markers are
// HTML so text stays crisp and video can play. Positions follow the globe every frame,
// markers on the far side fade out, and crowded markers collapse to a dot.
import * as THREE from 'three';
import { llToVec, R } from './globe.js';
import { photo, cutout, liveFrame } from './studio.js';

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Media for a location: the user's uploads, else shots of its library building. */
export function mediaFor(loc) {
  const b = loc.building || 'g:storefront:0';
  return {
    photo: loc.photo || photo(b),
    cutout: loc.cutout || (loc.photo ? null : cutout(b)),
    video: loc.video || null,
    live: !loc.video && !loc.photo ? b : null, // render a turntable clip live
  };
}

function markup(loc, style, label = {}) {
  const m = mediaFor(loc);
  // A small round thumbnail stands in for the card while it is folded or the globe is moving,
  // so every place stays recognisable at a glance.
  const mini = style === 'glyph' ? `<span class="mk-mini is-glyph"><span>${esc(loc.glyph || '★')}</span></span>`
    : `<span class="mk-mini${style === 'sticker' && m.cutout ? ' is-cut' : ''}"><img src="${esc(style === 'sticker' ? m.cutout || m.photo : m.photo)}" alt="" draggable="false"></span>`;
  const dot = `${mini}<span class="mk-dot"></span>`;
  const name = esc(loc.name);
  // Hotels: stars and nightly price read better on the card than a date.
  const hotel = loc.stars || loc.price ? [loc.stars ? '★'.repeat(+loc.stars) : '', loc.price ? `from ${loc.price}` : ''].filter(Boolean).join(' · ') : '';
  const sub = esc(hotel || loc.date || loc.city || '');
  switch (style) {
    case 'tether':
      return `<svg class="mk-thread" width="80" height="90" aria-hidden="true"><path/></svg>
        <div class="mk-body mk-card">${loc.city ? `<span class="mk-city">${esc(loc.city)}</span>` : ''}<img src="${esc(m.photo)}" alt="" loading="lazy"><div class="mk-cap"><b>${name}</b><small>${sub}</small></div></div>${dot}`;
    case 'sticker':
      return `<div class="mk-body mk-sticker${m.cutout ? '' : ' is-photo'}"><img src="${esc(m.cutout || m.photo)}" alt="" draggable="false"></div><span class="mk-shadow"></span>${mini}`;
    case 'live':
      return `<div class="mk-body mk-live">${loc.city ? `<span class="mk-city">${esc(loc.city)}</span>` : ''}${m.video ? `<video src="${esc(m.video)}" muted loop playsinline preload="metadata"></video>` : m.live ? '<canvas width="272" height="188"></canvas>' : `<img src="${esc(m.photo)}" alt="" class="kb">`}
        <span class="mk-tag"><i></i>Live</span><span class="mk-prog"><i></i></span></div><span class="mk-pointer"></span>${dot}`;
    case 'text': {
      // Own text wins (one line per row); otherwise the chosen fields, first one set large.
      const own = (loc.label || '').split('\n').map((t) => t.trim()).filter(Boolean);
      const rows = own.length ? own : (label.lines || ['name', 'city']).map((k) => loc[k]).filter(Boolean).map(String);
      const html = rows.map((t, i) => (i ? `<small>${esc(t)}</small>` : `<b>${esc(t)}</b>`)).join('');
      return `<div class="mk-wrap"><div class="mk-body mk-text look-${esc(label.look || 'card')}">${html || `<b>${name}</b>`}</div></div><span class="mk-stem"></span>${dot}`;
    }
    case 'pin':
      return `<span class="mk-dot"></span><span class="mk-tip">${name}</span>`;
    case 'glyph':
      return `<div class="mk-body mk-glyph"><span>${esc(loc.glyph || '★')}</span></div><span class="mk-ripple"></span>${dot}`;
    default:
      return `<div class="mk-body"></div>${dot}`;
  }
}

export class MarkerLayer {
  constructor(globe, el, { onSelect, base = './' }) {
    this.globe = globe; this.el = el; this.onSelect = onSelect; this.base = base;
    this.items = [];
    this.tmp = {};
    globe.onFrame((now, dt) => this.update(now, dt));
  }

  set(locs, styleFor, selectedId) {
    this.el.textContent = '';
    this.items = [];
    this.selectedId = selectedId;
    locs.forEach((loc, i) => {
      const style = styleFor(loc);
      if (style === 'model') {
        // The 3D model is drawn by the globe; we keep a quiet label for hover and focus.
        const node = document.createElement('button');
        node.className = 'mk mk-model-label';
        node.innerHTML = `<span>${esc(loc.name)}</span>`;
        node.setAttribute('aria-label', `${loc.name}, ${loc.city || ''}`);
        node.addEventListener('click', () => this.onSelect(loc.id));
        this.el.appendChild(node);
        this.items.push({ loc, node, style, v: this.globe.P(loc.lat, loc.lon), sway: 0, vx: 0, px: null, i, born: performance.now() + i * 90 });
        return;
      }
      const node = document.createElement('button');
      node.className = `mk is-${style}`;
      node.style.setProperty('--tilt', `${((i * 37) % 9) - 4}deg`);
      node.innerHTML = markup(loc, style, this.label);
      node.setAttribute('aria-label', `${loc.name}, ${loc.city || ''}`);
      node.addEventListener('click', () => this.onSelect(loc.id));
      this.el.appendChild(node);
      const video = node.querySelector('video');
      if (video) video.addEventListener('timeupdate', () => node.querySelector('.mk-prog i').style.width = `${(video.currentTime / (video.duration || 1)) * 100}%`);
      const canvas = node.querySelector('.mk-live canvas');
      this.items.push({ loc, node, style, video, canvas, ctx: canvas?.getContext('2d'), key: mediaFor(loc).live, v: this.globe.P(loc.lat, loc.lon, this.globe.flat ? 0.001 : 1e-6), sway: 0, vx: 0, px: null, i, born: performance.now() + i * 90 });
    });
    // Stagger the pin pulses so they ripple across the map instead of beating in unison.
    this.items.forEach((it, k) => it.node.style.setProperty('--pd', `${((k * 0.53) % 2.8).toFixed(2)}s`));
    this.select(selectedId);
  }

  select(id) {
    this.selectedId = id;
    for (const it of this.items) it.node.classList.toggle('is-selected', it.loc.id === id);
  }

  /** Moving photo clips rendered live: a few frames per tick, round-robin across visible markers. */
  renderLive(now) {
    const fps = matchMedia('(max-width: 640px)').matches ? 10 : 15;
    if (now - (this.liveT || 0) < 1000 / fps) return;
    this.liveT = now;
    const t = (now / 6000) % 1;
    const live = this.items.filter((it) => it.ctx && !it.node.hidden && !it.node.classList.contains('is-compact'));
    const budget = Math.min(live.length, 6);
    for (let n = 0; n < budget; n++) {
      const it = live[(this.liveI = ((this.liveI || 0) + 1) % live.length)];
      liveFrame(it.key, it.ctx, t + it.i * 0.13);
      const bar = it.node.querySelector('.mk-prog i'); if (bar) bar.style.width = `${((t + it.i * 0.13) % 1) * 100}%`;
    }
    for (const ex of this.extra || []) if (ex.ctx.canvas.isConnected) liveFrame(ex.key, ex.ctx, t);
  }

  /** Re-time the markers' entrance (used by the opening shot). */
  rebirth(t0, gap = 140) { this.items.forEach((it, k) => { it.born = t0 + k * gap; }); }

  /** A marker's real footprint, unscaled and relative to its pin, measured from the DOM. */
  measure(it) {
    const n = it.node, lay = this.el.getBoundingClientRect(), s = it._s || 1;
    const ax = lay.left + (it._x || 0), ay = lay.top + (it._y || 0);
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const c of n.querySelectorAll(':scope > :not(.mk-thread, .mk-shadow, .mk-ripple, .mk-pointer, .mk-wrap, .mk-tip, .mk-stem), .mk-model-label span, .mk-wrap > *')) {
      const q = c.getBoundingClientRect(); if (!q.width || !q.height) continue;
      l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
    }
    if (l === Infinity) return null;
    return { l: (l - ax) / s, t: (t - ay) / s, r: (r - ax) / s, b: (b - ay) / s };
  }

  update(now, dt = 1 / 60) {
    this.renderLive(now);
    const g = this.globe, o = this.tmp, placed = [];
    // Size cards from the zoom the user chose, not the momentary spin pull-back, so they don't pulse.
    const dist = !g.flat && g.spin && !g.flight ? g.spin.r : g.dist();
    const zoom = Math.min(1.25, Math.max(0.72, 1.55 - dist * 0.24)) * (this.size || 1);
    const models = new Map((g.models || []).map((m) => [m.id, m]));
    if (models.size) g.scene.updateMatrixWorld();
    this.measured = false;
    const list = this.items.map((it) => { g.project(it.v, o); return { it, x: o.x, y: o.y, f: o.facing, z: o.z }; });
    // Selected first, then markers already open, then the map's own order: a fixed priority, so nothing
    // trades places (or flickers) while the globe turns.
    list.sort((a, b) => (b.it.loc.id === this.selectedId) - (a.it.loc.id === this.selectedId) || (!!a.it.compact - !!b.it.compact) || a.it.i - b.it.i);
    // While the globe turns, wait longer before folding or opening, so cards don't blink mid-spin.
    const moving = g.userActive || g.spin?.dragging || g.spin?.coasting;
    // Dreamy mode when zoomed out: while the globe is really moving (faster than the idle drift),
    // cards melt into their pins and bloom back once it has settled. Up close, cards stay put.
    const cp = g.camera.position, pc = (this._cp ||= cp.clone());
    const sp = dt > 0 ? cp.angleTo(pc) / dt : 0; pc.copy(cp);
    const busy = !g.flat && dist > 2.35 && (sp > 0.09 || g.spin?.dragging);
    this.calmT = busy ? 0 : (this.calmT || 0) + dt;
    const drift = busy || this.calmT < 0.35;
    if (drift !== this.drift) { this.drift = drift; this.el.classList.toggle('is-drift', drift); }
    const hit = (bx) => placed.some((q) => bx.l < q.r && bx.r > q.l && bx.t < q.b && bx.b > q.t);
    const box3 = this.box3 ||= new THREE.Box3(), cv = this.cv ||= new THREE.Vector3();
    list.forEach(({ it, x, y, f }) => {
      const vis = Math.min(1, Math.max(0, (f - 0.05) / 0.2));
      const n = it.node, m = it.style === 'model' ? models.get(it.loc.id) : null;
      if (vis <= 0) { if (!n.hidden) { n.hidden = true; it.video?.pause(); } if (m) m.fade = 0; return; }
      n.hidden = false;
      const g0 = Math.min(1, Math.max(0, (now - it.born) / 900)), grow = 1 - Math.pow(1 - g0, 3), sc = zoom * (0.82 + 0.18 * grow);
      // Measure the real card when the globe is still, at most one card per frame and three times each
      // (images load late). Measuring forces a layout, so it must never happen mid-spin.
      if (!it.compact && g0 >= 1 && !moving && (!it.bx || (it.mn < 3 && now - (it.mt || 0) > 1500)) && !this.measured) { this.measured = true; it.mn = (it.mn || 0) + 1; const bx = this.measure(it); if (bx) { if (it.style === 'tether' || it.style === 'text') bx.b = Math.max(bx.b, 0); it.bx = bx; } it.mt = now; }
      const bx = it.bx || (it.style === 'pin' ? { l: -8, r: 8, t: -8, b: 8 } : it.style === 'text' ? { l: -60, r: 60, t: -60, b: 6 } : { l: -60, r: 60, t: it.style === 'model' ? 8 : -130, b: it.style === 'model' ? 34 : 6 });
      // Footprint on screen: the card or label, plus the 3D building when there is one.
      const fp = { l: x + bx.l * zoom, r: x + bx.r * zoom, t: y + bx.t * zoom, b: y + bx.b * zoom };
      if (m && m.holder.visible) {
        box3.setFromObject(m.holder);
        if (!box3.isEmpty()) {
          const lo = box3.min, hi = box3.max;
          for (let k = 0; k < 8; k++) {
            cv.set(k & 1 ? hi.x : lo.x, k & 2 ? hi.y : lo.y, k & 4 ? hi.z : lo.z).project(g.camera);
            const sx = (cv.x * 0.5 + 0.5) * g.w, sy = (-cv.y * 0.5 + 0.5) * g.h;
            fp.l = Math.min(fp.l, sx); fp.r = Math.max(fp.r, sx); fp.t = Math.min(fp.t, sy); fp.b = Math.max(fp.b, sy);
          }
          // Remember the full-size footprint so a folded building can tell when it has room again.
          const k = 1 / Math.max(0.5 + 0.5 * (m.fade ?? 1), 0.5);
          const cx = (fp.l + fp.r) / 2, cy = fp.b, hw = (fp.r - fp.l) / 2 * k, hh = (fp.b - fp.t) * k;
          it.fpFull = { l: cx - hw, r: cx + hw, t: cy - hh, b: cy };
        }
      }
      const test = m && it.fpFull ? { l: Math.min(fp.l, it.fpFull.l), r: Math.max(fp.r, it.fpFull.r), t: Math.min(fp.t, it.fpFull.t), b: fp.b } : fp;
      const sel = it.loc.id === this.selectedId;
      // Nothing may touch: keep a small gap, a wider one before a folded marker opens again,
      // and wait a moment either way so markers don't flicker while the globe turns.
      const gap = it.compact ? 12 : 4;
      const clash = !sel && hit({ l: test.l - gap, r: test.r + gap, t: test.t - gap, b: test.b + gap });
      if (clash !== !!it.compact && !drift) {
        it.flipT = (it.flipT || 0) + dt;
        if (it.flipT > (it.compact ? 0.35 : 0.12) * (moving ? 2 : 1)) { it.compact = clash; it.flipT = 0; n.classList.toggle('is-compact', clash); if (it.video) { if (clash) it.video.pause(); else it.video.play().catch(() => {}); } }
      } else it.flipT = 0;
      if (m) m.fade = (m.fade ?? 1) + ((it.compact ? 0 : 1) - (m.fade ?? 1)) * (1 - Math.exp(-dt * 10));
      // Folded markers still claim their dot so open ones never cover a pin.
      // (a folded marker shows its round thumbnail just above the point).
      placed.push(it.compact ? (it.style === 'pin' ? { l: x - 6, r: x + 6, t: y - 6, b: y + 6 } : { l: x - 18 * sc, r: x + 18 * sc, t: y - 46 * sc, b: y + 6 }) : test);
      // Cards stay rigidly pinned to their place: no sway or lean, so they never wobble under a finger.
      it._x = x; it._y = y; it._s = sc;
      const tf = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${sc.toFixed(4)})`;
      if (it._tf !== tf) { n.style.transform = tf; it._tf = tf; }
      // Only touch the DOM when a value actually changes.
      const op = (vis * grow).toFixed(2), zi = sel ? '9999' : String(900 - it.i * 2 + (it.compact ? 0 : 1));
      if (it._op !== op) { n.style.opacity = op; it._op = op; }
      if (it._zi !== zi) { n.style.zIndex = zi; it._zi = zi; }
    });
  }
}
