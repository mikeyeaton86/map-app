// The 3D stage: globe surfaces, studio lighting, camera, animated great-circle routes
// and the real-scale building models. It also does a flat map: the same surfaces on an
// equirectangular sheet (4 x 2 units), panned and zoomed from straight above.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Spin } from './spin.js';
import { MotionBlur } from './blur.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { feature, mesh } from 'topojson-client';
const ONE = new THREE.Vector3(1, 1, 1);
/** Styles shipped as pre-painted textures, and the palette they were painted in (Plaster). */
export const BAKED = new Set(['relief', 'flat', 'outline']);
const BAKE_PAL = { land: '#FFFFFF', sea: '#C9D7DF' };
import landUrl from 'world-atlas/land-10m.json?url';
import land50Url from 'world-atlas/land-50m.json?url';
import countriesUrl from 'world-atlas/countries-50m.json?url';
import { makeModel } from './library/index.js';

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
    // Touch devices (iPad, phones) start at a lighter pixel ratio; the quality governor in tick()
    // lowers it further if frames run long, and raises it back when there is headroom.
    this.touch = matchMedia('(pointer: coarse)').matches;
    this.maxDpr = Math.min(devicePixelRatio, this.touch && Math.min(screen.width, screen.height) >= 600 ? 1.5 : 2);
    this.dpr = this.maxDpr;
    this.renderer.setPixelRatio(this.dpr);
    this.q = { ema: 1 / 60, slowFor: 0, fastFor: 0 };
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
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.07, enablePan: false, minDistance: 1.32, maxDistance: 6, rotateSpeed: 0.5, zoomSpeed: 0.7, enableRotate: false, enableZoom: false });
    // On the globe, rotation and zoom are handled by Spin (grab, fling, inertia); OrbitControls only pans the flat map.
    this.spin = new Spin(this);
    this.blur = new MotionBlur(this.renderer);
    // Phones and tablets skip the motion-blur pass: it copies the whole frame every frame, and on
    // iPhone that cost showed up as hitches when a swipe started and ended.
    this.motionBlur = !this.touch;
    this._pc = new THREE.Vector3();
    this.controls.addEventListener('start', () => { this.userActive = true; this.flight = null; });
    this.controls.addEventListener('end', () => { this.userActive = false; this.idleSince = performance.now(); });
    this.idleSince = performance.now();
    this.autoRotate = true;

    this.world = new THREE.Group();
    this.scene.add(this.world);
    // Live recolouring: earth and water colours are shader uniforms over a land mask, so they change
    // instantly (no repaint) while you swipe through the colour engine.
    this.cubicU = { value: 0 }; // 1 when zoomed in: smooth magnification of the globe image
    this.lineTexU = { value: 1 }; // 0 while vector lines draw the outline on the globe
    this.rc = {
      uMask: { value: null }, uOn: { value: 0 }, uSat: { value: 1 }, uLift: { value: 1 },
      uLandD: { value: new THREE.Vector3(1, 1, 1) }, uSeaD: { value: new THREE.Vector3(1, 1, 1) },
      uLandTo: { value: new THREE.Color() }, uSeaTo: { value: new THREE.Color() }, uLandAmt: { value: 0 }, uSeaAmt: { value: 0 },
      // Outline terrain: a separate line mask, coloured live (solid, or a two-colour gradient).
      uLines: { value: new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1) }, uLineOn: { value: 0 }, uLineGrad: { value: 0 },
      uLandA: { value: 1 }, uSeaA: { value: 1 },
      // Terrain morph: the previous texture dissolves away behind a soft glowing seam.
      uPrev: { value: new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1) }, uMix: { value: 1 }, uTime: { value: 0 }, uGlowC: { value: new THREE.Color('#FFE6CF') },
      uLineA: { value: new THREE.Color('#5B86A3') }, uLineB: { value: new THREE.Color('#C9677E') },
    };
    this.rc.uLines.value.needsUpdate = true;
    this.sphere = new THREE.Mesh(new THREE.SphereGeometry(R, 192, 128), this.recolour(new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 })));
    this.world.add(this.sphere);
    this.atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.018, 96, 64), new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, depthWrite: false,
      uniforms: { col: { value: new THREE.Color('#bcd3ea') }, k: { value: 0.4 } },
      vertexShader: 'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform vec3 col;uniform float k;varying vec3 n;varying vec3 v;void main(){float f=pow(clamp(1.0-abs(dot(n,v)),0.,1.),5.0);gl_FragColor=vec4(col,f*k);}',
    }));
    this.world.add(this.atmo);

    // Flat map: same material as the globe, on a 2:1 sheet with a soft drop shadow.
    this.flat = false;
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), this.sphere.material);
    this.sheetShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6), new THREE.MeshBasicMaterial({ map: rectShadow(), transparent: true, depthWrite: false }));
    this.sheetShadow.position.set(0, -0.025, -0.01);
    this.sheet.visible = this.sheetShadow.visible = false;
    this.world.add(this.sheetShadow, this.sheet);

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

  /** A point on the surface: sphere or flat sheet. h lifts it off the surface. */
  P(lat, lon, h = 0) {
    return this.flat ? new THREE.Vector3((lon / 180) * 2, lat / 90, h) : llToVec(lat, lon, R + h);
  }
  N(lat, lon) { return this.flat ? new THREE.Vector3(0, 0, 1) : llToVec(lat, lon).normalize(); }
  toLL(v) { return this.flat ? { lat: THREE.MathUtils.clamp(v.y * 90, -90, 90), lon: THREE.MathUtils.clamp(v.x * 90, -180, 180) } : vecToLL(v); }
  /** Viewing distance on the globe's scale (flat: height above the sheet + 1), so zoom-based styling is shared. */
  dist() { return this.flat ? this.camera.position.z - this.controls.target.z + R : this.camera.position.length(); }
  centerLL() { return this.flat ? this.toLL(this.controls.target) : vecToLL(this.camera.position); }

  setProjection(flat) {
    flat = !!flat;
    if (flat === this.flat) return;
    const c = this.centerLL(), d = this.dist();
    this.flat = flat;
    this.sphere.visible = !flat; this.atmo.visible = !flat && this.surface === 'satellite';
    this.sheet.visible = this.sheetShadow.visible = flat;
    // Drop streamed tiles; they are rebuilt for the new surface.
    if (this.tiles) { for (const t of this.tiles) if (t.mesh) { t.mesh.geometry.dispose(); t.mesh.material.dispose(); t.tex.dispose(); } this.tileGroup.removeFromParent(); this.tiles = null; }
    const ctl = this.controls;
    this.flight = null;
    if (flat) {
      Object.assign(ctl, { enableRotate: false, enableZoom: true, enablePan: true, screenSpacePanning: true, minDistance: 0.25, maxDistance: 5.6 });
      ctl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
      ctl.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
      const t = this.P(c.lat, c.lon); ctl.target.copy(t);
      this.camera.up.set(0, 1, 0);
      this.camera.position.set(t.x, t.y, Math.min(d - R, 3.4));
    } else {
      Object.assign(ctl, { enableRotate: false, enableZoom: false, enablePan: false, screenSpacePanning: true, minDistance: 1.32, maxDistance: 6 });
      ctl.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
      ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
      ctl.target.set(0, 0, 0);
      this.camera.position.copy(llToVec(c.lat, c.lon).multiplyScalar(Math.max(d, 1.5)));
    }
    this.camera.lookAt(ctl.target);
    ctl.update();
  }

  /** Flat map: fit a set of locations. */
  frameFlat(locs, pad = 1.35) {
    if (!locs.length) return;
    const xs = locs.map((l) => (l.lon / 180) * 2), ys = locs.map((l) => l.lat / 90);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const w = Math.max(0.5, Math.max(...xs) - Math.min(...xs)) * pad, h = Math.max(0.35, Math.max(...ys) - Math.min(...ys)) * pad;
    const tan = Math.tan((this.camera.fov * DEG) / 2);
    const hgt = Math.min(5.4, Math.max(w / (2 * tan * (this.w / this.h)), h / (2 * tan)));
    this.flyTo(cy * 90, cx * 90, hgt + R);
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
    // iOS/iPadOS Safari caps a canvas at 16.7M pixels and kills tabs that use too much memory, so
    // touch devices paint at 4K (8192x4096 is 33.5M pixels and blanks or crashes the tab there).
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    this.paintHi = this.hiRes && !ios && !matchMedia('(pointer: coarse)').matches;
    const [day, topo] = await Promise.all(['tex/earth-blue-marble.jpg', 'tex/earth-topology.png'].map((f) => loadImage(this.base + f)));
    this.dayTex = this.texFrom(day);
    this.topoTex = this.texFrom(topo, false);
    if (this.paintHi) {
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

  /** Country borders (Natural Earth 1:50m), as lines shared by two countries. */
  borders() {
    return (this._borders ||= fetch(countriesUrl).then((r) => r.json()).then((topo) => {
      const m = mesh(topo, topo.objects.countries, (a, b) => a !== b);
      return m.coordinates;
    }));
  }

  /** Paints an equirectangular texture for the relief and atlas styles in the given palette. */
  async paint(style, pal) {
    const polys = await this.landPolys().catch(() => null);
    const W = this.paintHi ? 8192 : 4096, H = W / 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    if (!g) throw new Error('canvas unavailable');
    g.fillStyle = pal.sea; g.fillRect(0, 0, W, H);
    if (style === 'lines') return this.paintLines(c, g, W, H, polys);
    if (style === 'dots') return this.paintDots(c, g, W, H, pal, polys);
    const fancy = style === 'neon' || style === 'gradient' || style === 'foil' || style === 'watercolour';
    if (fancy && pal.sea2 && pal.sea2 !== pal.sea) {
      // Deep at the poles, lighter toward the equator.
      const sg = g.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, pal.sea); sg.addColorStop(0.5, pal.sea2); sg.addColorStop(1, pal.sea);
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
    }
    if (style === 'watercolour') washes(g, W, H, pal.sea, 260, 0.06);

    // Land fill: hillshade (relief) or flat colour (atlas), clipped to the vector coastline.
    const shade = style === 'relief' ? await (this._shade ||= loadImage(`${this.base}tex/relief-${this.paintHi ? 8 : 4}k.jpg`)).catch(() => null) : null;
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
      if (style === 'engraved') {
        // Engraved: hatched sea and rippled water lines around every coast, like an old copperplate chart.
        g.strokeStyle = pal.coast; g.globalAlpha = 0.28; g.lineWidth = W / 8192;
        for (let y = 0; y < H; y += W / 1600) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        for (const [lw, a] of [[22, 0.1], [14, 0.16], [8, 0.24], [4, 0.36]]) { g.globalAlpha = a; g.lineWidth = (W / 8192) * lw; g.stroke(path); }
        g.globalAlpha = 1;
      }
      g.save(); g.clip(path, 'evenodd');
    }
    if (style === 'gradient' || style === 'foil') {
      // Repeat the gradient across longitude so it meets itself at the date line.
      const lg = g.createLinearGradient(0, 0, W, H * 0.6), bands = style === 'foil' ? 6 : 2;
      for (let k = 0; k <= bands * 2; k++) lg.addColorStop(k / (bands * 2), k % 2 ? pal.land2 : pal.land);
      g.fillStyle = lg;
    } else g.fillStyle = pal.land;
    g.fillRect(0, 0, W, H);
    if (style === 'watercolour') { washes(g, W, H, pal.land2, 420, 0.1); washes(g, W, H, pal.land, 300, 0.12); }
    if (style === 'foil' || style === 'watercolour') grain(g, W, H, style === 'foil' ? 0.22 : 0.12, style === 'foil' ? 'overlay' : 'multiply');
    if (style === 'engraved') {
      // Faint paper grain on land.
      const n = document.createElement('canvas'); n.width = n.height = 256; const ng = n.getContext('2d'); const id = ng.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 60; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      ng.putImageData(id, 0, 0); g.globalAlpha = 0.08; g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, W, H);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    if (shade) {
      // Hillshade baked offline from NASA 10K topography; 50% grey is flat, so soft-light keeps the palette colour.
      // Hard-light keeps 50% grey neutral and still shades a pure white plaster (soft-light can't darken white).
      g.globalCompositeOperation = pal.dark ? 'overlay' : 'hard-light';
      g.imageSmoothingQuality = 'high'; g.globalAlpha = pal.dark ? 1 : 0.65; g.drawImage(shade, 0, 0, W, H); g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    if (polys && style === 'watercolour') {
      // Pigment pools at the edge of a wash: a soft darker rim just inside the coast.
      g.save(); g.clip(path, 'evenodd'); g.strokeStyle = pal.coast; g.globalAlpha = 0.18; g.lineWidth = (W / 8192) * 9; g.stroke(path);
      g.globalAlpha = 0.25; g.lineWidth = (W / 8192) * 3; g.stroke(path); g.restore(); g.globalAlpha = 1;
    }
    if (polys && (style === 'neon' || style === 'gradient' || style === 'foil')) {
      g.restore();
      // Glow: thick soft strokes drawn small and scaled up (cheap blur), then a crisp bright line on top.
      const k = 8, gc = document.createElement('canvas'); gc.width = W / k; gc.height = H / k;
      const gg = gc.getContext('2d'); gg.scale(1 / k, 1 / k); gg.strokeStyle = pal.coast; gg.lineJoin = 'round';
      const glow = style === 'neon' ? [[90, 0.10], [44, 0.18], [18, 0.35]] : style === 'gradient' ? [[40, 0.12], [16, 0.2]] : [[30, 0.12]];
      for (const [lw, a] of glow) { gg.globalAlpha = a; gg.lineWidth = (W / 8192) * lw; gg.stroke(path); }
      g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(gc, 0, 0, W, H); g.restore();
      g.strokeStyle = pal.coast; g.lineJoin = 'round'; g.lineWidth = (W / 8192) * (style === 'neon' ? 1.8 : 1.2); g.globalAlpha = style === 'neon' ? 1 : 0.8;
      g.stroke(path); g.globalAlpha = 1;
      if (style === 'neon') {
        g.strokeStyle = pal.coast; g.globalAlpha = 0.07; g.lineWidth = W / 4096;
        for (let lon = -180; lon <= 180; lon += 15) { const x = ((lon + 180) / 360) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
        for (let lat = -75; lat <= 75; lat += 15) { const y = ((90 - lat) / 180) * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        g.globalAlpha = 1;
      }
    } else if (polys) {
      g.restore();
      g.strokeStyle = pal.coast; g.lineJoin = 'round';
      g.lineWidth = (W / 8192) * (style === 'atlas' ? 1.6 : style === 'engraved' ? 2.2 : style === 'outline' ? 0.9 : 1.1);
      g.globalAlpha = style === 'relief' ? 0.55 : style === 'flat' ? 0.35 : style === 'outline' ? 0.7 : 0.9;
      g.stroke(path); g.globalAlpha = 1;
      if (style === 'outline') {
        // Fine country borders, drawn at -360/0/+360 so lines crossing the date line stay whole.
        const lines = await this.borders().catch(() => []), bp = new Path2D();
        for (const line of lines) {
          const pts = []; let off = 0, prev = line[0][0];
          for (const [lon, lat] of line) { if (lon - prev > 180) off -= 360; else if (prev - lon > 180) off += 360; prev = lon; pts.push([lon + off, lat]); }
          for (const shift of [-360, 0, 360]) pts.forEach(([lon, lat], k) => { const x = ((lon + shift + 180) / 360) * W, y = ((90 - lat) / 180) * H; k ? bp.lineTo(x, y) : bp.moveTo(x, y); });
        }
        g.lineJoin = 'round'; g.lineWidth = (W / 8192) * 0.8; g.globalAlpha = 0.5; g.stroke(bp); g.globalAlpha = 1;
      }
    }
    if (style === 'atlas') {
      g.strokeStyle = pal.grat; g.lineWidth = W / 4096;
      for (let lon = -180; lon <= 180; lon += 15) { const x = ((lon + 180) / 360) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let lat = -75; lat <= 75; lat += 15) { const y = ((90 - lat) / 180) * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    }
    if (style === 'watercolour') grain(g, W, H, 0.1, 'multiply');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  /** Line mask for the outline terrain: white coastlines and country borders on black (baked offline). */
  async paintLines(c, g, W, H, polys) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineJoin = 'round';
    const ring = (path, line, close) => {
      const pts = []; let off = 0, prev = line[0][0];
      for (const [lon, lat] of line) { if (lon - prev > 180) off -= 360; else if (prev - lon > 180) off += 360; prev = lon; pts.push([lon + off, lat]); }
      for (const shift of [-360, 0, 360]) { pts.forEach(([lon, lat], k) => { const x = ((lon + shift + 180) / 360) * W, y = ((90 - lat) / 180) * H; k ? path.lineTo(x, y) : path.moveTo(x, y); }); if (close) path.closePath(); }
    };
    const coast = new Path2D(); for (const poly of polys || []) for (const r of poly) ring(coast, r, true);
    g.lineWidth = (W / 8192) * 1.6; g.stroke(coast);
    const bp = new Path2D(); for (const l of await this.borders().catch(() => [])) ring(bp, l, false);
    g.lineWidth = (W / 8192) * 1.2; g.globalAlpha = 0.85; g.stroke(bp); g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); return t;
  }

  /** Dot matrix: land drawn as a grid of round dots, latitude-corrected so they stay round on the globe. */
  paintDots(c, g, W, H, pal, polys) {
    const mw = 1440, mh = 720, m = document.createElement('canvas'); m.width = mw; m.height = mh;
    const mg = m.getContext('2d');
    if (polys) {
      mg.fillStyle = '#000';
      for (const poly of polys) for (const ring of poly) {
        const pts = []; let off = 0, prev = ring[0][0];
        for (const [lon, lat] of ring) { if (lon - prev > 180) off -= 360; else if (prev - lon > 180) off += 360; prev = lon; pts.push([lon + off, lat]); }
        const wrap = Math.round((pts[pts.length - 1][0] - pts[0][0]) / 360);
        if (wrap) { const pole = pts.reduce((a, p) => a + p[1], 0) < 0 ? -90 : 90; pts.push([pts[pts.length - 1][0], pole], [pts[0][0], pole]); }
        for (const shift of [-360, 0, 360]) { mg.beginPath(); pts.forEach(([lon, lat], k) => { const x = ((lon + shift + 180) / 360) * mw, y = ((90 - lat) / 180) * mh; k ? mg.lineTo(x, y) : mg.moveTo(x, y); }); mg.closePath(); mg.fill('evenodd'); }
      }
    }
    const mask = mg.getImageData(0, 0, mw, mh).data;
    const step = 0.9; // degrees of latitude between rows
    g.fillStyle = pal.dark ? pal.coast : pal.ink;
    for (let lat = -88; lat <= 88; lat += step) {
      const k = Math.cos(lat * DEG), dl = step / Math.max(k, 0.08);
      const y = ((90 - lat) / 180) * H, ry = (W / 360) * step * 0.3, rx = ry / Math.max(k, 0.08);
      for (let lon = -180 + (Math.round((lat + 90) / step) % 2) * dl / 2; lon < 180; lon += dl) {
        const mx = Math.floor(((lon + 180) / 360) * mw), my = Math.floor(((90 - lat) / 180) * mh);
        if (mask[(my * mw + mx) * 4 + 3] > 128) { g.beginPath(); g.ellipse(((lon + 180) / 360) * W, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
      }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  /** Add the live earth/water recolour to a material. rect maps its UVs into the world map (for tiles). */
  recolour(mat, rect = [0, 0, 1, 1]) {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.rc, { uRect: { value: new THREE.Vector4(...rect) }, uLineTex: this.lineTexU, uCubic: this.cubicU });
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform sampler2D uMask, uLines; uniform float uOn, uSat, uLift, uLandAmt, uSeaAmt, uLineOn, uLineGrad, uLandA, uSeaA; uniform vec3 uLandD, uSeaD, uLandTo, uSeaTo, uLineA, uLineB; uniform vec4 uRect;
uniform sampler2D uPrev; uniform float uMix, uTime, uLineTex, uCubic; uniform vec3 uGlowC;
// Smooth (B-spline) magnification: up close the terrain image softens instead of showing square pixels.
vec4 tfCubic(sampler2D t, vec2 uv) {
  vec2 ts = vec2(textureSize(t, 0)), st = uv * ts - 0.5, i = floor(st), f = st - i;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (-f3 + 3.0 * f2 - 3.0 * f + 1.0) / 6.0, w1 = (3.0 * f3 - 6.0 * f2 + 4.0) / 6.0, w2 = (-3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0) / 6.0, w3 = f3 / 6.0;
  vec2 g0 = w0 + w1, g1 = w2 + w3, h0 = (i - 0.5 + w1 / g0) / ts, h1 = (i + 1.5 + w3 / g1) / ts;
  return g0.y * (g0.x * texture2D(t, vec2(h0.x, h0.y)) + g1.x * texture2D(t, vec2(h1.x, h0.y))) + g1.y * (g0.x * texture2D(t, vec2(h0.x, h1.y)) + g1.x * texture2D(t, vec2(h1.x, h1.y)));
}
vec3 dGlow;
float tfH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float tfN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(tfH(i), tfH(i + vec3(1, 0, 0)), f.x), mix(tfH(i + vec3(0, 1, 0)), tfH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(tfH(i + vec3(0, 0, 1)), tfH(i + vec3(1, 0, 1)), f.x), mix(tfH(i + vec3(0, 1, 1)), tfH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float tfF(vec3 p) { float v = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { v += a * tfN(p); p = p * 2.07 + 1.3; a *= 0.5; } return v; }`)
        .replace('#include <map_fragment>', `#ifdef USE_MAP
vec4 sampledDiffuseColor = uCubic > 0.5 ? tfCubic(map, vMapUv) : texture2D(map, vMapUv);
diffuseColor *= sampledDiffuseColor;
#endif
dGlow = vec3(0.0);
#ifdef USE_MAP
vec2 wUv = uRect.xy + vMapUv * uRect.zw;
if (uMix < 0.999) {
  // Dreamy terrain change: drifting noise on the sphere (no seam at the date line) plus a slow
  // top-to-bottom wave; the new surface blooms in behind a pearly seam that sparkles.
  float la = (wUv.y - 0.5) * 3.14159265, lo = wUv.x * 6.2831853;
  vec3 sp = vec3(cos(la) * cos(lo), sin(la), cos(la) * sin(lo));
  float n = clamp((tfF(sp * 1.35 + vec3(0.0, uTime * 0.04, 0.0)) - 0.25) / 0.5, 0.0, 1.0);
  float s = 0.55 * n + 0.45 * (0.5 - 0.5 * sp.y);
  float edge = uMix * 1.6 - 0.3;
  float k = smoothstep(edge + 0.16, edge - 0.16, s);
  vec4 pv = texture2D(uPrev, wUv);
  diffuseColor.rgb = mix(pv.rgb, diffuseColor.rgb, k);
}
if (uOn > 0.5) {
  float lm = smoothstep(0.3, 0.7, texture2D(uMask, uRect.xy + vMapUv * uRect.zw).r);
  if (uSat > 0.5) {
    // Lighter, softer satellite: open up the midtones and lift the deep navy ocean toward a calm blue.
    vec3 g0 = pow(max(diffuseColor.rgb, 0.0), vec3(1.0 - 0.3 * uLift));
    float l0 = dot(g0, vec3(0.2126, 0.7152, 0.0722));
    vec3 seaLift = mix(g0, vec3(0.15, 0.35, 0.56) * (0.75 + l0 * 1.6), 0.55 * uLift);
    diffuseColor.rgb = mix(seaLift, g0 * (1.0 + 0.12 * uLift), lm);
    float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    vec3 c = mix(diffuseColor.rgb, uSeaTo * clamp(0.5 + l * 3.2, 0.0, 1.7), uSeaAmt * (1.0 - lm));
    diffuseColor.rgb = mix(c, uLandTo * clamp(0.3 + l * 2.6, 0.0, 1.9), uLandAmt * lm);
  } else {
    // Painted globes: scale each texel by target/baked so relief and lines keep their shading in any colour.
    diffuseColor.rgb = max(diffuseColor.rgb * mix(uSeaD, uLandD, lm), 0.0);
  }
}
float fillA = 1.0;
if (uLandA < 0.999 || uSeaA < 0.999) {
  float lmA = smoothstep(0.3, 0.7, texture2D(uMask, uRect.xy + vMapUv * uRect.zw).r);
  fillA = mix(uSeaA, uLandA, lmA);
  diffuseColor.a *= fillA;
}
if (uLineOn * uLineTex > 0.002) {
  float ln = texture2D(uLines, wUv).r * uLineOn * uLineTex;
  diffuseColor.a = max(diffuseColor.a, clamp(ln * 1.3, 0.0, 1.0));
  // Gradient repeats twice round the globe and once pole to pole, so it meets itself at the date line.
  float gt = 0.5 + 0.5 * sin(wUv.x * 12.566371 + wUv.y * 3.14159 * 1.5);
  vec3 lc = mix(uLineA, uLineB, gt * uLineGrad);
  diffuseColor.rgb = mix(diffuseColor.rgb, lc, clamp(ln * 1.15, 0.0, 1.0));
}
#endif`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += dGlow;`);
    };
    return mat;
  }

  /** Earth and water colours, applied live. tint: on satellite, how strongly to tint land / sea. */
  async setColours({ land, sea, tintLand = 0, tintSea = 0 }) {
    const rc = this.rc;
    if (!rc.uMask.value) { this._maskP ||= this.landMask(); rc.uMask.value = await this._maskP; }
    const b = this.baked || { land, sea }, lin = (h) => new THREE.Color(h);
    const d = (to, from) => { const a = lin(to), f = lin(from), q = (x, y) => x / Math.max(y, 0.02); return new THREE.Vector3(q(a.r, f.r), q(a.g, f.g), q(a.b, f.b)); };
    this._landD = d(land, b.land); this._seaD = d(sea, b.sea);
    if (!(performance.now() < (this.glideUntil || 0))) { rc.uLandD.value.copy(this._landD); rc.uSeaD.value.copy(this._seaD); }
    rc.uLandTo.value.set(land); rc.uSeaTo.value.set(sea);
    rc.uLandAmt.value = tintLand; rc.uSeaAmt.value = tintSea;
    rc.uSat.value = this.surface === 'satellite' ? 1 : 0;
    rc.uOn.value = rc.uSat.value ? (tintLand || tintSea || rc.uLift.value > 0 ? 1 : 0) : (rc.uLandD.value.distanceToSquared(ONE) + rc.uSeaD.value.distanceToSquared(ONE) + this._landD.distanceToSquared(ONE) + this._seaD.distanceToSquared(ONE) > 1e-7 ? 1 : 0);
  }

  /** Earth / water fill opacity (0..1). Below 1 the globe turns see-through; outline lines stay solid. */
  async setFillOpacity(land, sea) {
    const rc = this.rc;
    if (!rc.uMask.value) { this._maskP ||= this.landMask(); rc.uMask.value = await this._maskP; }
    this._fillTo = [land, sea];
    if (this.reduced || !this._fillEased) { rc.uLandA.value = land; rc.uSeaA.value = sea; this._fillEased = true; }
    this.syncSee();
  }

  /** Outline colour: { on, a, b, gradient }. Loads the line mask the first time it is needed. */
  async setLines({ on, a, b, gradient }) {
    const rc = this.rc;
    rc.uLineA.value.set(a); rc.uLineB.value.set(b || a); rc.uLineGrad.value = gradient ? 1 : 0;
    const want = on && this.surface === 'outline';
    if (want && !this._linesTex) {
      this._linesP ||= loadImage(`${this.base}tex/terrain-lines-${this.paintHi ? 8 : 4}k.jpg`).then((img) => { const t = this.texFrom(img, false); t.generateMipmaps = true; return t; }).catch(() => null);
      const t = await this._linesP; if (t) { this._linesTex = t; rc.uLines.value = t; }
    }
    this._lineTo = want && this._linesTex ? 1 : 0;
    if (this.reduced || this._lineTo === 0 && rc.uLineOn.value === 0) rc.uLineOn.value = this._lineTo;
    if (want) this.vecLines().then((v) => v && this.colourVecLines()).catch((e) => console.warn('vector lines', e));
    else this.colourVecLines();
  }

  /** Coastlines and borders as real lines on the globe: razor sharp at any zoom and pixel density,
   *  where a line texture goes soft and jaggy up close. The flat map keeps the texture lines. */
  vecLines() {
    return (this._vecP ||= (async () => {
      const [topo, borders] = await Promise.all([fetch(this.touch ? land50Url : landUrl).then((r) => r.json()), this.borders().catch(() => [])]);
      const f = feature(topo, topo.objects.land);
      const polys = f.features.flatMap((x) => (x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates));
      const pos = [], gts = [], h = R * 1.0012;
      const push = (a, b) => {
        if (a[1] < -89.5 || b[1] < -89.5 || (Math.abs(a[0]) > 179.9 && Math.abs(b[0]) > 179.9)) return;
        for (const q of [a, b]) {
          const v = llToVec(q[1], q[0], h); pos.push(v.x, v.y, v.z);
          gts.push(0.5 + 0.5 * Math.sin(((q[0] + 180) / 360) * 12.566371 + ((q[1] + 90) / 180) * Math.PI * 1.5));
        }
      };
      for (const poly of polys) for (const ring of poly) for (let k = 1; k < ring.length; k++) push(ring[k - 1], ring[k]);
      const nCoast = pos.length / 6;
      for (const l of borders) for (let k = 1; k < l.length; k++) push(l[k - 1], l[k]);
      const geo = new LineSegmentsGeometry(); geo.setPositions(pos);
      this._vecGt = new Float32Array(gts); this._vecCoast = nCoast;
      geo.setColors(new Float32Array(gts.length * 3));
      const mat = new LineMaterial({ vertexColors: true, linewidth: 1.25, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
      mat.resolution.set(this.w || 1, this.h || 1);
      const lines = new LineSegments2(geo, mat); lines.frustumCulled = false; lines.renderOrder = 2;
      // Lines on the far side are hidden by an invisible sphere that only writes depth (the globe
      // itself stops writing depth when its fill is see-through).
      const occ = new THREE.Mesh(new THREE.SphereGeometry(R * 0.999, 96, 64), new THREE.MeshBasicMaterial({ colorWrite: false }));
      occ.renderOrder = -1;
      this.vec = { lines, occ, mat, geo };
      this.world.add(occ, lines);
      return this.vec;
    })());
  }
  colourVecLines() {
    const v = this.vec; if (!v) return;
    const rc = this.rc, a = rc.uLineA.value, b = rc.uLineB.value, gr = rc.uLineGrad.value, gt = this._vecGt;
    const ia = v.geo.attributes.instanceColorStart.data, arr = ia.array, n = gt.length;
    for (let i = 0; i < n; i++) {
      const t = gt[i] * gr;
      arr[i * 3] = (a.r + (b.r - a.r) * t); arr[i * 3 + 1] = (a.g + (b.g - a.g) * t); arr[i * 3 + 2] = (a.b + (b.b - a.b) * t);
    }
    ia.needsUpdate = true;
  }
  /** Show vector lines on the globe, texture lines on the flat map; follow the outline fade. */
  stepVecLines() {
    const v = this.vec, on = this.rc.uLineOn.value;
    const use = !!v && !this.flat;
    this.lineTexU.value = use ? 0 : 1;
    if (!v) return;
    // Coastlines float a little above the globe: they hand over to the street map close in.
    const alt = this.camera.position.length() - R, close = Math.min(1, Math.max(0, (alt - 0.004) / 0.01));
    const show = use && on * close > 0.002;
    v.lines.visible = v.occ.visible = show;
    if (show) { v.mat.opacity = Math.min(1, on) * close; v.mat.linewidth = (this.touch ? 1.15 : 1.25); }
  }
  syncSee() {
    const rc = this.rc, t = this._fillTo || [1, 1], m = this.sphere.material;
    const see = Math.min(rc.uLandA.value, rc.uSeaA.value, t[0], t[1]) < 0.999;
    if (m.transparent !== see) { m.transparent = see; m.depthWrite = !see; m.needsUpdate = true; }
  }
  /** Ease outline and fill opacity, and run the terrain morph. Called every frame. */
  stepSurface(now, dt) {
    const rc = this.rc, k = 1 - Math.exp(-dt * 2.6);
    if (this._fillTo) {
      const [l, sv] = this._fillTo; let moved = false;
      for (const [u, v] of [[rc.uLandA, l], [rc.uSeaA, sv]]) { const d = v - u.value; if (Math.abs(d) > 0.002) { u.value += d * k; moved = true; } else if (u.value !== v) { u.value = v; moved = true; } }
      if (moved) this.syncSee();
    }
    if (this._lineTo != null) { const d = this._lineTo - rc.uLineOn.value; rc.uLineOn.value = Math.abs(d) > 0.002 ? rc.uLineOn.value + d * k : this._lineTo; }
    this.stepVecLines();
    rc.uTime.value = now / 1000;
    if (this._landD && now < (this.glideUntil || 0) + 400) { const g = 1 - Math.exp(-dt * 3.2); rc.uLandD.value.lerp(this._landD, g); rc.uSeaD.value.lerp(this._seaD, g); }
    else if (this._landD && (!rc.uLandD.value.equals(this._landD) || !rc.uSeaD.value.equals(this._seaD))) { rc.uLandD.value.copy(this._landD); rc.uSeaD.value.copy(this._seaD); } // land exactly, even on slow frames
    if (this.morph) {
      const t = Math.min(1, (now - this.morph.t0) / this.morph.dur);
      rc.uMix.value = t * t * (3 - 2 * t);
      if (t >= 1) { rc.uMix.value = 1; const old = this.morph.old; this.morph = null; if (old && old !== this.painted) old.dispose(); }
    }
  }

  async landMask(mw = 2048) {
    const polys = await this.landPolys().catch(() => null);
    const mh = mw / 2, m = document.createElement('canvas'); m.width = mw; m.height = mh;
    const mg = m.getContext('2d'); mg.fillStyle = '#000'; mg.fillRect(0, 0, mw, mh); mg.fillStyle = '#fff';
    if (polys) for (const poly of polys) for (const ring of poly) {
      const pts = []; let off = 0, prev = ring[0][0];
      for (const [lon, lat] of ring) { if (lon - prev > 180) off -= 360; else if (prev - lon > 180) off += 360; prev = lon; pts.push([lon + off, lat]); }
      const wrap = Math.round((pts[pts.length - 1][0] - pts[0][0]) / 360);
      if (wrap) { const pole = pts.reduce((a, p) => a + p[1], 0) < 0 ? -90 : 90; pts.push([pts[pts.length - 1][0], pole], [pts[0][0], pole]); }
      for (const shift of [-360, 0, 360]) { mg.beginPath(); pts.forEach(([lon, lat], k) => { const x = ((lon + shift + 180) / 360) * mw, y = ((90 - lat) / 180) * mh; k ? mg.lineTo(x, y) : mg.moveTo(x, y); }); mg.closePath(); mg.fill('evenodd'); }
    }
    let t;
    if (mw > 2048) {
      // One byte per texel: a sharp mask without four times the memory.
      const src = mg.getImageData(0, 0, mw, mh).data, red = new Uint8Array(mw * mh);
      for (let y = 0; y < mh; y++) { const row = (mh - 1 - y) * mw; for (let x = 0; x < mw; x++) red[y * mw + x] = src[(row + x) * 4]; }
      t = new THREE.DataTexture(red, mw, mh, THREE.RedFormat); t.needsUpdate = true;
      m.width = m.height = 0;
    } else t = new THREE.CanvasTexture(m);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
    if (mw === 2048) {
      // Start small so the first frame is quick, then swap in a sharp mask so coast colours stay crisp up close.
      setTimeout(() => this.landMask(this.touch ? 4096 : 8192).then((hi) => {
        const rc = this.rc; if (rc.uMask.value !== t) { hi.dispose(); return; }
        this.renderer.initTexture(hi); rc.uMask.value = hi; t.dispose();
      }).catch(() => {}), 2500);
    }
    return t;
  }

  async setSurface(style, pal) {
    const token = (this.surfaceToken = {});
    this.surface = style;
    await this.ready;
    const m = this.sphere.material;
    const old = this.painted;
    if (style === 'satellite') {
      this.painted = null; this.baked = null;
      m.map = this.dayTex; m.bumpMap = this.topoTex; m.bumpScale = 3; m.roughness = 0.9; m.toneMapped = true;
      m.emissive.set('#000000'); m.emissiveMap = null;
      this.atmo.visible = !this.flat; this.atmo.material.uniforms.col.value.set(pal.dark ? '#7f9cc0' : '#bcd3ea');
      this.amb.intensity = 1.1; this.key.intensity = 2.6; this.fill.intensity = 0.7;
    } else {
      let painted, baked = { land: pal.land, sea: pal.sea };
      // Terrain styles come pre-painted (tools/bake-terrain.cjs) in the Plaster palette and are
      // recoloured live in the shader, so loading and Light/Dark never repaint 33M pixels.
      if (BAKED.has(style)) {
        const img = await loadImage(`${this.base}tex/terrain-${style}-${this.paintHi ? 8 : 4}k.jpg`).catch(() => null);
        if (img) { painted = this.texFrom(img); baked = BAKE_PAL; }
      }
      if (!painted) try { painted = await this.paint(style, pal); } catch (e) { console.warn('paint failed, using satellite', e); if (this.surfaceToken === token) return this.setSurface('satellite', pal); return; }
      if (this.surfaceToken !== token) { painted.dispose(); return; }
      this.painted = painted;
      this.baked = baked;
      if (old === painted) return;
      if (old && !this.reduced) {
        if (this.morph?.old && this.morph.old !== old) this.morph.old.dispose();
        this.rc.uPrev.value = old; this.rc.uMix.value = 0; this.morph = { t0: performance.now(), dur: 1900, old };
      }
      // Painted styles skip tone mapping so palette colours land exactly as specified.
      m.map = this.painted; m.bumpMap = null; m.roughness = 1; m.toneMapped = false;
      // Neon coasts glow on the night side too; foil and gradients get a little lift.
      const em = style === 'neon' ? 0.7 : style === 'foil' ? 0.25 : style === 'gradient' && pal.dark ? 0.35 : 0;
      m.emissive.set(em ? '#ffffff' : '#000000'); m.emissiveMap = em ? this.painted : null; m.emissiveIntensity = em || 1;
      this.atmo.visible = false;
      const flatLit = style !== 'relief';
      this.amb.intensity = flatLit ? 1.95 : 1.3; this.key.intensity = flatLit ? 1.15 : 1.9; this.fill.intensity = 0.15;
    }
    m.needsUpdate = true;
    if (old && old !== this.painted && this.morph?.old !== old) old.dispose();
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
        for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) pts.push(this.P(90 - (j + a / 6) * 45, -180 + (i + b / 6) * 45));
        this.tiles.push({ i, j, lat, lon, c: llToVec(lat, lon).normalize(), pts, mesh: null, tex: null, loading: false, used: 0 });
      }
    }
    const dist = this.dist();
    // Satellite streams the full 21600 px imagery. On phones and tablets the painted terrains are
    // held at 4K in one texture (Safari's memory limits), so close up they stream 8K tiles instead.
    const rc = this.rc;
    const src = this.surface === 'satellite' ? 'bm'
      : this.touch && BAKED.has(this.surface) && this.painted && !this.morph && rc.uLandA.value > 0.99 && rc.uSeaA.value > 0.99 ? `tiles/${this.surface}` : null;
    const want = !!src && dist < (this.flat ? 2.2 : 2.7);
    const cLL = this.centerLL(), camDir = llToVec(cLL.lat, cLL.lon).normalize();
    let loading = this.tiles.filter((t) => t.loading).length;
    // A tile is needed if any of its sample points is on screen and facing us, or the screen centre lands on it.
    const camPos = this.camera.position, p = new THREE.Vector3();
    const onScreen = (t) => t.pts.some((v) => {
      if (!this.flat && v.dot(p.copy(camPos).sub(v)) <= 0) return false;
      p.copy(v).project(this.camera);
      return Math.abs(p.x) <= 1.1 && Math.abs(p.y) <= 1.1;
    });
    const centre = cLL;
    const ci = Math.min(7, Math.floor((centre.lon + 180) / 45)), cj = Math.min(3, Math.floor((90 - centre.lat) / 45));
    // Nearest tiles first.
    const order = [...this.tiles].sort((a, b) => b.c.dot(camDir) - a.c.dot(camDir));
    for (const t of order) {
      if (t.mesh && t.src !== src) { this.tileGroup.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose(); t.tex.dispose(); t.mesh = null; t.tex = null; }
      // A tile spans 45 degrees; its centre can sit well behind the limb while an edge is visible.
      const vis = want && ((t.i === ci && t.j === cj) || onScreen(t));
      if (vis) {
        t.used = now;
        if (!t.tex && !t.loading && loading < 3 && !(this.userActive || this.spin?.coasting)) {
          t.loading = true; loading++;
          const tsrc = src;
          loadImage(`${this.base}tex/${tsrc}/${t.j}-${t.i}.jpg`).then((img) => {
            t.loading = false;
            if (!this.tiles || tsrc !== (this.surface === 'satellite' ? 'bm' : `tiles/${this.surface}`)) return;
            t.tex = this.texFrom(img); t.src = tsrc;
            this.renderer.initTexture(t.tex); // upload now, not in the middle of a later frame
            // No bump here: the full-res imagery already carries its own terrain shading.
            // Painted tiles match the globe's own unlit, untoned look.
            const painted = tsrc !== 'bm';
            const mat = this.recolour(new THREE.MeshStandardMaterial({ map: t.tex, roughness: painted ? 1 : 0.9, metalness: 0, toneMapped: !painted, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), [t.i / 8, 1 - (t.j + 1) / 4, 1 / 8, 1 / 4]);
            const geo = this.flat ? new THREE.PlaneGeometry(0.5, 0.5) : new THREE.SphereGeometry(R, 64, 64, t.i * Math.PI / 4, Math.PI / 4, t.j * Math.PI / 4, Math.PI / 4);
            t.mesh = new THREE.Mesh(geo, mat);
            if (this.flat) t.mesh.position.copy(this.P(t.lat, t.lon, 0.0004));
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
    this.vec?.mat.resolution.set(w, h);
  }

  // ---------- Routes ----------
  setRoutes(locs, opts, color) {
    for (const r of this.routes) { r.line.geometry.dispose(); r.line.material.dispose(); }
    this.routeGroup.clear(); this.routes = [];
    this.routeColor.set(color);
    if (!opts.show || locs.length < 2) return;
    const N = 96;
    for (let i = 0; i < locs.length - 1; i++) {
      const pts = [];
      if (this.flat) {
        // Flat map: a gentle bow in the plane of the map, bending to the left of travel.
        const a = this.P(locs[i].lat, locs[i].lon, 0.003), b = this.P(locs[i + 1].lat, locs[i + 1].lon, 0.003);
        const d = b.clone().sub(a), ctl = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(-d.y, d.x, 0).multiplyScalar(0.5 * opts.arc));
        for (let j = 0; j <= N; j++) { const t = j / N, u = 1 - t; pts.push(u * u * a.x + 2 * u * t * ctl.x + t * t * b.x, u * u * a.y + 2 * u * t * ctl.y + t * t * b.y, 0.003); }
      } else {
        const a = llToVec(locs[i].lat, locs[i].lon), b = llToVec(locs[i + 1].lat, locs[i + 1].lon);
        const ang = a.angleTo(b);
        const lift = 0.004 + ang * 0.22 * opts.arc;
        for (let j = 0; j <= N; j++) {
          const t = j / N;
          const p = slerp(a, b, t).multiplyScalar(R + 0.003 + Math.sin(Math.PI * t) * lift);
          pts.push(p.x, p.y, p.z);
        }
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
  /** Replay the rise for every model, one after another, starting at t0. */
  regrow(t0, gap = 140) { this.models.forEach((m, k) => { m.born = t0 + k * gap; }); }
  setModels(items, size = 1) {
    this.modelGroup.clear(); this.models = [];
    this.modelSize = size;
    for (const it of items) {
      const n = this.N(it.lat, it.lon);
      const base = new THREE.Group();
      base.position.copy(this.P(it.lat, it.lon, this.flat ? 0.0005 : 1e-6));
      base.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; base.add(sh);
      const holder = new THREE.Group();
      holder.position.copy(base.position);
      const b = makeModel(it.building);
      b.rotation.y = 0.6;
      holder.add(b);
      b.traverse((o) => { o.userData.locId = it.id; if (o.material && !o.material.envMap) { o.material.envMap = this.envTex; o.material.needsUpdate = true; } });
      this.modelGroup.add(base, holder);
      this.models.push({ base, holder, id: it.id, born: performance.now() + this.models.length * 90, n });
    }
  }

  // ---------- Camera ----------
  flyTo(lat, lon, dist) {
    if (this.flat) {
      const tgt = this.P(lat, lon);
      this.flight = { flat: true, fromT: this.controls.target.clone(), toT: tgt, fromH: this.camera.position.z, toH: THREE.MathUtils.clamp((dist ?? Math.min(this.dist(), 2.2)) - R, 0.25, 5.4), t0: performance.now(), dur: 1100 };
      return;
    }
    const from = this.camera.position.clone();
    const d = dist ?? Math.min(Math.max(from.length(), 2.2), 3.0);
    // Phones look a little south so the card above the place fits; less so the closer the camera.
    const to = llToVec(lat + (this.w / this.h < 0.8 ? -6 * Math.min(1, (d - 1) / 3) : 0), lon).normalize().multiplyScalar(d);
    this.flight = { from, to, t0: performance.now(), dur: 1400 };
    this.idleSince = performance.now() + 6000;
  }

  pick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const p = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(p, this.camera);
    const hits = this.raycaster.intersectObjects([this.modelGroup, this.flat ? this.sheet : this.sphere], true);
    if (!hits.length) return null;
    const h = hits[0];
    if (h.object.userData.locId) return { locId: h.object.userData.locId };
    return { ll: this.toLL(this.world.worldToLocal(h.point.clone())) };
  }

  /** Screen position + facing factor for a surface point, used by DOM markers. */
  project(v, out) {
    const wp = (this._wp ||= new THREE.Vector3()).copy(v).applyMatrix4(this.world.matrixWorld);
    const toCam = (this._tc ||= new THREE.Vector3()).copy(this.camera.position).sub(wp).normalize();
    out.facing = this.flat ? 1 : toCam.dot(wp) / (wp.length() || 1);
    wp.project(this.camera);
    out.x = (wp.x * 0.5 + 0.5) * this.w; out.y = (-wp.y * 0.5 + 0.5) * this.h; out.z = wp.z;
    return out;
  }

  onFrame(fn) { this.listeners.push(fn); }

  /** Before the reveal: wait for the surface, upload textures and compile shaders, then let two
   *  frames render, so the opening glide never stalls on first-use work. */
  async warm() {
    const t0 = performance.now();
    while (!(this.surface === 'satellite' ? this.sphere.material.map : this.painted) && performance.now() - t0 < 2500) await new Promise((r) => setTimeout(r, 50));
    try {
      this.scene.traverse((o) => { const m = o.material; if (!m) return; for (const mm of [].concat(m)) for (const k of ['map', 'bumpMap']) if (mm[k]) this.renderer.initTexture(mm[k]); });
      if (this.rc?.uMask?.value) this.renderer.initTexture(this.rc.uMask.value);
      // compileAsync can stall on some drivers: never let it hold the reveal for long.
      this.renderer.compile(this.scene, this.camera);
    } catch {}
    for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
    this.quietUntil = performance.now() + 3500; // the quality governor ignores the opening seconds
  }

  /** Keep the globe centred in the space left by an open panel (px on the right / bottom). */
  setInset(x, y) { this.insetTarget = { x, y }; }
  /** Mobile editor sheet: keep the whole globe in the space above it, scaled to fit, so edits show live. */
  setEditorInset(y, left = 0) { this.editorInset = y; this.editorLeft = left; }
  applyInset() {
    const card = this.insetTarget || { x: 0, y: 0 }, ed = this.editorInset || 0;
    const t = { x: card.x, y: Math.max(card.y, ed), l: this.editorLeft || 0 }, c = (this.inset ||= { x: 0, y: 0, z: 1, l: 0 });
    c.x += (t.x - c.x) * 0.14; c.y += (t.y - c.y) * 0.14; c.l += (t.l - c.l) * 0.14;
    // Only the editor sheet shrinks the globe; a location card just shifts it.
    const tz = ed > 0 ? Math.min(1, Math.max(0.4, ((this.h - ed) / this.h) * 0.92)) : 1;
    c.z += (tz - c.z) * 0.14;
    const cam = this.camera;
    if (Math.abs(c.z - 1) > 0.002) cam.zoom = c.z; else cam.zoom = c.z = 1;
    if (Math.abs(c.x) < 0.5 && Math.abs(c.y) < 0.5 && Math.abs(c.l) < 0.5) { if (cam.view) { cam.aspect = this.w / this.h; cam.clearViewOffset(); } else cam.updateProjectionMatrix(); return; }
    // A floating editor on the left pushes the centre right; a card on the right or a sheet below pushes it away.
    cam.aspect = (this.w + c.x + c.l) / (this.h + c.y);
    cam.setViewOffset(this.w + c.x + c.l, this.h + c.y, c.x, c.y, this.w, this.h);
  }

  /** Keep frames smooth: drop resolution (and motion blur) when frames run long, restore when calm. */
  govern(rawDt) {
    const q = this.q, moving = this.userActive || this.spin?.coasting || this.flight;
    if (rawDt > 0.25 || document.hidden || performance.now() < (this.quietUntil || Infinity)) return; // stalls and the opening are not a signal
    q.ema += (rawDt - q.ema) * 0.08;
    q.slowFor = q.ema > 1 / 48 ? q.slowFor + rawDt : 0;
    q.fastFor = q.ema < 1 / 57 && !moving ? q.fastFor + rawDt : 0;
    // Never resize the canvas mid-gesture (that hitches): while moving, shed motion blur first and
    // queue the resolution drop for the moment the globe comes to rest.
    if (q.slowFor > 0.6) { if (moving && !this.blurOff) this.blurOff = true; else q.dropDpr = true; q.slowFor = 0; }
    // On touch screens the canvas is never resized after the opening: a resize the moment a swipe
    // ends reads as a stutter, so phones keep one steady resolution.
    if (this.touch && performance.now() > (this.quietUntil || 0) + 4000) q.dropDpr = false;
    if (q.dropDpr && !moving) { q.dropDpr = false; if (this.dpr > 1) this.setDpr(Math.max(1, this.dpr - 0.25)); }
    else if (!this.touch && q.fastFor > 4 && !moving && this.dpr < this.maxDpr) { this.setDpr(Math.min(this.maxDpr, this.dpr + 0.25)); q.fastFor = 0; }
  }
  setDpr(d) { this.dpr = d; this.renderer.setPixelRatio(d); this.resize(); }

  tick() {
    const now = performance.now();
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    this.govern(rawDt);
    this.stepSurface(now, dt);
    if (this.flight?.flat) {
      const f = this.flight, t = Math.min(1, (now - f.t0) / f.dur), e = ease(t);
      const tg = f.fromT.clone().lerp(f.toT, e), hgt = THREE.MathUtils.lerp(f.fromH, f.toH, e) + Math.sin(Math.PI * e) * 0.25 * f.fromT.distanceTo(f.toT);
      this.controls.target.copy(tg); this.camera.position.set(tg.x, tg.y, hgt);
      if (t >= 1) this.flight = null;
    } else if (this.flight) {
      const f = this.flight, t = Math.min(1, (now - f.t0) / f.dur), e = ease(t);
      const len = THREE.MathUtils.lerp(f.from.length(), f.to.length(), e) + Math.sin(Math.PI * e) * 0.35;
      this.camera.position.copy(slerp(f.from.clone().normalize(), f.to.clone().normalize(), e).multiplyScalar(len));
      this.camera.lookAt(0, 0, 0);
      if (t >= 1) this.flight = null;
    } else if (!this.flat) {
      this.spin.update(dt, now);
    }
    if (this.flat) this.controls.update();
    if (this.flat) {
      // Keep the sheet in view: clamp panning to the map.
      const tg = this.controls.target, cx = THREE.MathUtils.clamp(tg.x, -2, 2), cy = THREE.MathUtils.clamp(tg.y, -1, 1);
      if (cx !== tg.x || cy !== tg.y) { this.camera.position.x += cx - tg.x; this.camera.position.y += cy - tg.y; tg.set(cx, cy, 0); }
    }
    this.applyInset();
    this.updateTiles(now);

    const dist = this.dist();
    // Routes: draw on, then a travelling bead loops along each leg.
    for (const r of this.routes) {
      const p = r.animate ? THREE.MathUtils.clamp((now - r.start) / 1400, 0, 1) : 1;
      const e = ease(p);
      r.line.geometry.instanceCount = Math.max(1, Math.round(r.N * e));
      if (r.line.material.dashed) r.line.material.dashOffset -= dt * 0.03;
      const tt = p < 1 ? e : ((now - r.start - 1400) / 2600) % 1;
      const k = Math.min(r.N, Math.floor(tt * r.N)) * 3;
      r.head.position.set(r.pts[k], r.pts[k + 1], r.pts[k + 2]);
      r.head.scale.setScalar(THREE.MathUtils.clamp((dist - 1) * (dist < 1.32 ? 0.78 : 0.6), 1e-5, 1.4));
      r.head.visible = p > 0;
    }
    // Models keep a readable size at any zoom, rise in on load, and lean toward the top of
    // the screen so the facade reads like a pop-up instead of a roof seen from above.
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const Y = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3(), q = new THREE.Quaternion();
    for (const m of this.models) {
      // Rise from the ground: height grows from nothing with a soft overshoot, footprint settles in.
      const grow = THREE.MathUtils.clamp((now - m.born) / 1150, 0, 1);
      const c1 = 1.25, gb = grow - 1, rise = grow < 1 ? 1 + (c1 + 1) * gb ** 3 + c1 * gb ** 2 : 1;
      const foot = grow < 1 ? 0.82 + 0.18 * ease(Math.min(1, grow * 1.6)) : 1;
      // Constant on-screen size below the old closest zoom, so a model stays a model at street level.
      const alt = Math.max(dist - R, 1e-5), s = 0.0072 * (alt + 0.12 * Math.min(1, alt / 0.32)) * this.modelSize;
      // fade: set by the marker layer when this building would overlap another building or label.
      const fade = m.fade ?? 1, fs = Math.max(1e-5, s * (0.5 + 0.5 * fade));
      m.holder.scale.set(fs * foot, Math.max(1e-5, fs * rise), fs * foot); m.base.scale.setScalar(fs * Math.min(1, grow * 2.2 + 0.001));
      m.holder.visible = m.base.visible = fade > 0.03;
      // On the flat map the camera looks straight down, so models stand up toward the viewer more.
      if (this.flat) up.copy(m.n).multiplyScalar(0.5).add(camUp).normalize();
      else up.copy(m.n).addScaledVector(camUp, 0.45).normalize();
      q.setFromUnitVectors(Y, up);
      m.holder.quaternion.copy(q);
    }
    this.cubicU.value = !this.flat && dist - R < 0.35 ? 1 : 0;
    for (const fn of this.listeners) fn(now, dt);
    // Near and far follow the altitude so street level renders without clipping or depth flicker.
    if (!this.flat) { const alt = Math.max(dist - R, 1e-6), near = Math.min(0.01, alt * 0.2), far = dist + 2; if (Math.abs(this.camera.near - near) > near * 0.05 || this.camera.far !== far) { this.camera.near = near; this.camera.far = far; this.camera.updateProjectionMatrix(); } }
    else if (this.camera.near !== 0.01) { this.camera.near = 0.01; this.camera.far = 100; this.camera.updateProjectionMatrix(); }
    this.renderer.render(this.scene, this.camera);
    // Motion blur while the globe turns: how far the view swung this frame.
    const cp = this.camera.position, pc = this._pc;
    const motion = this.flat || !this.motionBlur || this.blurOff || this.reduced || !pc.lengthSq() ? 0 : cp.angleTo(pc) * Math.max(0.6, 2.2 / cp.length()) + Math.abs(cp.length() - pc.length()) * 0.15;
    pc.copy(cp);
    if (!this.flat) this.blur.apply(this.camera, motion, dt, R);
  }
}

/** Soft pigment blooms: many faint radial blots of one colour (watercolour washes). */
function washes(g, W, H, col, n, a) {
  const [r, gr, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
  let seed = n * 7 + 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = rnd() * H, rad = (0.01 + rnd() * 0.05) * W, al = a * (0.4 + rnd());
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    const dk = rnd() < 0.5 ? 0.82 : 1.12, c = `${Math.min(255, r * dk) | 0},${Math.min(255, gr * dk) | 0},${Math.min(255, b * dk) | 0}`;
    rg.addColorStop(0, `rgba(${c},${al})`); rg.addColorStop(0.7, `rgba(${c},${al * 0.6})`); rg.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
/** Fine paper or foil grain laid over what is drawn. */
function grain(g, W, H, a, op) {
  const n = document.createElement('canvas'); n.width = n.height = 256; const ng = n.getContext('2d'); const id = ng.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() - 0.5) * 110; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  ng.putImageData(id, 0, 0);
  g.save(); g.globalAlpha = a; g.globalCompositeOperation = op; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
}

function slerp(a, b, t) {
  const ang = a.angleTo(b);
  if (ang < 1e-6) return a.clone();
  const s = Math.sin(ang);
  return a.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).add(b.clone().multiplyScalar(Math.sin(t * ang) / s));
}

function rectShadow() {
  const c = document.createElement('canvas'); c.width = 460; c.height = 260;
  const g = c.getContext('2d');
  g.shadowColor = 'rgba(20,24,30,.22)'; g.shadowBlur = 26; g.fillStyle = 'rgba(20,24,30,.12)';
  g.fillRect(30, 30, 400, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
