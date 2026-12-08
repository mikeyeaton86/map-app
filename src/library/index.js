// Building library registry. Keys:
//   lm:<landmark>                      a real landmark miniature
//   g:<archetype>:<variant>[:<colour>] a generic building (variant 0-3, optional hex colour)
import * as THREE from 'three';
import { Kit, PALETTE } from './kit.js';
import { LANDMARKS, CITY_LANDMARKS } from './landmarks.js';
import { GENERIC, CATEGORIES } from './generic.js';

export { LANDMARKS, CITY_LANDMARKS, GENERIC, CATEGORIES, PALETTE };
export const VARIANTS = 4;

const LEGACY = { tower: 'g:office:0', arena: 'g:arena:0', cafe: 'g:storefront:0', museum: 'g:museum:0', pavilion: 'g:villa:0', townhouse: 'g:townhouses:0' };
const TARGET = { tall: 7.5, mid: 4.8, low: 3.2 };

export function parseKey(key = '') {
  key = LEGACY[key] || key;
  const [t, id, v, c] = key.split(':');
  if (t === 'lm' && LANDMARKS[id]) return { type: 'lm', id, key };
  if (t === 'g' && GENERIC[id]) return { type: 'g', id, variant: Math.max(0, Math.min(VARIANTS - 1, +v || 0)), color: c && /^#[0-9a-f]{6}$/i.test(c) ? c : null, key };
  return { type: 'g', id: 'office', variant: 0, color: null, key: 'g:office:0' };
}

export function info(key) {
  const p = parseKey(key);
  if (p.type === 'lm') { const [name, city] = LANDMARKS[p.id]; return { ...p, name, sub: city, category: 'Landmarks' }; }
  const [name, category] = GENERIC[p.id];
  return { ...p, name, sub: `${category} · style ${p.variant + 1}`, category };
}

const cache = new Map();

/** A normalised model: base on y = 0, centred, readable size for its class. */
export function makeModel(key) {
  const p = parseKey(key);
  const ck = p.key;
  if (!cache.has(ck)) {
    const inner = new THREE.Group();
    let size;
    if (p.type === 'lm') { const L = LANDMARKS[p.id]; size = L[4]; L[5](new Kit(inner, 7)); }
    else { const G = GENERIC[p.id]; size = G[2]; G[3](new Kit(inner, 101 + p.variant * 37 + p.id.length, p.color)); }
    const box = new THREE.Box3().setFromObject(inner), dim = box.getSize(new THREE.Vector3());
    const s = Math.min(TARGET[size] / Math.max(dim.y, 0.01), 7.5 / Math.max(dim.x, dim.z, 0.01));
    inner.scale.setScalar(s);
    inner.position.set(-(box.min.x + dim.x / 2) * s, -box.min.y * s, -(box.min.z + dim.z / 2) * s);
    const outer = new THREE.Group(); outer.add(inner);
    outer.userData.height = dim.y * s; outer.userData.width = Math.max(dim.x, dim.z) * s;
    cache.set(ck, outer);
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
  const out = Object.entries(LANDMARKS).map(([id, L]) => ({ key: `lm:${id}`, name: L[0], sub: L[1], category: 'Landmarks' }));
  for (const [id, G] of Object.entries(GENERIC)) out.push({ key: `g:${id}:0`, name: G[0], sub: G[1], category: G[1], id });
  return out;
}
