// The 3D stage: globe surfaces, studio lighting, camera, animated great-circle routes
// and the real-scale building models.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { feature } from 'topojson-client';
import landUrl from 'world-atlas/land-10m.json?url';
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

  texFrom(img, srgb = true) {
    const t = new THREE.Texture(img);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    t.needsUpdate = true;
    return t;
  }

  async loadTextures() {
    // 8K base textures on desktops and tablets. Phones (and iOS's canvas size cap) get 4K;
    // they still go sharp up close through the streamed tiles.
    const maxTex = this.renderer.capabilities.maxTextureSize;
    this.hiRes = maxTex >= 8192 && Math.min(screen.width, screen.height) >= 700 && Math.min(screen.width, screen.height) * devicePixelRatio >= 900;
    const [day, topo] = await Promise.all(['tex/earth-blue-marble.jpg', 'tex/earth-topology.png'].map((f) => loadImage(this.base + f)));
    this.dayTex = this.texFrom(day);
    this.topoTex = this.texFrom(topo, false);
    if (this.hiRes) {
      // Upgrade to the 8K NASA Blue Marble once the first frame is up.
      loadImage(this.base + 'tex/earth-8k.jpg').then((img) => {
        const t = this.texFrom(img);
        const old = this.dayTex; this.dayTex = t;
        if (this.sphere.material.map === old) { this.sphere.material.map = t; this.sphere.material.needsUpdate = true; }
        old.dispose();
      }).catch(() => {});
    }
  }

  /** Natural Earth 1:10m land polygons, used for crisp coastlines on the painted globes. */
  landPolys() {
    return (this._land ||= fetch(landUrl).then((r) => r.json()).then((topo) => {
      const f = feature(topo, topo.objects.land);
      return f.features.flatMap((x) => (x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates));
    }));
  }

  /** Paints an equirectangular texture for the relief and atlas styles in the given palette. */
  async paint(style, pal) {
    const polys = await this.landPolys().catch(() => null);
    const W = this.hiRes ? 8192 : 4096, H = W / 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = pal.sea; g.fillRect(0, 0, W, H);

    // Land fill: hillshade (relief) or flat colour (atlas), clipped to the vector coastline.
    const shade = style === 'relief' ? await (this._shade ||= loadImage(`${this.base}tex/relief-${this.hiRes ? 8 : 4}k.jpg`)).catch(() => null) : null;
    const path = new Path2D();
    if (polys) {
      for (const poly of polys) for (const ring of poly) {
        // Unwrap rings that cross the antimeridian, close pole-encircling rings via the pole,
        // then draw each ring at -360/0/+360 so nothing smears across the map.
        const pts = []; let off = 0, prev = ring[0][0];
        for (const [lon, lat] of ring) { if (lon - prev > 180) off -= 360; else if (prev - lon > 180) off += 360; prev = lon; pts.push([lon + off, lat]); }
        const wrap = Math.round((pts[pts.length - 1][0] - pts[0][0]) / 360);
        if (wrap) { const pole = pts.reduce((a, p) => a + p[1], 0) < 0 ? -90 : 90; pts.push([pts[pts.length - 1][0], pole], [pts[0][0], pole]); }
        for (const shift of [-360, 0, 360]) {
          pts.forEach(([lon, lat], k) => { const x = ((lon + shift + 180) / 360) * W, y = ((90 - lat) / 180) * H; k ? path.lineTo(x, y) : path.moveTo(x, y); });
          path.closePath();
        }
      }
      g.save(); g.clip(path, 'evenodd');
    }
    g.fillStyle = pal.land; g.fillRect(0, 0, W, H);
    if (shade) {
      // Hillshade baked offline from NASA 10K topography; 50% grey is flat, so soft-light keeps the palette colour.
      g.globalCompositeOperation = pal.dark ? 'overlay' : 'soft-light';
      g.imageSmoothingQuality = 'high'; g.drawImage(shade, 0, 0, W, H);
      if (!pal.dark) g.drawImage(shade, 0, 0, W, H); // second pass: deeper relief on pale palettes
      g.globalCompositeOperation = 'source-over';
    }
    if (polys) {
      g.restore();
      g.strokeStyle = pal.coast; g.lineJoin = 'round';
      g.lineWidth = (W / 8192) * (style === 'atlas' ? 1.6 : 1.1); g.globalAlpha = style === 'atlas' ? 0.9 : 0.55;
      g.stroke(path); g.globalAlpha = 1;
    }
    if (style === 'atlas') {
      g.strokeStyle = pal.grat; g.lineWidth = W / 4096;
      for (let lon = -180; lon <= 180; lon += 15) { const x = ((lon + 180) / 360) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let lat = -75; lat <= 75; lat += 15) { const y = ((90 - lat) / 180) * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  async setSurface(style, pal) {
    const token = (this.surfaceToken = {});
    this.surface = style;
    await this.ready;
    const m = this.sphere.material;
    const old = this.painted;
    if (style === 'satellite') {
      this.painted = null;
      m.map = this.dayTex; m.bumpMap = this.topoTex; m.bumpScale = 3; m.roughness = 0.9; m.toneMapped = true;
      this.atmo.visible = true; this.atmo.material.uniforms.col.value.set(pal.dark ? '#7f9cc0' : '#bcd3ea');
      this.amb.intensity = 1.1; this.key.intensity = 2.6; this.fill.intensity = 0.7;
    } else {
      const painted = await this.paint(style, pal);
      if (this.surfaceToken !== token) { painted.dispose(); return; }
      this.painted = painted;
      if (old === painted) return;
      // Painted styles skip tone mapping so palette colours land exactly as specified.
      m.map = this.painted; m.bumpMap = null; m.roughness = 1; m.toneMapped = false;
      this.atmo.visible = false;
      this.amb.intensity = style === 'atlas' ? 1.95 : 1.3; this.key.intensity = style === 'atlas' ? 1.15 : 1.9; this.fill.intensity = 0.15;
    }
    m.needsUpdate = true;
    if (old && old !== this.painted) old.dispose();
  }

  // ---------- Full-resolution satellite tiles ----------
  // The 21600 x 10800 NASA Blue Marble is cut into 8 x 4 tiles of 2700 px. Tiles facing the
  // camera stream in once you zoom past the overview, and drop out of memory when far away.
  updateTiles(now) {
    if (now - (this.tileT || 0) < 200) return;
    this.tileT = now;
    if (!this.tiles) {
      this.tiles = [];
      this.tileGroup = new THREE.Group(); this.world.add(this.tileGroup);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
        const lat = 90 - (j + 0.5) * 45, lon = -180 + (i + 0.5) * 45;
        const pts = [];
        for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) pts.push(llToVec(90 - (j + a / 6) * 45, -180 + (i + b / 6) * 45));
        this.tiles.push({ i, j, c: llToVec(lat, lon).normalize(), pts, mesh: null, tex: null, loading: false, used: 0 });
      }
    }
    const dist = this.camera.position.length();
    const want = this.surface === 'satellite' && dist < 2.7;
    const camDir = this.camera.position.clone().normalize();
    let loading = this.tiles.filter((t) => t.loading).length;
    // A tile is needed if any of its sample points is on screen and facing us, or the screen centre lands on it.
    const camPos = this.camera.position, p = new THREE.Vector3();
    const onScreen = (t) => t.pts.some((v) => {
      if (v.dot(p.copy(camPos).sub(v)) <= 0) return false;
      p.copy(v).project(this.camera);
      return Math.abs(p.x) <= 1.1 && Math.abs(p.y) <= 1.1;
    });
    const centre = vecToLL(camDir);
    const ci = Math.min(7, Math.floor((centre.lon + 180) / 45)), cj = Math.min(3, Math.floor((90 - centre.lat) / 45));
    // Nearest tiles first.
    const order = [...this.tiles].sort((a, b) => b.c.dot(camDir) - a.c.dot(camDir));
    for (const t of order) {
      // A tile spans 45 degrees; its centre can sit well behind the limb while an edge is visible.
      const vis = want && ((t.i === ci && t.j === cj) || onScreen(t));
      if (vis) {
        t.used = now;
        if (!t.tex && !t.loading && loading < 3) {
          t.loading = true; loading++;
          loadImage(`${this.base}tex/bm/${t.j}-${t.i}.jpg`).then((img) => {
            t.tex = this.texFrom(img); t.loading = false;
            // No bump here: the full-res imagery already carries its own terrain shading.
            const mat = new THREE.MeshStandardMaterial({ map: t.tex, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
            t.mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 64, t.i * Math.PI / 4, Math.PI / 4, t.j * Math.PI / 4, Math.PI / 4), mat);
            this.tileGroup.add(t.mesh);
          }).catch(() => { t.loading = false; });
        }
      }
      if (t.mesh) t.mesh.visible = vis;
      // Free tiles unused for a while (sooner when many are resident, to spare phone memory).
      if (t.mesh && !vis && now - t.used > (this.tileGroup.children.length > 8 ? 2000 : 20000)) {
        this.tileGroup.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose(); t.tex.dispose();
        t.mesh = null; t.tex = null;
      }
    }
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
    this.updateTiles(now);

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
