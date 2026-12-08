// Procedural architectural miniatures. Used two ways:
//  1. Live on the globe as the "Real-scale model" marker.
//  2. Offline by tools/render-assets.mjs to shoot the photos, cut-out stickers
//     and looping clips that the other marker styles show.
// Every builder returns a THREE.Group whose base sits on y = 0, roughly 4-6 units wide.
import * as THREE from 'three';

export const BUILDINGS = {
  tower: { label: 'Tower', sky: ['#9fb6cc', '#f1e3cf'], ground: 0xd9d2c4 },
  arena: { label: 'Arena', sky: ['#d8a07a', '#f6e6d6'], ground: 0xd8cfc0 },
  cafe: { label: 'Storefront', sky: ['#c9d7e2', '#f4ece0'], ground: 0xdcd3c3 },
  museum: { label: 'Hall', sky: ['#b9c6cf', '#efe7da'], ground: 0xd6cebf },
  pavilion: { label: 'Pavilion', sky: ['#a9c0b8', '#f2ebe0'], ground: 0xd5ccbd },
  townhouse: { label: 'Townhouses', sky: ['#cbb59e', '#f3e9dc'], ground: 0xd7cdbd },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const M = (o) => new THREE.MeshStandardMaterial(o);

function winTex(cols, rows, frame, glass, lit, seed = 7) {
  const r = rng(seed);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = frame; g.fillRect(0, 0, 256, 512);
  const cw = 256 / cols, rh = 512 / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    g.fillStyle = r() < lit ? '#ffd9a0' : glass;
    g.fillRect(i * cw + cw * 0.08, j * rh + rh * 0.12, cw * 0.84, rh * 0.76);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function box(parent, w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

const builders = {
  tower(g) {
    const wm = M({ map: winTex(8, 30, '#c9ccd0', '#5f7d95', 0.06), metalness: 0.55, roughness: 0.28 });
    box(g, 3.6, 0.25, 3.6, M({ color: 0xf2efe8, roughness: 0.8 }));
    box(g, 2.4, 0.6, 2.4, M({ color: 0xe8e3da, roughness: 0.6 }), 0, 0.25, 0);
    box(g, 1.6, 5, 1.6, wm, 0, 0.85, 0);
    box(g, 1.2, 1.4, 1.2, wm, 0, 5.85, 0);
  },
  arena(g) {
    box(g, 6.4, 0.12, 6.4, M({ color: 0xece6dc, roughness: 0.9 }));
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 1.4, 64, 1, true), M({ color: 0xf4f1ea, roughness: 0.5, side: THREE.DoubleSide }));
    ring.position.y = 0.82; ring.castShadow = ring.receiveShadow = true; g.add(ring);
    const ribMat = M({ color: 0xffffff, roughness: 0.4 });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.25), ribMat);
      rib.position.set(Math.cos(a) * 2.42, 1.07, Math.sin(a) * 2.42);
      rib.rotation.y = -a; rib.castShadow = true; g.add(rib);
    }
    const roof = new THREE.Mesh(new THREE.SphereGeometry(2.3, 64, 16, 0, Math.PI * 2, 0, Math.PI / 5), M({ color: 0xbcd0dc, metalness: 0.5, roughness: 0.2 }));
    roof.position.y = 0.05; g.add(roof);
    const warm = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.5, 64, 1, true), M({ color: 0xffd7a8, emissive: 0xffb36b, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
    warm.position.y = 0.42; g.add(warm);
  },
  cafe(g) {
    box(g, 6, 0.08, 4.2, M({ color: 0xeae5dc }), 0, 0, 0.4);
    const wall = M({ color: 0x2f3e4a, roughness: 0.7 });
    const glass = M({ color: 0x1c2228, metalness: 0.3, roughness: 0.1, emissive: 0xffb46b, emissiveIntensity: 0.5 });
    box(g, 3.2, 2.2, 1.8, wall, 0, 0.08, 0);
    box(g, 2.6, 1.3, 0.05, glass, 0, 0.33, 0.91);
    box(g, 3.4, 0.18, 2, M({ color: 0xe9e2d4 }), 0, 2.28, 0);
    const aw = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.06, 0.7), M({ color: 0xa8854f, roughness: 0.6 }));
    aw.position.set(0, 1.83, 1.2); aw.rotation.x = 0.35; aw.castShadow = true; g.add(aw);
    box(g, 1.4, 0.25, 0.04, M({ color: 0xf5f2ec, emissive: 0xf5f2ec, emissiveIntensity: 0.2 }), 0, 2.0, 0.93);
    for (const x of [-1.9, 1.9]) {
      box(g, 0.35, 0.4, 0.35, M({ color: 0xd9d0c0 }), x, 0.08, 1.2);
      const tree = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16), M({ color: 0x5f7a54, roughness: 1 }));
      tree.position.set(x, 0.93, 1.2); tree.castShadow = true; g.add(tree);
    }
  },
  museum(g) {
    const stone = M({ color: 0xefe9de, roughness: 0.75 });
    box(g, 5, 0.3, 2.6, stone); box(g, 4.7, 0.3, 2.4, stone, 0, 0.3, 0); box(g, 4.4, 0.3, 2.2, stone, 0, 0.6, 0);
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 2.2, 24), stone);
      c.position.set(-1.8 + i * 0.72, 2.0, 0.8); c.castShadow = c.receiveShadow = true; g.add(c);
    }
    box(g, 3.9, 2.2, 1.2, M({ color: 0xe2dbcd, roughness: 0.8 }), 0, 0.9, -0.3);
    box(g, 4.6, 0.35, 2.1, stone, 0, 3.1, 0);
    const sh = new THREE.Shape(); sh.moveTo(-2.3, 0); sh.lineTo(2.3, 0); sh.lineTo(0, 0.8); sh.lineTo(-2.3, 0);
    const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2, bevelEnabled: false }), stone);
    ped.position.set(0, 3.45, -1); ped.castShadow = true; g.add(ped);
  },
  pavilion(g) {
    const white = M({ color: 0xf7f5f0, roughness: 0.6 });
    const gl = M({ color: 0x8fa9b5, metalness: 0.4, roughness: 0.05, transparent: true, opacity: 0.65 });
    box(g, 6, 0.22, 4, M({ color: 0xe8e2d6 }));
    box(g, 3, 1.28, 1.9, gl, -0.2, 0.22, 0);
    box(g, 4.6, 0.22, 2.6, white, 0, 1.5, 0);
    box(g, 2.2, 0.88, 1.7, gl, 0.7, 1.72, -0.2);
    box(g, 3.2, 0.22, 2.2, white, 0.6, 2.6, -0.2);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(2, 0.05, 1), M({ color: 0x6f9fb0, metalness: 0.2, roughness: 0.05 }));
    pool.position.set(-1.6, 0.24, 1.6); g.add(pool);
  },
  townhouse(g) {
    box(g, 6, 0.08, 3.4, M({ color: 0xe3dccf }), 0, 0, 0.4);
    const cols = ['#9b4a36', '#2f3e4a', '#c9a46a', '#6e7d6a'];
    cols.forEach((c, i) => {
      const h = 2.4 + (i % 2) * 0.5;
      box(g, 1.1, h, 1.4, M({ map: winTex(3, 4, c, '#2a2f35', 0.25, i + 3), roughness: 0.8 }), -1.65 + i * 1.1, 0.08, 0);
      box(g, 1.16, 0.12, 1.46, M({ color: 0xf2ede4 }), -1.65 + i * 1.1, h + 0.08, 0);
    });
  },
};

const cache = new Map();

/** Returns a fresh group (geometry/materials shared per type). */
export function makeBuilding(type) {
  if (!builders[type]) type = 'tower';
  if (!cache.has(type)) {
    const g = new THREE.Group();
    builders[type](g);
    cache.set(type, g);
  }
  return cache.get(type).clone();
}

/** Height of each model in its own units, for framing. */
export const BUILDING_HEIGHT = { tower: 7.3, arena: 2.1, cafe: 2.5, museum: 4.3, pavilion: 2.9, townhouse: 3.1 };
