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
    globe.onFrame((now) => this.update(now));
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

  update(now) {
    this.renderLive(now);
    const g = this.globe, o = this.tmp, placed = [];
    const dist = g.dist();
    const zoom = Math.min(1.25, Math.max(0.72, 1.55 - dist * 0.24)) * (this.size || 1);
    const list = this.items.map((it) => { g.project(it.v, o); return { it, x: o.x, y: o.y, f: o.facing, z: o.z }; });
    // Selected first, then front-most, so the clearest markers win space.
    list.sort((a, b) => (b.it.loc.id === this.selectedId) - (a.it.loc.id === this.selectedId) || b.f - a.f);
    list.forEach(({ it, x, y, f }, rank) => {
      const vis = Math.min(1, Math.max(0, (f - 0.05) / 0.2));
      const n = it.node;
      if (vis <= 0) { if (!n.hidden) { n.hidden = true; it.video?.pause(); } it.px = null; return; }
      n.hidden = false;
      // Declutter: approximate footprint above the anchor.
      const w = (it.style === 'glyph' ? 44 : it.style === 'model' ? 90 : 120) * zoom, h = (it.style === 'model' ? 24 : 130) * zoom;
      const box = { l: x - w / 2, r: x + w / 2, t: y - h, b: y };
      const sel = it.loc.id === this.selectedId;
      const clash = !sel && placed.some((p) => box.l < p.r && box.r > p.l && box.t < p.b && box.b > p.t);
      if (!clash) placed.push(box);
      n.classList.toggle('is-compact', clash);
      if (it.video) { if (clash) it.video.pause(); else if (it.video.paused) it.video.play().catch(() => {}); }
      // Tether sway: the card lags behind screen motion like it hangs on a thread.
      if (it.px != null) it.vx = it.vx * 0.8 + (x - it.px) * 0.2;
      it.px = x;
      it.sway += (Math.max(-26, Math.min(26, -it.vx * 2.2)) - it.sway) * 0.12;
      const grow = Math.min(1, Math.max(0, (now - it.born) / 600));
      const skew = Math.max(-9, Math.min(9, -it.vx * 0.35)), stretch = 1 + Math.min(0.08, Math.abs(it.vx) * 0.004);
      n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(zoom * (0.6 + 0.4 * grow)).toFixed(3)}) skewX(${skew.toFixed(2)}deg) scaleX(${stretch.toFixed(3)})`;
      // Only touch the DOM when a value actually changes: style writes are what cost frames on iPad.
      const op = (vis * grow).toFixed(2), zi = sel ? '9999' : String(1000 - rank);
      if (it._op !== op) { n.style.opacity = op; it._op = op; }
      if (it._zi !== zi) { n.style.zIndex = zi; it._zi = zi; }
      if (it.style === 'tether') {
        const s = Math.round(it.sway * 2) / 2;
        if (it._sw !== s) {
          it._sw = s;
          n.style.setProperty('--sway', `${s}px`);
          (it._path ||= n.querySelector('.mk-thread path')).setAttribute('d', `M40 90 Q ${40 + s * 0.2} 45 ${40 + s} 2`);
        }
      }
    });
  }
}
