// Building library registry. Keys:
//   lm:<landmark>                      a real landmark miniature
//   g:<archetype>:<variant>[:<colour>] a generic building (variant 0-3, optional hex colour)
//   m:<id>                             your own glTF model (see custom.js)
import * as THREE from 'three';
import { Kit, PALETTE } from './kit.js';
import { LANDMARKS as L1, CITY_LANDMARKS as C1 } from './landmarks.js';
import { LANDMARKS2, CITY_LANDMARKS2 } from './landmarks2.js';
import { GENERIC as G1, CATEGORIES as CAT1 } from './generic.js';
import { GENERIC2, CATEGORIES2 } from './generic2.js';
import { LANDMARKS3, CITY_LANDMARKS3 } from './landmarks3.js';
import { GENERIC3 } from './generic3.js';

const LANDMARKS = { ...L1, ...LANDMARKS2, ...LANDMARKS3 };
const GENERIC = { ...G1, ...GENERIC2, ...GENERIC3 };
const CATEGORIES = [...CAT1, ...CATEGORIES2.filter((c) => !CAT1.includes(c))];
const CITY_LANDMARKS = { ...C1 };
for (const [c, ids] of [...Object.entries(CITY_LANDMARKS2), ...Object.entries(CITY_LANDMARKS3)]) CITY_LANDMARKS[c] = [...new Set([...(CITY_LANDMARKS[c] || []), ...ids])].filter((id) => LANDMARKS[id]);
for (const c of Object.keys(CITY_LANDMARKS)) { CITY_LANDMARKS[c] = CITY_LANDMARKS[c].filter((id) => LANDMARKS[id]); if (!CITY_LANDMARKS[c].length) delete CITY_LANDMARKS[c]; }

export { LANDMARKS, CITY_LANDMARKS, GENERIC, CATEGORIES, PALETTE };
export const VARIANTS = 4;

const LEGACY = { tower: 'g:office:0', arena: 'g:arena:0', cafe: 'g:storefront:0', museum: 'g:museum:0', pavilion: 'g:villa:0', townhouse: 'g:townhouses:0' };
const TARGET = { tall: 7.5, mid: 4.8, low: 3.2 };

