// DOM marker layer: tethered card, cut-out sticker, moving photo and glyph markers are
// HTML so text stays crisp and video can play. Positions follow the globe every frame,
// markers on the far side fade out, and crowded markers collapse to a dot.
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

function markup(loc, style) {
  const m = mediaFor(loc);
  const dot = '<span class="mk-dot"></span>';
  const name = esc(loc.name);
  // Hotels: stars and nightly price read better on the card than a date.
  const hotel = loc.stars || loc.price ? [loc.stars ? '★'.repeat(+loc.stars) : '', loc.price ? `from ${loc.price}` : ''].filter(Boolean).join(' · ') : '';
  const sub = esc(hotel || loc.date || loc.city || '');
  switch (style) {
    case 'tether':
      return `<svg class="mk-thread" width="80" height="90" aria-hidden="true"><path/></svg>
        <div class="mk-body mk-card"><img src="${esc(m.photo)}" alt="" loading="lazy"><div class="mk-cap"><b>${name}</b><small>${sub}</small></div></div>${dot}`;
    case 'sticker':
      return `<div class="mk-body mk-sticker${m.cutout ? '' : ' is-photo'}"><img src="${esc(m.cutout || m.photo)}" alt="" draggable="false"></div><span class="mk-shadow"></span>`;
    case 'live':
      return `<div class="mk-body mk-live">${m.video ? `<video src="${esc(m.video)}" muted loop playsinline preload="metadata"></video>` : m.live ? '<canvas width="272" height="188"></canvas>' : `<img src="${esc(m.photo)}" alt="" class="kb">`}
        <span class="mk-tag"><i></i>Live</span><span class="mk-prog"><i></i></span></div><span class="mk-pointer"></span>${dot}`;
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
      node.innerHTML = markup(loc, style);
      node.setAttribute('aria-label', `${loc.name}, ${loc.city || ''}`);
      node.addEventListener('click', () => this.onSelect(loc.id));
      this.el.appendChild(node);
      const video = node.querySelector('video');
      if (video) video.addEventListener('timeupdate', () => node.querySelector('.mk-prog i').style.width = `${(video.currentTime / (video.duration || 1)) * 100}%`);
      const canvas = node.querySelector('.mk-live canvas');
      this.items.push({ loc, node, style, video, canvas, ctx: canvas?.getContext('2d'), key: mediaFor(loc).live, v: this.globe.P(loc.lat, loc.lon, 0.001), sway: 0, vx: 0, px: null, i, born: performance.now() + i * 90 });
    });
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

  update(now, dt = 1 / 60) {
    this.renderLive(now);
    const g = this.globe, o = this.tmp, placed = [];
    const dist = g.dist();
    const zoom = Math.min(1.25, Math.max(0.72, 1.55 - dist * 0.24)) * (this.size || 1);
    const list = this.items.map((it) => { g.project(it.v, o); return { it, x: o.x, y: o.y, f: o.facing, z: o.z }; });
    // Selected first, then cards that are already showing, then front-most, so cards don't trade places.
    list.sort((a, b) => (b.it.loc.id === this.selectedId) - (a.it.loc.id === this.selectedId) || (!!a.it.compact - !!b.it.compact) || b.f - a.f);
    const kv = 1 - Math.exp(-dt * 6), ks = 1 - Math.exp(-dt * 4);
    list.forEach(({ it, x, y, f }) => {
      const vis = Math.min(1, Math.max(0, (f - 0.05) / 0.2));
      const n = it.node;
      if (vis <= 0) { if (!n.hidden) { n.hidden = true; it.video?.pause(); } it.px = null; it.spd = 0; return; }
      n.hidden = false;
      // Declutter with hysteresis: a card must overlap clearly, for a moment, before it folds to a dot,
      // and must be clearly free, for a moment, before it opens again. No flicker while you rotate.
      const w = (it.style === 'glyph' ? 44 : it.style === 'model' ? 90 : 120) * zoom, h = (it.style === 'model' ? 24 : 130) * zoom;
      const sel = it.loc.id === this.selectedId;
      const pad = it.compact ? 14 : -12;
      const box = { l: x - w / 2 - pad, r: x + w / 2 + pad, t: y - h - pad, b: y + pad };
      const clash = !sel && placed.some((q) => box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t);
      if (clash !== !!it.compact) {
        it.flipT = (it.flipT || 0) + dt;
        if (it.flipT > (it.compact ? 0.35 : 0.18)) { it.compact = clash; it.flipT = 0; n.classList.toggle('is-compact', clash); if (it.video) { if (clash) it.video.pause(); else it.video.play().catch(() => {}); } }
      } else it.flipT = 0;
      if (!it.compact) placed.push({ l: x - w / 2, r: x + w / 2, t: y - h, b: y });
      // Tether sway from smoothed screen speed (px per second), eased over time rather than per frame,
      // so uneven frame times on iPad don't make the cards shiver.
      if (it.px != null && dt > 0) it.spd += ((x - it.px) / dt - (it.spd || 0)) * kv;
      it.px = x;
      // Dead zone: slow drags and tiny finger wobbles leave the cards perfectly still; only a real
      // spin makes them swing, and gently.
      const sp = it.spd || 0, live = Math.sign(sp) * Math.max(0, Math.abs(sp) - 420);
      const target = Math.max(-14, Math.min(14, -live * 0.012));
      it.sway += (target - it.sway) * ks;
      const grow = Math.min(1, Math.max(0, (now - it.born) / 600));
      // Swing the whole marker like a pendulum around its pin. Rotation runs on the GPU compositor,
      // so the card never re-lays out or repaints while the globe turns (the old sway moved `left`).
      const rot = (it.style === 'tether' ? it.sway * 0.32 : it.sway * 0.12).toFixed(2);
      const tf = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${rot}deg) scale(${(zoom * (0.6 + 0.4 * grow)).toFixed(4)})`;
      if (it._tf !== tf) { n.style.transform = tf; it._tf = tf; }
      // Only touch the DOM when a value actually changes.
      const op = (vis * grow).toFixed(2), zi = sel ? '9999' : String(500 + Math.round(f * 12) * 2 + (it.compact ? 0 : 1));
      if (it._op !== op) { n.style.opacity = op; it._op = op; }
      if (it._zi !== zi) { n.style.zIndex = zi; it._zi = zi; }
    });
  }
}
