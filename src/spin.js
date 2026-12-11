// Globe spin: grab-and-fling rotation with long inertia and smooth zoom.
// The point under the finger follows it while dragging. A flick keeps the globe spinning and
// it slows down gradually. All motion is eased against time, not frames, so it feels the same
// at 60 Hz and 120 Hz and pointer jitter is smoothed out. Flat-map mode keeps OrbitControls.
// Street level: about 1.3 km above the ground (the globe's radius is 1).
const MIN_R = 1.0002, MAX_R = 6, LAT_MAX = 1.3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// Critically damped follow (SmoothDamp). Unlike a plain ease it carries velocity, so letting go,
// switching from drag to glide, or catching the globe never changes its speed in a single frame.
function damp(cur, target, st, key, T, dt) {
  const w = 2 / T, x = w * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const ch = cur - target, tmp = (st[key] + w * ch) * dt;
  st[key] = (st[key] - w * tmp) * ex;
  return target + (ch + tmp) * ex;
}

export class Spin {
  constructor(globe) {
    this.g = globe;
    this.el = globe.renderer.domElement;
    this.lon = this.lat = this.tlon = this.tlat = 0; this.r = this.tr = 3;
    this.vlon = this.vlat = 0;
    this.ptrs = new Map(); this.samples = [];
    this.dragging = false; this.coasting = false; this.last = null;
    this.pull = 0; this.speed = 0;
    this.el.addEventListener('pointerdown', (e) => this.down(e));
    this.el.addEventListener('pointermove', (e) => this.move(e));
    this.el.addEventListener('pointerup', (e) => this.up(e));
    this.el.addEventListener('pointercancel', (e) => this.up(e));
    this.el.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    // Safari on a Mac sends trackpad pinches as gesture events, not wheel events.
    this.el.addEventListener('gesturestart', (e) => { if (!this.on) return; e.preventDefault(); if (!this.dragging && !this.coasting) this.sync(true); if (this.g.flight) this.g.flight = null; this.gst = this.tr - 1; }, { passive: false });
    this.el.addEventListener('gesturechange', (e) => { if (!this.on || this.gst == null) return; e.preventDefault(); this.tr = clamp(1 + this.gst / Math.max(e.scale, 0.01), MIN_R, MAX_R); }, { passive: false });
    this.el.addEventListener('gestureend', (e) => { e.preventDefault(); this.gst = null; }, { passive: false });
  }

  get on() { return !this.g.flat; }

  /** Read the camera into the spin state (after a flight or any direct camera move). */
  sync(keepVel = false) {
    const p = this.g.camera.position;
    this.r = this.tr = clamp(p.length() / (1 + (this.pull || 0)), MIN_R, MAX_R);
    this.lat = this.tlat = Math.asin(clamp(p.y / p.length(), -1, 1));
    this.lon = this.tlon = Math.atan2(p.x, p.z);
    if (!keepVel) this.vlon = this.vlat = 0;
    this.fv = { lon: 0, lat: 0, r: 0 };
    this.last = p.clone();
  }

  begin() {
    const g = this.g;
    if (g.flight) { g.flight = null; }
    if (!this.dragging && !this.coasting) this.sync();
    g.userActive = true;
  }

