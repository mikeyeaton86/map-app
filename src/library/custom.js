// Your own 3D models (glTF / GLB): photoreal scans or licensed landmark models.
// Uploaded files are kept in this browser (IndexedDB); hosted models are loaded from their URL,
// which is what travels with an embed.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { registerCustom } from './index.js';

let loader;
function gltf() {
  if (loader) return loader;
  const draco = new DRACOLoader().setDecoderPath('./draco/');
  loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  return loader;
}

// ---- IndexedDB for uploaded files ----
const DB = 'map-studio-models';
const db = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
async function idb(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction('files', mode); const q = fn(t.objectStore('files')); t.oncomplete = () => res(q?.result); t.onerror = () => rej(t.error); });
}
const putFile = (id, blob) => idb('readwrite', (s) => s.put(blob, id));
const getFile = (id) => idb('readonly', (s) => s.get(id));

// ---- Loading ----
const pending = new Map();

/** Parse a GLB/glTF, normalise it like the library models and register it as `m:<id>`. */
function load(id, name, src) {
  if (pending.has(id)) return pending.get(id);
  const p = (async () => {
    let url = src, revoke = false;
    if (!url) { const blob = await getFile(id); if (!blob) throw new Error('Model file not found in this browser'); url = URL.createObjectURL(blob); revoke = true; }
    try {
      const g = await gltf().loadAsync(url);
      const scene = g.scene || g.scenes[0];
      scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        for (const m of [].concat(o.material)) { if (m.map) m.map.anisotropy = 4; m.side = THREE.FrontSide; }
      });
      registerCustom(id, name, scene);
      return `m:${id}`;
    } finally { if (revoke) URL.revokeObjectURL(url); }
  })();
  pending.set(id, p);
  p.catch(() => pending.delete(id));
  return p;
}

const rid = () => Math.random().toString(36).slice(2, 10);
const nameOf = (s) => decodeURIComponent(s.split('/').pop().split('?')[0]).replace(/\.(glb|gltf)$/i, '').replace(/[-_]+/g, ' ').trim() || 'My model';

/** Upload: store the file locally and load it. Returns { id, entry, key }. */
export async function addFile(file) {
  const id = 'u' + rid(), entry = { name: nameOf(file.name) };
  await putFile(id, file);
  const key = await load(id, entry.name, null);
  return { id, entry, key };
}

/** Hosted model: load from a public URL. */
export async function addUrl(url, name) {
  const id = 'w' + rid(), entry = { name: name || nameOf(url), url };
  const key = await load(id, entry.name, url);
  return { id, entry, key };
}

/** Load every model the map refers to. Calls onReady(key) as each one arrives. */
export function ensure(models = {}, onReady) {
  for (const [id, m] of Object.entries(models)) load(id, m.name, m.url || null).then(onReady, (e) => console.warn(`Model ${m.name}:`, e.message));
}
