// A tiny modelling kit for architectural miniatures. Every builder gets a Kit bound to a group,
// a seeded random source and a colour, and places primitives with y = 0 as the ground.
import * as THREE from 'three';

const matCache = new Map();
const M = (key, make) => { if (!matCache.has(key)) matCache.set(key, make()); return matCache.get(key); };
const std = (o) => new THREE.MeshStandardMaterial(o);

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Window grid texture. */
export function windows(cols, rows, frame, glass, lit = 0.08, seed = 1) {
  return M(`win${cols},${rows},${frame},${glass},${lit},${seed}`, () => {
    const r = rng(seed);
    const map = canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = frame; g.fillRect(0, 0, w, h);
      const cw = w / cols, rh = h / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        g.fillStyle = r() < lit ? '#ffd9a0' : glass;
        g.fillRect(i * cw + cw * 0.1, j * rh + rh * 0.14, cw * 0.8, rh * 0.72);
      }
    });
    return std({ map, roughness: 0.55, metalness: 0.25 });
  });
}

/** Lattice (for iron towers) as an alpha-tested texture. */
function lattice(color) {
  return M(`lat${color}`, () => {
    const alphaMap = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 9;
      g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke();
    }, false);
    alphaMap.wrapS = alphaMap.wrapT = THREE.RepeatWrapping; alphaMap.repeat.set(2, 10);
    return std({ color, alphaMap, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.3, roughness: 0.6 });
  });
}

/** Arched openings (colosseum, arcades). */
function arcade(color, cols, rows) {
  return M(`arc${color}${cols}${rows}`, () => {
    const alphaMap = canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000';
      const cw = w / cols, rh = h / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const x = i * cw + cw * 0.22, y = j * rh + rh * 0.25, aw = cw * 0.56, ah = rh * 0.62;
        g.beginPath(); g.moveTo(x, y + ah); g.lineTo(x, y + aw / 2); g.arc(x + aw / 2, y + aw / 2, aw / 2, Math.PI, 0); g.lineTo(x + aw, y + ah); g.fill();
      }
    }, false);
    return std({ color, alphaMap, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  });
}

export const PALETTE = ['#efe9de', '#2f3e4a', '#9b4a36', '#c9a46a', '#6e7d6a', '#b8c4cc', '#d9cbb3', '#3b3c40', '#a8854f', '#7f9aa2'];

