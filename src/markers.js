// DOM marker layer: tethered card, cut-out sticker, moving photo and glyph markers are
// HTML so text stays crisp and video can play. Positions follow the globe every frame,
// markers on the far side fade out, and crowded markers collapse to a dot.
import { llToVec, R } from './globe.js';

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function mediaFor(loc, base) {
  const b = loc.building || 'tower';
  return {
    photo: loc.photo || `${base}assets/buildings/${b}.jpg`,
    cutout: loc.cutout || (loc.photo ? null : `${base}assets/buildings/${b}-cutout.png`),
    video: loc.video || (loc.photo ? null : `${base}assets/buildings/${b}.mp4`),
  };
}

function markup(loc, style, i, base) {
  const m = mediaFor(loc, base);
  const dot = '<span class="mk-dot"></span>';
  const name = esc(loc.name), sub = esc(loc.date || loc.city || '');
  switch (style) {
    case 'tether':
      return `<svg class="mk-thread" width="80" height="90" aria-hidden="true"><path/></svg>
        <div class="mk-body mk-card"><img src="${esc(m.photo)}" alt="" loading="lazy"><div class="mk-cap"><b>${name}</b><small>${sub}</small></div></div>${dot}`;
    case 'sticker':
      return `<div class="mk-body mk-sticker${m.cutout ? '' : ' is-photo'}"><img src="${esc(m.cutout || m.photo)}" alt="" draggable="false"></div><span class="mk-shadow"></span>`;
    case 'live':
      return `<div class="mk-body mk-live">${m.video ? `<video src="${esc(m.video)}" muted loop playsinline preload="metadata"></video>` : `<img src="${esc(m.photo)}" alt="" class="kb">`}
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
        this.items.push({ loc, node, style, v: llToVec(loc.lat, loc.lon, R), sway: 0, vx: 0, px: null, i, born: performance.now() + i * 90 });
        return;
      }
      const node = document.createElement('button');
      node.className = `mk is-${style}`;
      node.style.setProperty('--tilt', `${((i * 37) % 9) - 4}deg`);
      node.innerHTML = markup(loc, style, i, this.base);
      node.setAttribute('aria-label', `${loc.name}, ${loc.city || ''}`);
      node.addEventListener('click', () => this.onSelect(loc.id));
      this.el.appendChild(node);
      const video = node.querySelector('video');
      if (video) video.addEventListener('timeupdate', () => node.querySelector('.mk-prog i').style.width = `${(video.currentTime / (video.duration || 1)) * 100}%`);
      this.items.push({ loc, node, style, video, v: llToVec(loc.lat, loc.lon, R * 1.001), sway: 0, vx: 0, px: null, i, born: performance.now() + i * 90 });
    });
    this.select(selectedId);
  }

  select(id) {
    this.selectedId = id;
    for (const it of this.items) it.node.classList.toggle('is-selected', it.loc.id === id);
  }

  update(now) {
    const g = this.globe, o = this.tmp, placed = [];
    const dist = g.camera.position.length();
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
      n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(zoom * (0.6 + 0.4 * grow)).toFixed(3)})`;
      n.style.opacity = (vis * grow).toFixed(3);
      n.style.zIndex = sel ? 9999 : String(1000 - rank);
      if (it.style === 'tether') {
        const s = it.sway;
        n.style.setProperty('--sway', `${s.toFixed(1)}px`);
        n.querySelector('.mk-thread path').setAttribute('d', `M40 90 Q ${40 + s * 0.2} 45 ${40 + s} 2`);
      }
    });
  }
}