  centre() {
    let x = 0, y = 0;
    for (const p of this.ptrs.values()) { x += p.x; y += p.y; }
    return { x: x / this.ptrs.size, y: y / this.ptrs.size };
  }
  spread() {
    const [a, b] = [...this.ptrs.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  }

  down(e) {
    if (!this.on || (e.pointerType === 'mouse' && e.button !== 0)) return;
    this.introT = null;
    this.begin();
    // Catch: grabbing a spinning globe stops it under the finger.
    this.tlon = this.lon; this.tlat = this.lat; this.vlon = this.vlat = 0; this.coasting = false;
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { this.el.setPointerCapture(e.pointerId); } catch {}
    this.dragging = true;
    this.prev = this.centre();
    // Touch slop: a resting finger wobbles a few pixels; don't turn the globe until it really moves.
    this.slop = this.ptrs.size === 1 ? { x: e.clientX, y: e.clientY, r: e.pointerType === 'mouse' ? 3 : 8 } : null;
    if (this.ptrs.size === 2) { this.pinch = { d: this.spread(), alt: this.tr - 1 }; }
    this.samples = [{ t: e.timeStamp, lon: this.tlon, lat: this.tlat }];
  }

  move(e) {
    if (!this.dragging || !this.ptrs.has(e.pointerId)) return;
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = this.centre();
    if (this.slop) {
      if (Math.hypot(e.clientX - this.slop.x, e.clientY - this.slop.y) < this.slop.r) return;
      this.slop = null; this.prev = c; // start from here so nothing jumps
    }
    const dx = c.x - this.prev.x, dy = c.y - this.prev.y;
    this.prev = c;
    // Radians per pixel at the front of the globe, so the grabbed point tracks the finger.
    const cam = this.g.camera, h = this.g.h || this.el.clientHeight || 800;
    // 0.65: the globe turns a little less than the finger travels, which keeps it calm and controlled.
    const rpp = (0.65 * (this.r - 1) * Math.tan((cam.fov * Math.PI) / 360)) / (h / 2);
    this.tlon -= (dx * rpp) / Math.max(Math.cos(this.tlat), 0.45);
    let lat = this.tlat + dy * rpp;
    // Rubber band past the poles.
    if (Math.abs(lat) > LAT_MAX) lat = Math.sign(lat) * (LAT_MAX + (Math.abs(lat) - LAT_MAX) * 0.35);
    this.tlat = lat;
    if (this.ptrs.size === 2 && this.pinch) this.tr = clamp(1 + (this.pinch.alt * this.pinch.d) / this.spread(), MIN_R, MAX_R);
    const now = e.timeStamp;
    this.samples.push({ t: now, lon: this.tlon, lat: this.tlat });
    while (this.samples.length > 2 && now - this.samples[0].t > 100) this.samples.shift();
  }

  up(e) {
    if (!this.ptrs.has(e.pointerId)) return;
    this.ptrs.delete(e.pointerId);
    if (this.ptrs.size) { this.prev = this.centre(); this.pinch = null; return; }
    this.dragging = false;
    const now = e.timeStamp, s = this.samples, a = s[0], b = s[s.length - 1];
    // Fling velocity from the last ~100 ms; holding still before letting go means no fling.
    if (s.length > 1 && now - b.t < 70 && b.t - a.t > 8) {
      const dt = (b.t - a.t) / 1000;
      // Softer, capped fling; slower still when zoomed in, so a flick never sends things racing.
      const alt = clamp((this.r - 1) / 2, 0.25, 1);
      this.vlon = clamp(((b.lon - a.lon) / dt) * 0.3, -1.1 * alt, 1.1 * alt);
      this.vlat = clamp(((b.lat - a.lat) / dt) * 0.3, -0.5 * alt, 0.5 * alt);
    }
    this.coasting = Math.abs(this.vlon) + Math.abs(this.vlat) > 0.02;
    if (!this.coasting) this.rest(performance.now());
  }

  rest(now) { this.coasting = false; this.g.userActive = false; this.g.idleSince = now; }

  wheel(e) {
    if (!this.on) return;
    e.preventDefault();
    if (!this.dragging && !this.coasting) this.sync(true);
    if (this.g.flight) this.g.flight = null;
    const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    // Magic Mouse and two-finger scrolls send many small deltas: 0.012 per px zooms ground level in about two swipes.
    // Chrome and Firefox send a trackpad pinch as a wheel with ctrlKey and small deltas: give it more pull.
    this.tr = clamp(1 + (this.tr - 1) * Math.exp(clamp(d, -120, 120) * (e.ctrlKey ? 0.022 : 0.012)), MIN_R, MAX_R);
  }

  /** Zoom by a factor on altitude, eased (used by the + / − buttons). */
  zoomBy(f) {
    if (!this.dragging && !this.coasting) this.sync(true);
    this.tr = clamp(1 + (this.tr - 1) * f, MIN_R, MAX_R);
  }

  /** Opening shot: a slow, eased glide from (lat0, lon0, r0) to (lat1, lon1, r1), radians. Any touch takes over. */
  intro(from, to, dur = 2800) { this.introT = { from, to, t0: performance.now(), dur }; }

  update(dt, now) {
    const g = this.g, cam = g.camera;
    if (this.introT) {
      const it = this.introT, t = Math.min(1, (now - it.t0) / it.dur), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      let dl = it.to.lon - it.from.lon; dl = Math.atan2(Math.sin(dl), Math.cos(dl));
      this.lon = this.tlon = it.from.lon + dl * e; this.lat = this.tlat = it.from.lat + (it.to.lat - it.from.lat) * e;
      this.r = this.tr = it.from.r + (it.to.r - it.from.r) * e;
      if (t >= 1) { this.introT = null; g.idleSince = now; }
      const cl = Math.cos(this.lat);
      cam.position.set(this.r * cl * Math.sin(this.lon), this.r * Math.sin(this.lat), this.r * cl * Math.cos(this.lon));
      cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); this.last.copy(cam.position);
      return;
    }
    // Something else moved the camera (a flight, framing, a projection switch): follow it.
    if (!this.last || cam.position.distanceToSquared(this.last) > 1e-10) this.sync(this.dragging || this.coasting);
    if (!this.dragging) {
      if (this.coasting) {
        this.tlon += this.vlon * dt; this.tlat += this.vlat * dt;
        // Long, gentle spin-down on longitude; latitude settles faster so the globe stays upright.
        this.vlon *= Math.exp(-dt / (g.reduced ? 0.3 : 1.6));
        this.vlat *= Math.exp(-dt / 0.6);
        if (Math.abs(this.vlon) < 0.012 && Math.abs(this.vlat) < 0.012) { this.vlon = this.vlat = 0; this.rest(now); }
      }
      if (Math.abs(this.tlat) > LAT_MAX) { this.tlat += (Math.sign(this.tlat) * LAT_MAX - this.tlat) * (1 - Math.exp(-dt * 9)); this.vlat = 0; }
      // Zoomed in on an area: hold still so the place being looked at stays put. Idle spin is for the wide view.
      if (g.autoRotate && !g.userActive && !g.reduced && this.tr > 3.1) {
        const ramp = smooth((now - g.idleSince - 2500) / 2200);
        if (ramp > 0) this.tlon += 0.035 * ramp * dt;
      }
    }
    // Dreamy pacing: the globe floats a beat behind the finger and eases into place, never snaps.
    const fv = (this.fv ||= { lon: 0, lat: 0, r: 0 }), T = this.dragging ? 0.2 : 0.32;
    const plon = this.lon, plat = this.lat;
    if (dt > 0) {
      this.lon = damp(this.lon, this.tlon, fv, 'lon', T, dt);
      this.lat = damp(this.lat, this.tlat, fv, 'lat', T, dt);
      this.r = damp(this.r, this.tr, fv, 'r', 0.28, dt);
    }
    // Fast spins pull the camera back a touch, like the globe lifts away, then it settles in.
    if (dt > 0) this.speed += (Math.hypot((this.lon - plon) * Math.cos(this.lat), this.lat - plat) / dt - this.speed) * (1 - Math.exp(-dt * 8));
    // Only when zoomed out: close in, even a small pull-back reads as a big lurch.
    const far = Math.min(1, Math.max(0, (this.r - 2.2) / 1.6));
    // Pull-back is off: it shifted every card on screen mid-spin, which read as a stutter.
    const wantPull = 0 * far;
    this.pull += (wantPull - this.pull) * (1 - Math.exp(-dt * (wantPull > this.pull ? 5 : 2.5)));
    const rr = this.r * (1 + this.pull), cl = Math.cos(this.lat);
    cam.position.set(rr * cl * Math.sin(this.lon), rr * Math.sin(this.lat), rr * cl * Math.cos(this.lon));
    cam.up.set(0, 1, 0);
    cam.lookAt(0, 0, 0);
    this.last.copy(cam.position);
  }
}
