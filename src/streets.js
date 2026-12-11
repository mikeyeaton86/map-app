// Street level: zoom right in on a venue and the globe gives way to its real streets, water and
// parks, drawn in the map's own colours, with street names. Data: Overture Maps (OpenStreetMap
// contributors), cut around each sample venue into public/streets/<cut>.json by tools/streets/.
// In the hosted product this becomes a proper street-map tile service covering everywhere.
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { llToVec, R } from './globe.js';

const EARTH_M = 6371000;
// Road classes (as baked): 0 motorway, 1 trunk, 2 primary, 3 secondary, 4 tertiary, 5 residential,
// 6 pedestrian, 7 service, 8 rail. Width in metres, and how strongly it stands out from the land.
const CLS = [
  { w: 22, k: 0.5 }, { w: 20, k: 0.48 }, { w: 17, k: 0.44 }, { w: 14, k: 0.4 }, { w: 12, k: 0.36 },
  { w: 8, k: 0.3 }, { w: 5, k: 0.22 }, { w: 4.5, k: 0.18 }, { w: 3, k: 0.55 },
];
const RAD = 0.021; // radius of each cut in degrees of latitude (the data is cut a little wider)
const SHOW_AT = 0.006; // altitude (globe radii) where streets start to fade in (~38 km)
const LOAD_AT = 0.02;
const LABELS_AT = 0.0011; // ~7 km

const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

export class Streets {
  constructor(globe, labelEl, base = './') {
    this.g = globe; this.el = labelEl; this.base = base;
    this.cuts = new Map(); this.index = null; this.colours = null;
    this.group = new THREE.Group(); globe.world.add(this.group);
    fetch(`${base}streets/index.json`).then((r) => r.json()).then((ix) => { this.index = Object.entries(ix).map(([k, [lat, lon]]) => ({ k, lat, lon, v: llToVec(lat, lon).normalize() })); }).catch(() => {});
    // Street data credit (required by the OpenStreetMap licence), shown while streets are on screen.
    this.credit = document.createElement('span'); this.credit.className = 'st-credit'; this.credit.hidden = true;
    this.credit.textContent = '© OpenStreetMap contributors · Overture Maps'; labelEl.appendChild(this.credit);
    globe.onFrame((now, dt) => this.update(now, dt));
  }

  /** Map colours: land and sea as the globe shows them, ink for labels. */
  setColours({ land, sea, ink }) {
    this.colours = { land, sea, ink };
    for (const c of this.cuts.values()) if (c.built) this.paint(c);
  }

  async load(cut) {
    const c = { ...cut, built: false };
    this.cuts.set(cut.k, c);
    try {
      const d = await (await fetch(`${this.base}streets/${cut.k}.json`)).json();
      this.build(c, d);
    } catch (e) { console.warn('streets', e); }
  }