export function parseKey(key = '') {
  // A map-wide building tint rides on the key as ~#dark~#light, so tinted models and their
  // photos are cached apart from the originals.
  const [k0, ta, tb] = String(key).split('~');
  const tint = /^#[0-9a-f]{6}$/i.test(ta || '') && /^#[0-9a-f]{6}$/i.test(tb || '') ? [ta, tb] : null;
  const p = parseBase(k0);
  return tint ? { ...p, tint, base: p.key, key: `${p.key}~${ta}~${tb}` } : { ...p, tint: null, base: p.key };
}
function parseBase(key) {
  key = LEGACY[key] || key;
  const [t, id, v, c] = key.split(':');
  if (t === 'm' && id) return { type: 'm', id, key: `m:${id}` };
  if (t === 'lm' && LANDMARKS[id]) return { type: 'lm', id, key };
  if (t === 'g' && GENERIC[id]) return { type: 'g', id, variant: Math.max(0, Math.min(VARIANTS - 1, +v || 0)), color: c && /^#[0-9a-f]{6}$/i.test(c) ? c : null, key };
  return { type: 'g', id: 'office', variant: 0, color: null, key: 'g:office:0' };
}

/** Map-wide building colours from a style look: every model recoloured from dark a to light b by its own shading. */
let TINT = null;
export function setTint(t) { TINT = t && t.a && t.b ? t : null; }
export const tinted = (key) => (TINT && key && !String(key).includes('~') ? `${key}~${TINT.a}~${TINT.b}` : key);
function applyTint(root, [a, b]) {
  const ca = new THREE.Color(a), cb = new THREE.Color(b), seen = new Map();
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const one = (m) => {
      if (seen.has(m)) return seen.get(m);
      const n = m.clone();
      if (n.color) {
        const c = n.color, l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
        // Lift the darks a little and push contrast, so pieces read as clearly dark or clearly light.
        const t = Math.min(1, Math.max(0, Math.pow(l, 0.45) * 1.25 - 0.12));
        n.color.copy(ca).lerp(cb, t);
      }
      if (n.map) n.map = null;
      if (n.emissive && n.emissive.getHex()) n.emissive.copy(cb).multiplyScalar(0.25);
      n.needsUpdate = true; seen.set(m, n); return n;
    };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
}

export function info(key) {
  const p = parseKey(key);
  if (p.type === 'lm') { const [name, city] = LANDMARKS[p.id]; return { ...p, name, sub: city, category: 'Landmarks' }; }
  if (p.type === 'm') { const c = CUSTOM.get(p.id); return { ...p, name: c?.name || 'Your model', sub: c ? '3D model' : 'Loading 3D model', category: 'Your models', ready: !!c }; }
  const [name, category] = GENERIC[p.id];
  return { ...p, name, sub: `${category} · style ${p.variant + 1}`, category };
}

const cache = new Map();
const CUSTOM = new Map(); // id -> { name }

/** Normalise any object: base on y = 0, centred, scaled to its size class. */
function normalise(inner, size) {
  const box = new THREE.Box3().setFromObject(inner), dim = box.getSize(new THREE.Vector3());
  const s = Math.min(TARGET[size] / Math.max(dim.y, 0.01), 7.5 / Math.max(dim.x, dim.z, 0.01));
  inner.scale.multiplyScalar(s);
  inner.position.set(-(box.min.x + dim.x / 2) * s, -box.min.y * s, -(box.min.z + dim.z / 2) * s);
  const outer = new THREE.Group(); outer.add(inner);
  outer.userData.height = dim.y * s; outer.userData.width = Math.max(dim.x, dim.z) * s;
  return outer;
}

/** Add a loaded glTF scene to the library as `m:<id>`. */
export function registerCustom(id, name, scene) {
  const dim = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
  const size = dim.y > Math.max(dim.x, dim.z) * 1.6 ? 'tall' : dim.y > Math.max(dim.x, dim.z) * 0.7 ? 'mid' : 'low';
  const holder = new THREE.Group(); holder.add(scene);
  cache.set(`m:${id}`, normalise(holder, size));
  CUSTOM.set(id, { name });
  for (const f of listeners) f(`m:${id}`);
}
const listeners = new Set();
export const onModelReady = (f) => listeners.add(f);
export const customList = () => [...CUSTOM].map(([id, c]) => ({ key: `m:${id}`, name: c.name, sub: '3D model', category: 'Your models' }));

/** A normalised model: base on y = 0, centred, readable size for its class. */
export function makeModel(key) {
  const p = parseKey(key);
  const ck = p.key;
  if (p.type === 'm' && !cache.has(p.base)) return makeModel(p.tint ? `g:office:0~${p.tint[0]}~${p.tint[1]}` : 'g:office:0'); // stand-in while it loads
  if (p.tint && !cache.has(ck)) {
    const m = makeModel(p.base); applyTint(m, p.tint); cache.set(ck, m);
  }
  if (!cache.has(ck)) {
    const inner = new THREE.Group();
    let size;
    if (p.type === 'lm') { const L = LANDMARKS[p.id]; size = L[4]; L[5](new Kit(inner, 7)); }
    else { const G = GENERIC[p.id]; size = G[2]; G[3](new Kit(inner, 101 + p.variant * 37 + p.id.length, p.color)); }
    cache.set(ck, normalise(inner, size));
  }
  const m = cache.get(ck).clone();
  m.userData = { ...cache.get(ck).userData };
  return m;
}

/** Best default for a place: its city's landmark if it has one, else a fallback. */
export function suggestFor(city, fallback = 'g:storefront:0') {
  const lm = CITY_LANDMARKS[city];
  return lm ? `lm:${lm[0]}` : fallback;
}

/** Every entry for the picker. */
export function catalogue() {
  const out = customList();
  out.push(...Object.entries(LANDMARKS).map(([id, L]) => ({ key: `lm:${id}`, name: L[0], sub: L[1], category: 'Landmarks' })));
  for (const [id, G] of Object.entries(GENERIC)) out.push({ key: `g:${id}:0`, name: G[0], sub: G[1], category: G[1], id });
  return out;
}
