// The 3D stage: globe surfaces, studio lighting, camera, animated great-circle routes
// and the real-scale building models.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { makeBuilding } from './buildings.js';

const DEG = Math.PI / 180;
export const R = 1;

export function llToVec(lat, lon, r = R) {
  const phi = (90 - lat) * DEG, th = (lon + 180) * DEG;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
}
export function vecToLL(v) {
  const n = v.clone().normalize();
  const lat = 90 - Math.acos(n.y) / DEG;
  let lon = Math.atan2(n.z, -n.x) / DEG - 180;
  if (lon < -180) lon += 360;
  return { lat, lon };
}

const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class Globe {
  constructor(container, base = './') {
    this.el = container;
    this.base = base;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    // Environment light only for the building models; the globe is lit by the studio rig alone.
    this.envTex = new THREE.PMREMGenerator(this.renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    this.camera.position.set(0, 0.8, 4.3);

    // Studio light rig: warm key from upper left, cool fill, soft ambient. No day/night terminator.
    this.key = new THREE.DirectionalLight(0xfff3e4, 2.4);
    this.fill = new THREE.DirectionalLight(0xdde7ff, 0.6);
    this.amb = new THREE.AmbientLight(0xffffff, 0.55);
    this.camera.add(this.key, this.fill);
    this.key.position.set(-3, 2.5, 2); this.fill.position.set(3, -1, 1);
    this.scene.add(this.camera, this.amb);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.07, enablePan: false, minDistance: 1.32, maxDistance: 6, rotateSpeed: 0.5, zoomSpeed: 0.7 });
    this.controls.addEventListener('start', () => { this.userActive = true; this.flight = null; });
    this.controls.addEventListener('end', () => { this.userActive = false; this.idleSince = performance.now(); });
    this.idleSince = performance.now();
    this.autoRotate = true;

    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.sphere = new THREE.Mesh(new THREE.SphereGeometry(R, 192, 128), new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }));
    this.world.add(this.sphere);
    this.atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.018, 96, 64), new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, depthWrite: false,
      uniforms: { col: { value: new THREE.Color('#bcd3ea') }, k: { value: 0.4 } },
      vertexShader: 'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform vec3 col;uniform float k;varying vec3 n;varying vec3 v;void main(){float f=pow(clamp(1.0-abs(dot(n,v)),0.,1.),5.0);gl_FragColor=vec4(col,f*k);}',
    }));
    this.world.add(this.atmo);

    this.routeGroup = new THREE.Group();
    this.modelGroup = new THREE.Group();
    this.world.add(this.routeGroup, this.modelGroup);
    this.routes = [];
    this.models = [];
    this.routeColor = new THREE.Color('#A8854F');
    this.raycaster = new THREE.Raycaster();
    this.listeners = [];

    this.shadowTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
    })();

    this.ready = this.loadTextures();
    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this.clock = new THREE.Clock();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  async loadTextures() {
    const [day, topo, water] = await Promise.all(['tex/earth-blue-marble.jpg', 'tex/earth-topology.png', 'tex/earth-water.png'].map((f) => loadImage(this.base + f)));
    this.dayTex = new THREE.Texture(day); this.dayTex.colorSpace = THREE.SRGBColorSpace; this.dayTex.needsUpdate = true;
    this.dayTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.topoTex = new THREE.Texture(topo); this.topoTex.needsUpdate = true;
    // Sample height + water mask once, at the topology resolution, for the painted styles.
    const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(topo, 0, 0, W, H); this.height = g.getImageData(0, 0, W, H).data;
    g.drawImage(water, 0, 0, W, H); this.water = g.getImageData(0, 0, W, H).data;
    this.texW = W; this.texH = H;
  }

  /** Paints an equirectangular texture for the relief and atlas styles in the given palette. */
  paint(style, pal) {
    const W = this.texW, H = this.texH, hgt = this.height, wat = this.water;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const img = g.createImageData(W, H), d = img.data;
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const land = hex(pal.land), sea = hex(pal.sea), coast = hex(pal.coast);
    const lx = -0.6, ly = -0.65, lz = 0.48; // light direction for baked hillshade
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const w = wat[i] / 255;
        let r, gg, b;
        if (style === 'relief') {
          const xr = (x + 1) % W, yd = Math.min(H - 1, y + 1);
          const dx = (hgt[(y * W + xr) * 4] - hgt[i]) * 0.045, dy = (hgt[(yd * W + x) * 4] - hgt[i]) * 0.045;
          const len = Math.hypot(dx, dy, 1);
          const shade = Math.max(0, (-dx * lx - dy * ly + lz) / len) / lz;
          const s = 0.58 + 0.5 * Math.min(1.3, shade) + hgt[i] / 2000;
          const k = 1 - w;
          r = (land[0] * s) * k + sea[0] * w; gg = (land[1] * s) * k + sea[1] * w; b = (land[2] * s) * k + sea[2] * w;
        } else {
          r = land[0] * (1 - w) + sea[0] * w; gg = land[1] * (1 - w) + sea[1] * w; b = land[2] * (1 - w) + sea[2] * w;
        }
        // Hairline coast: water mask gradient.
        if (x > 0 && y > 0) {
          const e = Math.abs(wat[i] - wat[i - 4]) + Math.abs(wat[i] - wat[i - W * 4]);
          if (e > 90) { const m = style === 'atlas' ? 0.85 : 0.35; r = r * (1 - m) + coast[0] * m; gg = gg * (1 - m) + coast[1] * m; b = b * (1 - m) + coast[2] * m; }
        }
        d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    if (style === 'atlas') {
      g.strokeStyle = pal.grat; g.lineWidth = 1.2;
      for (let lon = -180; lon <= 180; lon += 15) { const x = ((lon + 180) / 360) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let lat = -75; lat <= 75; lat += 15) { const y = ((90 - lat) / 180) * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  async setSurface(style, pal) {
    await this.ready;
    const m = this.sphere.material;
    if (this.painted) { this.painted.dispose(); this.painted = null; }
    if (style === 'satellite') {
      m.map = this.dayTex; m.bumpMap = this.topoTex; m.bumpScale = 3; m.roughness = 0.9; m.toneMapped = true;
      this.atmo.visible = true; this.atmo.material.uniforms.col.value.set(pal.dark ? '#7f9cc0' : '#bcd3ea');
      this.amb.intensity = 1.1; this.key.intensity = 2.6; this.fill.intensity = 0.7;
    } else {
      this.painted = this.paint(style, pal);
      // Painted styles skip tone mapping so palette colours land exactly as specified.
      m.map = this.painted; m.bumpMap = style === 'relief' ? this.topoTex : null; m.bumpScale = 1.5; m.roughness = 1; m.toneMapped = false;
      this.atmo.visible = false;
      this.amb.intensity = style === 'atlas' ? 1.95 : 1.3; this.key.intensity = style === 'atlas' ? 1.15 : 1.9; this.fill.intensity = 0.15;
    }
    m.needsUpdate = true;
  }

  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Keep the whole globe in frame on tall phones.
    this.camera.fov = w / h < 0.8 ? 46 : 35;
    this.camera.updateProjectionMatrix();
    this.w = w; this.h = h;
    for (const r of this.routes) r.line.material.resolution.set(w, h);
  }

  // ---------- Routes ----------
  setRoutes(locs, opts, color) {
    for (const r of this.routes) { r.line.geometry.dispose(); r.line.material.dispose(); }
    this.routeGroup.clear(); this.routes = [];
    this.routeColor.set(color);
    if (!opts.show || locs.length < 2) return;
    const N = 96;
    for (let i = 0; i < locs.length - 1; i++) {
      const a = llToVec(locs[i].lat, locs[i].lon), b = llToVec(locs[i + 1].lat, locs[i + 1].lon);
      const ang = a.angleTo(b);
      const lift = 0.004 + ang * 0.22 * opts.arc;
      const pts = [];
      for (let j = 0; j <= N; j++) {
        const t = j / N;
        const p = slerp(a, b, t).multiplyScalar(R + 0.003 + Math.sin(Math.PI * t) * lift);
        pts.push(p.x, p.y, p.z);
      }
      const geo = new LineGeometry(); geo.setPositions(pts);
      const mat = new LineMaterial({ color: this.routeColor, linewidth: 1.6, transparent: true, opacity: 0.95, dashed: opts.style === 'dashed', dashSize: 0.012, gapSize: 0.01, worldUnits: false });
      mat.resolution.set(this.w, this.h);
      const line = new Line2(geo, mat); line.computeLineDistances();
      this.routeGroup.add(line);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 16, 12), new THREE.MeshBasicMaterial({ color: this.routeColor }));
      this.routeGroup.add(head);
      this.routes.push({ line, head, pts, N, start: performance.now() + (opts.animate ? i * 650 : -1e9), animate: opts.animate });
    }
  }

  // ---------- Real-scale models ----------
  setModels(items, size = 1) {
    this.modelGroup.clear(); this.models = [];
    this.modelSize = size;
    for (const it of items) {
      const n = llToVec(it.lat, it.lon).normalize();
      const base = new THREE.Group();
      base.position.copy(n).multiplyScalar(R * 1.0005);
      base.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; base.add(sh);
      const holder = new THREE.Group();
      holder.position.copy(base.position);
      const b = makeBuilding(it.building);
      b.rotation.y = 0.6;
      holder.add(b);
      b.traverse((o) => { o.userData.locId = it.id; if (o.material && !o.material.envMap) { o.material.envMap = this.envTex; o.material.needsUpdate = true; } });
      this.modelGroup.add(base, holder);
      this.models.push({ base, holder, id: it.id, born: performance.now() + this.models.length * 90, n });
    }
  }

  // ---------- Camera ----------
  flyTo(lat, lon, dist) {
    const from = this.camera.position.clone();
    const d = dist ?? Math.min(Math.max(from.length(), 2.2), 3.0);
    const to = llToVec(lat + (this.w / this.h < 0.8 ? -6 : 0), lon).normalize().multiplyScalar(d);
    this.flight = { from, to, t0: performance.now(), dur: 1400 };
    this.idleSince = performance.now() + 6000;
  }

  pick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const p = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(p, this.camera);
    const hits = this.raycaster.intersectObjects([this.modelGroup, this.sphere], true);
    if (!hits.length) return null;
    const h = hits[0];
    if (h.object.userData.locId) return { locId: h.object.userData.locId };
    return { ll: vecToLL(this.world.worldToLocal(h.point.clone())) };
  }

  /** Screen position + facing factor for a surface point, used by DOM markers. */
  project(v, out) {
    const wp = v.clone().applyMatrix4(this.world.matrixWorld);
    const toCam = this.camera.position.clone().sub(wp).normalize();
    out.facing = wp.clone().normalize().dot(toCam);
    wp.project(this.camera);
    out.x = (wp.x * 0.5 + 0.5) * this.w; out.y = (-wp.y * 0.5 + 0.5) * this.h; out.z = wp.z;
    return out;
  }

  onFrame(fn) { this.listeners.push(fn); }

  /** Keep the globe centred in the space left by an open panel (px on the right / bottom). */
  setInset(x, y) { this.insetTarget = { x, y }; }
  applyInset() {
    const t = this.insetTarget || { x: 0, y: 0 }, c = (this.inset ||= { x: 0, y: 0 });
    c.x += (t.x - c.x) * 0.1; c.y += (t.y - c.y) * 0.1;
    const cam = this.camera;
    if (Math.abs(c.x) < 0.5 && Math.abs(c.y) < 0.5) { if (cam.view) { cam.aspect = this.w / this.h; cam.clearViewOffset(); } return; }
    cam.aspect = (this.w + c.x) / (this.h + c.y);
    cam.setViewOffset(this.w + c.x, this.h + c.y, c.x, c.y, this.w, this.h);
  }

  tick() {
    const now = performance.now();
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.flight) {
      const f = this.flight, t = Math.min(1, (now - f.t0) / f.dur), e = ease(t);
      const len = THREE.MathUtils.lerp(f.from.length(), f.to.length(), e) + Math.sin(Math.PI * e) * 0.35;
      this.camera.position.copy(slerp(f.from.clone().normalize(), f.to.clone().normalize(), e).multiplyScalar(len));
      this.camera.lookAt(0, 0, 0);
      if (t >= 1) this.flight = null;
    } else if (this.autoRotate && !this.userActive && now - this.idleSince > 2500 && !this.reduced) {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dt * 0.05);
      this.camera.position.applyQuaternion(q);
    }
    this.controls.update();
    this.applyInset();

    const dist = this.camera.position.length();
    // Routes: draw on, then a travelling bead loops along each leg.
    for (const r of this.routes) {
      const p = r.animate ? THREE.MathUtils.clamp((now - r.start) / 1400, 0, 1) : 1;
      const e = ease(p);
      r.line.geometry.instanceCount = Math.max(1, Math.round(r.N * e));
      if (r.line.material.dashed) r.line.material.dashOffset -= dt * 0.03;
      const tt = p < 1 ? e : ((now - r.start - 1400) / 2600) % 1;
      const k = Math.min(r.N, Math.floor(tt * r.N)) * 3;
      r.head.position.set(r.pts[k], r.pts[k + 1], r.pts[k + 2]);
      r.head.scale.setScalar(THREE.MathUtils.clamp((dist - 1) * 0.6, 0.25, 1.4));
      r.head.visible = p > 0;
    }
    // Models keep a readable size at any zoom, rise in on load, and lean toward the top of
    // the screen so the facade reads like a pop-up instead of a roof seen from above.
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const Y = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3(), q = new THREE.Quaternion();
    for (const m of this.models) {
      const grow = THREE.MathUtils.clamp((now - m.born) / 700, 0, 1);
      const s = Math.max(1e-5, 0.0072 * (dist - R + 0.12) * this.modelSize * (grow < 1 ? ease(grow) : 1));
      m.holder.scale.setScalar(s); m.base.scale.setScalar(s);
      up.copy(m.n).addScaledVector(camUp, 0.85).normalize();
      q.setFromUnitVectors(Y, up);
      m.holder.quaternion.copy(q);
    }
    for (const fn of this.listeners) fn(now, dt);
    this.renderer.render(this.scene, this.camera);
  }
}

function slerp(a, b, t) {
  const ang = a.angleTo(b);
  if (ang < 1e-6) return a.clone();
  const s = Math.sin(ang);
  return a.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).add(b.clone().multiplyScalar(Math.sin(t * ang) / s));
}
