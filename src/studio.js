// Photo studio for the building library. One small offscreen renderer shoots, on demand:
//  - photos (sky + ground + soft shadow) for cards and info sheets
//  - die-cut sticker cut-outs with a white edge
//  - picker thumbnails
//  - live turntable frames for the "moving photo" marker
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeModel, parseKey } from './library/index.js';

const SKIES = [['#9fb6cc', '#f1e3cf'], ['#d8a07a', '#f6e6d6'], ['#c9d7e2', '#f4ece0'], ['#b9c6cf', '#efe7da'], ['#a9c0b8', '#f2ebe0'], ['#cbb59e', '#f3e9dc']];
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

let st = null;
function studio() {
  if (st) return st;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(1);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9; r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 50 });
  sun.shadow.bias = -0.0006; sun.shadow.radius = 5;
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xdfe8ff, 0x8a7a66, 0.7));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 1 }));
  const shadowOnly = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.22 }));
  for (const g of [ground, shadowOnly]) { g.rotation.x = -Math.PI / 2; g.receiveShadow = true; }
  scene.add(ground, shadowOnly);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 300);
  const skyCache = new Map();
  st = { r, scene, sun, ground, shadowOnly, cam, skyCache, model: null, modelKey: '' };
  return st;
}

function mixHex(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }
function sky(key) {
  const tn = parseKey(key).tint;
  // Tinted (style look) buildings get a backdrop from the same two colours, so photos match the map.
  const s = studio(), pair = tn ? [mixHex(tn[1], tn[0], 0.12), mixHex(tn[1], tn[0], 0.42)] : SKIES[hash(key) % SKIES.length], k = pair.join();
  if (!s.skyCache.has(k)) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, pair[0]); gr.addColorStop(1, pair[1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; s.skyCache.set(k, t);
  }
  return s.skyCache.get(k);
}

/** Render `key` at w×h. mode: photo | cutout | thumb. t: 0..1 orbit phase (live). */
function shoot(key, w, h, mode, t = 0) {
  const s = studio();
  key = parseKey(key).key;
  if (s.modelKey !== key) {
    if (s.model) s.scene.remove(s.model);
    s.model = makeModel(key); s.model.rotation.y = 0.35; s.scene.add(s.model); s.modelKey = key;
    s.model.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  }
  const { height: H, width: W } = s.model.userData;
  s.r.setSize(w, h, false);
  s.cam.aspect = w / h;
  const backdrop = mode === 'photo' || mode === 'live';
  s.scene.background = backdrop ? sky(key) : null;
  const tn = parseKey(key).tint;
  s.ground.material.color.set(tn ? mixHex(tn[1], tn[0], 0.3) : 0xe6e0d4);
  s.ground.visible = backdrop; s.shadowOnly.visible = mode === 'thumb';
  const fit = Math.max(H / (2 * Math.tan(s.cam.fov * Math.PI / 360)), (W * 0.62) / (Math.tan(s.cam.fov * Math.PI / 360) * s.cam.aspect));
  const dist = fit * (mode === 'cutout' ? 1.0 : 1.1) + W * 0.25;
  const a = 0.75 + (mode === 'live' ? Math.sin(t * Math.PI * 2) * 0.35 : 0);
  s.cam.position.set(Math.sin(a) * dist, H * 0.5 + dist * 0.3, Math.cos(a) * dist);
  s.cam.lookAt(0, H * 0.46, 0);
  s.cam.updateProjectionMatrix();
  const sa = mode === 'live' ? t * Math.PI * 2 : 0.9;
  s.sun.position.set(Math.cos(sa) * 8, 12, Math.sin(sa) * 8 + 4);
  s.r.render(s.scene, s.cam);
  return s.r.domElement;
}

const urlCache = new Map();
/** Drop renders of `key` (a custom model finished loading). */
export function forget(key) {
  for (const k of [...urlCache.keys()]) if (k.slice(1) === key) urlCache.delete(k);
  if (st?.modelKey === key) st.modelKey = '';
}
const memo = (k, f) => { if (!urlCache.has(k)) urlCache.set(k, f()); return urlCache.get(k); };

export const photo = (key) => memo(`p${key}`, () => shoot(key, 640, 480, 'photo').toDataURL('image/jpeg', 0.88));
export const thumb = (key) => memo(`t${key}`, () => shoot(key, 200, 200, 'thumb').toDataURL('image/png'));
/** Large preview for the building picker, so colour and style changes are easy to see. */
export const bigThumb = (key) => memo(`b${key}`, () => shoot(key, 440, 440, 'thumb').toDataURL('image/png'));

/** Sticker: crop to the model and add a white die-cut edge plus a soft contact shadow. */
export const cutout = (key) => memo(`c${key}`, () => {
  const src = shoot(key, 480, 480, 'cutout');
  const pad = 18, edge = 7;
  const c = document.createElement('canvas'); c.width = 480 + pad * 2; c.height = 480 + pad * 2;
  const g = c.getContext('2d');
  // White silhouette, stamped in a ring to dilate it.
  const sil = document.createElement('canvas'); sil.width = 480; sil.height = 480;
  const sg = sil.getContext('2d'); sg.drawImage(src, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#fff'; sg.fillRect(0, 0, 480, 480);
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.drawImage(sil, pad + Math.cos(a) * edge, pad + Math.sin(a) * edge); }
  g.drawImage(src, pad, pad);
  // Trim transparent margins.
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const out = document.createElement('canvas'); out.width = Math.max(1, x1 - x0 + 4); out.height = Math.max(1, y1 - y0 + 4);
  out.getContext('2d').drawImage(c, -x0 + 2, -y0 + 2);
  return out.toDataURL('image/png');
});

/** Draw one frame of the turntable clip for `key` into a 2D canvas. */
export function liveFrame(key, ctx, t) {
  const c = ctx.canvas;
  ctx.drawImage(shoot(key, c.width, c.height, 'live', t), 0, 0);
}