  build(c, d) {
    const [clat, clon] = d.c, origin = llToVec(clat, clon, R);
    const grp = new THREE.Group(); grp.position.copy(origin);
    // Decode delta-encoded 1e-5 degree offsets into points on the sphere, relative to the cut centre.
    const dec = (a, h) => { const out = []; let y = 0, x = 0; for (let i = 0; i < a.length; i += 2) { y += a[i]; x += a[i + 1]; out.push([clat + y * 1e-5, clon + x * 1e-5]); } return out; };
    const at = (lat, lon, h) => llToVec(lat, lon, R + h).sub(origin);
    // Filled areas: water and parks, triangulated flat in lat/lon, then laid on the sphere.
    const area = (polys, h) => {
      const pos = [], nrm = [];
      for (const rings of polys) {
        const rs = rings.map((r) => dec(r));
        const contour = rs[0].map(([la, lo]) => new THREE.Vector2(lo, la));
        const holes = rs.slice(1).map((r) => r.map(([la, lo]) => new THREE.Vector2(lo, la)));
        if (contour.length < 3) continue;
        const all = contour.concat(...holes);
        for (const t of THREE.ShapeUtils.triangulateShape(contour, holes)) for (const i of t) {
          const p = all[i], v = at(p.y, p.x, h); pos.push(v.x, v.y, v.z);
          const n = llToVec(p.y, p.x).normalize(); nrm.push(n.x, n.y, n.z);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      return geo;
    };
    // Everything fades out toward the edge of the cut, so it melts into the globe instead of ending in a square.
    const r1 = (RAD * Math.PI) / 180, r0 = r1 * 0.72;
    const fill = (geo, order) => {
      const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, toneMapped: false, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -2 - order });
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vEdge;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = length(position);');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vEdge;`).replace('#include <alphamap_fragment>', `#include <alphamap_fragment>\ndiffuseColor.a *= 1.0 - smoothstep(${r0.toExponential(6)}, ${r1.toExponential(6)}, vEdge);`);
      };
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = 3 + order; m.frustumCulled = false; grp.add(m); return m;
    };
    // A land disc under everything: crisp land where the globe texture is soft at this zoom.
    const disc = [], dn = [], RINGS = 10, SEG = 72, cosl = Math.cos((clat * Math.PI) / 180);
    const dpt = (ri, si) => { const rr = (RAD * ri) / RINGS, a = (si / SEG) * Math.PI * 2; return [clat + rr * Math.sin(a), clon + (rr * Math.cos(a)) / Math.max(cosl, 0.2)]; };
    for (let ri = 0; ri < RINGS; ri++) for (let si = 0; si < SEG; si++) {
      const quad = [dpt(ri, si), dpt(ri + 1, si), dpt(ri + 1, si + 1), dpt(ri, si + 1)];
      for (const i of ri ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) { const v = at(...quad[i], 0.8e-7); disc.push(v.x, v.y, v.z); const n = llToVec(...quad[i]).normalize(); dn.push(n.x, n.y, n.z); }
    }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(disc, 3)); dg.setAttribute('normal', new THREE.Float32BufferAttribute(dn, 3));
    c.land = fill(dg, -1);
    c.park = fill(area(d.p || [], 1.2e-7), 0);
    c.water = fill(area(d.w || [], 1.6e-7), 1);
    // Rivers and canals drawn as lines join the water.
    // Roads: one set of screen-space lines per class, widths follow the zoom.
    const per = CLS.map(() => []);
    for (const [cl, , a] of d.r) {
      const pts = dec(a), arr = per[cl] || per[5];
      for (let i = 1; i < pts.length; i++) { const p = at(...pts[i - 1], 2.5e-7), q = at(...pts[i], 2.5e-7); if (p.length() > r1 * 0.9 || q.length() > r1 * 0.9) continue; arr.push(p.x, p.y, p.z, q.x, q.y, q.z); }
    }
    const river = [];
    for (const [, a] of d.v || []) { const pts = dec(a); for (let i = 1; i < pts.length; i++) { const p = at(...pts[i - 1], 2e-7), q = at(...pts[i], 2e-7); if (p.length() > r1 * 0.9 || q.length() > r1 * 0.9) continue; river.push(p.x, p.y, p.z, q.x, q.y, q.z); } }
    c.lines = [];
    const mk = (arr, cls, order) => {
      if (!arr.length) return;
      const geo = new LineSegmentsGeometry(); geo.setPositions(arr);
      const mat = new LineMaterial({ linewidth: 1, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, dashed: cls === 8, dashSize: 0.000002, gapSize: 0.0000015 });
      mat.resolution.set(this.g.w || 1, this.g.h || 1);
      const l = new LineSegments2(geo, mat); if (cls === 8) l.computeLineDistances();
      l.frustumCulled = false; l.renderOrder = 6 + order; grp.add(l);
      c.lines.push({ l, mat, cls });
    };
    mk(river, 'river', 0);
    // Draw minor roads first so the big ones sit on top.
    for (let k = CLS.length - 1; k >= 0; k--) mk(per[k], k, CLS.length - k);
    // Street names: one label per named street, on the middle of its longest stretch.
    const best = new Map();
    for (const [cl, ni, a] of d.r) {
      if (ni < 0 || cl > 6) continue;
      const pts = dec(a); let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], (pts[i][1] - pts[i - 1][1]) * Math.cos(clat * Math.PI / 180));
      const score = len * (1 + (6 - cl) * 0.35), cur = best.get(ni);
      if (Math.hypot(pts[0][0] - clat, (pts[0][1] - clon) * Math.cos(clat * Math.PI / 180)) > RAD * 0.8) continue;
      if (!cur || score > cur.score) best.set(ni, { score, pts, cl, len });
    }
    c.labels = [...best.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, 70).map(([ni, b]) => {
      // Midpoint by length, and a short run either side to read the street's direction on screen.
      let half = b.len / 2, i = 1;
      const seg = (j) => Math.hypot(b.pts[j][0] - b.pts[j - 1][0], (b.pts[j][1] - b.pts[j - 1][1]) * Math.cos(clat * Math.PI / 180));
      while (i < b.pts.length - 1 && half > seg(i)) { half -= seg(i); i++; }
      const p0 = b.pts[i - 1], p1 = b.pts[i], t = Math.min(1, half / (seg(i) || 1));
      const mid = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
      const node = document.createElement('span'); node.className = `st-label${b.cl <= 3 ? ' is-major' : ''}`; node.textContent = d.n[ni];
      node.hidden = true; this.el.appendChild(node);
      return { node, v: llToVec(mid[0], mid[1], R + 3e-7), a: llToVec(p0[0], p0[1], R), b: llToVec(p1[0], p1[1], R), lenM: b.len * Math.PI / 180 * EARTH_M };
    });
    c.grp = grp; c.built = true; this.group.add(grp);
    this.paint(c);
  }

  paint(c) {
    const col = this.colours || { land: '#ffffff', sea: '#C9D7DF', ink: '#222222' };
    const land = new THREE.Color(col.land), dark = lum(land) > 0.45;
    const target = dark ? '#000000' : '#ffffff';
    c.water.material.color.set(col.sea); c.land.material.color.set(col.land);
    c.park.material.color.copy(mix(col.land, dark ? '#4E7A3E' : '#9CC48A', 0.14));
    for (const L of c.lines) {
      const k = L.cls === 'river' ? null : CLS[L.cls].k;
      L.mat.color.copy(k == null ? new THREE.Color(col.sea) : mix(col.land, target, k));
    }
    this.el.style.setProperty('--st-ink', `#${mix(col.land, target, 0.72).getHexString()}`);
    this.el.style.setProperty('--st-halo', col.land);
  }

  update(now, dt) {
    const g = this.g;
    const alt = g.flat ? 1 : g.camera.position.length() - R;
    const on = !g.flat && alt < LOAD_AT;
    // Fade streets in as you come down: nothing at ~38 km, fully drawn by ~12 km.
    const show = on ? Math.min(1, Math.max(0, (SHOW_AT - alt) / (SHOW_AT * 0.7))) : 0;
    this.show = show;
    const cr = !(show > 0.05 && [...this.cuts.values()].some((c) => c.built)); if (this.credit.hidden !== cr) this.credit.hidden = cr;
    if (on && this.index) {
      const dir = g.camera.position.clone().normalize();
      for (const cut of this.index) if (!this.cuts.has(cut.k) && cut.v.dot(dir) > Math.cos(0.004)) this.load(cut);
    }
    const mPerPx = (alt * EARTH_M * 2 * Math.tan((g.camera.fov * Math.PI) / 360)) / (g.h || 800);
    const W = g.w || 1, H = g.h || 1;
    for (const c of this.cuts.values()) {
      if (!c.built) continue;
      c.grp.visible = show > 0.001;
      if (!c.grp.visible) { for (const lb of c.labels) if (!lb.node.hidden) lb.node.hidden = true; continue; }
      c.water.material.opacity = show; c.park.material.opacity = show; c.land.material.opacity = show;
      for (const L of c.lines) {
        const w = L.cls === 'river' ? 6 : CLS[L.cls].w;
        // True width when close; never thinner than a hairline, so the street grid reads from afar.
        L.mat.linewidth = Math.max(L.cls === 'river' ? 1 : 0.6, w / mPerPx);
        L.mat.opacity = show * (L.cls === 7 || L.cls === 6 ? Math.min(1, Math.max(0, (0.0025 - alt) / 0.0012)) : 1);
        if (L.mat.resolution.x !== W || L.mat.resolution.y !== H) L.mat.resolution.set(W, H);
      }
      this.placeLabels(c, alt);
    }
  }

  /** Street names along their street, largest first, never overlapping. */
  placeLabels(c, alt) {
    const g = this.g, o = {}, oa = {}, ob = {}, taken = [];
    const vis = alt < LABELS_AT ? Math.min(1, (LABELS_AT - alt) / (LABELS_AT * 0.4)) : 0;
    for (const lb of c.labels) {
      if (!vis) { if (!lb.node.hidden) lb.node.hidden = true; continue; }
      g.project(lb.v, o);
      if (o.facing < 0.2 || o.x < -40 || o.y < -20 || o.x > g.w + 40 || o.y > g.h + 20) { if (!lb.node.hidden) lb.node.hidden = true; continue; }
      g.project(lb.a, oa); g.project(lb.b, ob);
      let ang = Math.atan2(ob.y - oa.y, ob.x - oa.x);
      if (ang > Math.PI / 2) ang -= Math.PI; else if (ang < -Math.PI / 2) ang += Math.PI;
      const wpx = (lb.w ||= lb.node.textContent.length * 6.4 + 10), hpx = 14;
      // Skip names longer than the street is on screen.
      const mPerPx = (alt * EARTH_M * 2 * Math.tan((g.camera.fov * Math.PI) / 360)) / (g.h || 800);
      if (lb.lenM / mPerPx < wpx * 0.8) { if (!lb.node.hidden) lb.node.hidden = true; continue; }
      const ca = Math.abs(Math.cos(ang)), sa = Math.abs(Math.sin(ang));
      const bw = (wpx * ca + hpx * sa) / 2, bh = (wpx * sa + hpx * ca) / 2;
      const bx = { l: o.x - bw, r: o.x + bw, t: o.y - bh, b: o.y + bh };
      if (taken.some((q) => bx.l < q.r && bx.r > q.l && bx.t < q.b && bx.b > q.t)) { if (!lb.node.hidden) lb.node.hidden = true; continue; }
      taken.push(bx);
      if (lb.node.hidden) lb.node.hidden = false;
      lb.node.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${ang.toFixed(3)}rad)`;
      lb.node.style.opacity = vis.toFixed(2);
    }
  }
}