export class Kit {
  constructor(group, seed = 1, color = null) {
    this.g = group; this.r = rng(seed); this.color = color;
    this.Cyl = THREE.CylinderGeometry; this.Cap = THREE.CapsuleGeometry;
    const c = (k, o) => M(k, () => std(o));
    this.m = {
      stone: c('stone', { color: 0xefe9de, roughness: 0.8 }),
      sand: c('sand', { color: 0xd9c49a, roughness: 0.95 }),
      white: c('white', { color: 0xf7f5f0, roughness: 0.55 }),
      plinth: c('plinth', { color: 0xe8e2d6, roughness: 0.9 }),
      concrete: c('concrete', { color: 0xc9c6bf, roughness: 0.9 }),
      dark: c('dark', { color: 0x2a2d31, roughness: 0.6 }),
      glass: c('glass', { color: 0x8fa9b5, metalness: 0.5, roughness: 0.08 }),
      darkglass: c('darkglass', { color: 0x23303a, metalness: 0.6, roughness: 0.12 }),
      clear: c('clear', { color: 0xbcd0dc, metalness: 0.3, roughness: 0.05, transparent: true, opacity: 0.55 }),
      metal: c('metal', { color: 0xb9bcc0, metalness: 0.8, roughness: 0.3 }),
      iron: c('iron', { color: 0x6b5a4a, metalness: 0.4, roughness: 0.6 }),
      gold: c('gold', { color: 0xd8b25a, metalness: 0.9, roughness: 0.25 }),
      copper: c('copper', { color: 0x7fb3a0, metalness: 0.2, roughness: 0.6 }),
      brick: c('brick', { color: 0x9b4a36, roughness: 0.9 }),
      redbrick: c('redbrick', { color: 0xb5553c, roughness: 0.9 }),
      wood: c('wood', { color: 0x6a4a35, roughness: 0.85 }),
      roof: c('roof', { color: 0x4a4f55, roughness: 0.8 }),
      tile: c('tile', { color: 0xb5643f, roughness: 0.85 }),
      red: c('red', { color: 0xc0392b, roughness: 0.6 }),
      orange: c('orange', { color: 0xd8572a, roughness: 0.6 }),
      blue: c('blue', { color: 0x2d5f8a, roughness: 0.5 }),
      green: c('green', { color: 0x5f7a54, roughness: 1 }),
      grass: c('grass', { color: 0x8aa06e, roughness: 1 }),
      water: c('water', { color: 0x6f9fb0, metalness: 0.2, roughness: 0.05 }),
      warm: c('warm', { color: 0xffe2b8, emissive: 0xffb46b, emissiveIntensity: 0.6, roughness: 0.4 }),
      pink: c('pink', { color: 0xc97a9a, metalness: 0.3, roughness: 0.3 }),
    };
    this.accent = color ? c(`acc${color}`, { color, roughness: 0.65 }) : this.m.stone;
  }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }
  range(a, b) { return a + (b - a) * this.r(); }
  win(cols, rows, frame, glass = '#2b3640', lit = 0.08) { return windows(cols, rows, frame, glass, lit, Math.floor(this.r() * 999)); }
  lattice(color) { return lattice(color); }
  arcade(color, cols, rows) { return arcade(color, cols, rows); }

  add(geo, mat, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    this.g.add(m); return m;
  }
  box(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) { const m = this.add(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry); return m; }
  cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 32, open = false) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat, x, y + h / 2, z); }
  /** Square prism, optionally tapered: radii are half-widths. */
  prism(wt, wb, h, mat, x = 0, y = 0, z = 0, ry = 0) { return this.add(new THREE.CylinderGeometry(wt * Math.SQRT2, wb * Math.SQRT2, h, 4, 1), mat, x, y + h / 2, z, Math.PI / 4 + ry); }
  cone(r, h, mat, x = 0, y = 0, z = 0, seg = 32, ry = 0) { return this.add(new THREE.ConeGeometry(r, h, seg), mat, x, y + h / 2, z, ry); }
  pyramid(w, h, mat, x = 0, y = 0, z = 0) { return this.add(new THREE.ConeGeometry(w * Math.SQRT1_2, h, 4), mat, x, y + h / 2, z, Math.PI / 4); }
  sphere(r, mat, x = 0, y = 0, z = 0, seg = 32) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(8, seg / 2)), mat, x, y, z); }
  dome(r, mat, x = 0, y = 0, z = 0, frac = 0.5, sy = 1) { const m = this.add(new THREE.SphereGeometry(r, 40, 16, 0, Math.PI * 2, 0, Math.PI * frac), mat, x, y, z); m.scale.y = sy; return m; }
  torus(R, r, mat, x = 0, y = 0, z = 0, rx = Math.PI / 2, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(R, r, 12, 48, arc), mat, x, y, z, 0, rx); }
  lathe(profile, mat, x = 0, y = 0, z = 0, seg = 32) { return this.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg), mat, x, y, z); }
  /** Extrude a 2D outline (x, y) by depth along z, centred on z. */
  extrude(pts, depth, mat, x = 0, y = 0, z = 0, ry = 0, holes = []) {
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    for (const h of holes) s.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 16 });
    geo.translate(0, 0, -depth / 2);
    return this.add(geo, mat, x, y, z, ry);
  }
  /** Beam between two points. */
  beam(a, b, t, mat) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const m = this.add(new THREE.BoxGeometry(t, len, t), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
    return m;
  }
  tube(points, r, mat) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(curve, 48, r, 6), mat);
  }
  tree(x, z, s = 1) { this.cyl(0.08 * s, 0.1 * s, 0.5 * s, this.m.wood, x, 0, z, 8); this.sphere(0.45 * s, this.m.green, x, 0.85 * s, z, 16); }
  ground(w, d, mat = this.m.plinth, h = 0.12) { return this.box(w, h, d, mat); }
}
