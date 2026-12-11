// A colour picker popover: a saturation/brightness field and hue strip for any colour in the
// spectrum, a hex field, curated swatches and recently used colours. One instance is shared.
const SWATCHES = [
  '#FFFFFF', '#F4EFE6', '#E9E1D3', '#C9BFAE', '#8A8278', '#4A4741', '#1F2420', '#000000',
  '#A9573A', '#C9782F', '#D9A441', '#E8C872', '#5E6B4F', '#7C9A6B', '#2F5D50', '#3E7C8C',
  '#1E3A5F', '#4361A6', '#7A5FA8', '#B05C8C', '#D9566B', '#E2231A', '#F2A69B', '#F7D9C4',
];
const RECENT_KEY = 'terrafold:recent-colours';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function hexToHsv(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: ((h * 60) + 360) % 360, s: mx ? d / mx : 0, v: mx };
}
export function hsvToHex({ h, s, v }) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return '#' + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export class ColorPicker {
  constructor() {
    const el = (this.el = document.createElement('div'));
    el.className = 'cp'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Choose a colour');
    el.innerHTML = `
      <div class="cp-sv" tabindex="0" aria-label="Saturation and brightness"><i class="cp-knob"></i></div>
      <div class="cp-hue" tabindex="0" aria-label="Hue"><i class="cp-knob"></i></div>
      <div class="cp-row"><span class="cp-now"></span><input class="cp-hex" maxlength="7" spellcheck="false" aria-label="Hex colour"><button class="cp-eye" type="button" title="Pick from screen" aria-label="Pick a colour from the screen">◎</button></div>
      <div class="cp-label">Swatches</div><div class="cp-sw">${SWATCHES.map((c) => `<button type="button" style="--c:${c}" data-hex="${c}" aria-label="${c}"></button>`).join('')}</div>
      <div class="cp-label cp-rl">Recent</div><div class="cp-sw cp-recent"></div>`;
    document.body.appendChild(el);
    this.sv = el.querySelector('.cp-sv'); this.hue = el.querySelector('.cp-hue'); this.hex = el.querySelector('.cp-hex');
    this.now = el.querySelector('.cp-now');
    if (!('EyeDropper' in window)) el.querySelector('.cp-eye').hidden = true;
    this.hsv = { h: 0, s: 0, v: 1 };
    this.drag(this.sv, (x, y) => { this.hsv.s = x; this.hsv.v = 1 - y; this.emit(); });
    this.drag(this.hue, (x) => { this.hsv.h = x * 360; this.emit(); });
    const keys = (dx, dy) => (e) => {
      const st = e.shiftKey ? 0.1 : 0.02, k = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key];
      if (!k) return; e.preventDefault(); dx(k[0]); dy(k[1]); this.emit();
    };
    this.sv.addEventListener('keydown', keys((d) => (this.hsv.s = clamp(this.hsv.s + d)), (d) => (this.hsv.v = clamp(this.hsv.v + d))));
    this.hue.addEventListener('keydown', keys((d) => (this.hsv.h = (this.hsv.h + d * 360 + 360) % 360), () => {}));
    this.hex.addEventListener('input', () => { const v = this.hex.value.trim(); const h = v.startsWith('#') ? v : '#' + v; if (/^#[0-9a-f]{6}$/i.test(h)) { this.hsv = hexToHsv(h); this.emit(false); } });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-hex]'); if (b) { this.hsv = hexToHsv(b.dataset.hex); this.emit(); } });
    el.querySelector('.cp-eye').onclick = async () => { try { const r = await new window.EyeDropper().open(); this.hsv = hexToHsv(r.sRGBHex.length === 7 ? r.sRGBHex : '#000000'); this.emit(); } catch {} };
    document.addEventListener('pointerdown', (e) => { if (!this.el.hidden && !this.el.contains(e.target) && e.target !== this.anchor) this.close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !this.el.hidden) { this.close(); this.anchor?.focus(); } });
  }

  drag(area, fn) {
    const go = (e) => { const r = area.getBoundingClientRect(); fn(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)); };
    area.addEventListener('pointerdown', (e) => { area.setPointerCapture(e.pointerId); go(e); const mv = (ev) => go(ev); const up = () => { area.removeEventListener('pointermove', mv); area.removeEventListener('pointerup', up); this.remember(); }; area.addEventListener('pointermove', mv); area.addEventListener('pointerup', up); });
  }

  open(anchor, hex, onChange) {
    this.anchor = anchor; this.onChange = onChange;
    this.hsv = hexToHsv(/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#FFFFFF');
    this.el.hidden = false;
    this.paint();
    this.drawRecent();
    const r = anchor.getBoundingClientRect(), w = this.el.offsetWidth, h = this.el.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.bottom + 8;
    if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 8);
    x = clamp(x, 8, innerWidth - w - 8);
    this.el.style.left = x + 'px'; this.el.style.top = y + 'px';
    this.sv.focus({ preventScroll: true });
  }
  close() { if (this.el.hidden) return; this.remember(); this.el.hidden = true; }

  emit(updateHex = true) {
    const hex = hsvToHex(this.hsv);
    this.paint(updateHex);
    this.onChange?.(hex);
  }
  paint(updateHex = true) {
    const { h, s, v } = this.hsv, hex = hsvToHex(this.hsv);
    this.sv.style.setProperty('--hue', `hsl(${h} 100% 50%)`);
    this.sv.querySelector('.cp-knob').style.cssText = `left:${s * 100}%;top:${(1 - v) * 100}%;background:${hex}`;
    this.hue.querySelector('.cp-knob').style.cssText = `left:${(h / 360) * 100}%;background:hsl(${h} 100% 50%)`;
    this.now.style.background = hex;
    if (updateHex && document.activeElement !== this.hex) this.hex.value = hex;
  }
  remember() {
    const hex = hsvToHex(this.hsv);
    let list = []; try { list = JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch {}
    list = [hex, ...list.filter((c) => c !== hex)].slice(0, 8);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch {}
  }
  drawRecent() {
    let list = []; try { list = JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch {}
    this.el.querySelector('.cp-recent').innerHTML = list.map((c) => `<button type="button" style="--c:${c}" data-hex="${c}" aria-label="${c}"></button>`).join('');
    this.el.querySelector('.cp-rl').hidden = !list.length;
  }
}
