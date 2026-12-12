// Street level: zoom in on a venue and the globe gives way to its real streets, water and parks,
// drawn in the map's own colours, with street names, over sharp hillshaded terrain.
// Data: Overture Maps (OpenStreetMap contributors) streets and AWS open terrain tiles, cut around
// each sample venue by tools/streets/ into public/streets/ and public/relief/.
// In the hosted product this becomes a street-map and terrain tile service covering everywhere.
import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { llToVec, R } from './globe.js';

const EARTH_M = 6371000, D2R = Math.PI / 180;
// Road classes (as baked): 0 motorway, 1 trunk, 2 primary, 3 secondary, 4 tertiary, 5 residential,
// 6 pedestrian, 7 service, 8 rail. Width in metres, contrast against the land, and the altitude
// (globe radii) where each class starts to appear: main roads from far out, side streets close in.
const CLS = [
  { w: 24, k: 0.55, at: 0.05 }, { w: 22, k: 0.52, at: 0.045 }, { w: 18, k: 0.46, at: 0.032 }, { w: 15, k: 0.42, at: 0.02 },
  { w: 12, k: 0.36, at: 0.01 }, { w: 8, k: 0.3, at: 0.0045 }, { w: 5, k: 0.22, at: 0.003 }, { w: 4.5, k: 0.18, at: 0.0022 }, { w: 3, k: 0.55, at: 0.012 },
];
const RAD = 0.125;   // cut radius in degrees of latitude: main roads, water and parks (~14 km)
const INNER = 0.032; // side streets only this close to a venue (~3.5 km)
const LOAD_AT = 0.08;
const LABELS_AT = 0.0016; // ~10 km

const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const near = (lat, lon, pts, deg) => pts.some(([a, b]) => Math.hypot(a - lat, (b - lon) * Math.cos(a * D2R)) < deg);

/** Fade a material out toward the edge of its cut (distance from the cut centre, in local units). */
function edgeFade(mat, r0, r1, line) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vEdge;')
      .replace(line ? 'void main() {' : '#include <begin_vertex>', line ? 'void main() {\nvEdge = length(mix(instanceStart, instanceEnd, position.y < 0.5 ? 0.0 : 1.0));' : '#include <begin_vertex>\nvEdge = length(position);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEdge;')
      .replace(line ? '#include <tonemapping_fragment>' : '#include <alphamap_fragment>', `${line ? 'gl_FragColor.a' : 'diffuseColor.a'} *= 1.0 - smoothstep(${r0.toExponential(6)}, ${r1.toExponential(6)}, vEdge);\n${line ? '#include <tonemapping_fragment>' : '#include <alphamap_fragment>'}`);
  };
  mat.customProgramCacheKey = () => `edge${r0.toFixed(9)}${line ? 'l' : 'm'}`;
}

export class Streets {
  constructor(globe, labelEl, base = './') {
    this.g = globe; this.el = labelEl; this.base = base;
    this.cuts = new Map(); this.index = null; this.colours = null; this.places = [];
    this.group = new THREE.Group(); globe.world.add(this.group);
    this.relief = new Relief(globe, base);
    fetch(`${base}streets/index.json`).then((r) => r.json()).then((ix) => { this.index = Object.entries(ix).map(([k, [lat, lon]]) => ({ k, lat, lon, v: llToVec(lat, lon).normalize() })); this.prefetch(); }).catch(() => {});
    // Data credit (required by the OpenStreetMap licence), shown while streets are on screen.
    this.credit = document.createElement('span'); this.credit.className = 'st-credit'; this.credit.hidden = true;
    this.credit.textContent = '© OpenStreetMap contributors · Overture Maps · terrain: Mapzen/AWS'; labelEl.appendChild(this.credit);
    globe.onFrame((now, dt) => this.update(now, dt));
  }

  /** The map's places: their street data is fetched in the background as soon as the map opens. */
  setPlaces(locs) { this.places = locs.map((l) => [l.lat, l.lon]); this.prefetch(); }
  prefetch() {
    if (!this.index) return;
    const want = this.index.filter((c) => near(c.lat, c.lon, this.places, RAD * 1.5));
    const go = () => { for (const c of want) this.fetchCut(c); this.relief.prefetch(this.places); };
    // After the opening settles; requestIdleCallback takes an options object, not a delay.
    if (window.requestIdleCallback) setTimeout(() => requestIdleCallback(go, { timeout: 2000 }), 1200); else setTimeout(go, 1200);
  }
  fetchCut(cut) {
    let c = this.cuts.get(cut.k);
    if (!c) { c = { ...cut, built: false, data: fetch(`${this.base}streets/${cut.k}.json`).then((r) => r.json()).catch(() => null) }; this.cuts.set(cut.k, c); }
    return c;
  }

  setColours({ land, sea, ink }) {
    this.colours = { land, sea, ink };
    for (const c of this.cuts.values()) if (c.built) this.paint(c);
    this.relief.setColours(land, sea);
  }

  ensure(cut) {
    const c = this.fetchCut(cut);
    if (!c.building && !c.built) { c.building = true; c.data.then((d) => { if (d) this.build(c, d); }); }
  }

  build(c, d) {
    const [clat, clon] = d.c, origin = llToVec(clat, clon, R);
    const grp = new THREE.Group(); grp.position.copy(origin);
    const dec = (a) => { const out = []; let y = 0, x = 0; for (let i = 0; i < a.length; i += 2) { y += a[i]; x += a[i + 1]; out.push([clat + y * 1e-5, clon + x * 1e-5]); } return out; };
    const at = (lat, lon, h) => llToVec(lat, lon, R + h).sub(origin);
    const r1 = RAD * D2R * 0.96, r0 = r1 * 0.45;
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
    const fill = (geo, order) => {
      const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, toneMapped: false, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - order, polygonOffsetUnits: -2 - order });
      edgeFade(mat, r0, r1, false);
      const m = new THREE.Mesh(geo, mat); m.renderOrder = 3 + order; m.frustumCulled = false; grp.add(m); return m;
    };
    // Land underlay: hides the coarse world coastline under the cut, so Overture's own water (ocean included) draws the shore.
    const disc = (h) => {
      const pos = [], nrm = [], S = 64, RN = 12, ring = [];
      for (let j = 0; j <= RN; j++) for (let i = 0; i < S; i++) {
        const rr = (j / RN) * RAD * 0.98, a = (i / S) * Math.PI * 2;
        const la = clat + rr * Math.sin(a), lo = clon + (rr * Math.cos(a)) / Math.max(Math.cos(clat * D2R), 0.2);
        ring.push([at(la, lo, h), llToVec(la, lo).normalize()]);
      }
      const P = (j, i) => ring[j * S + (i % S)];
      for (let j = 0; j < RN; j++) for (let i = 0; i < S; i++) for (const [jj, ii] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) {
        const [v, n] = P(jj, ii); pos.push(v.x, v.y, v.z); nrm.push(n.x, n.y, n.z);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      return geo;
    };
    c.ground = fill(disc(0.8e-7), -0.5); c.ground.renderOrder = 2.5;
    c.park = fill(area(d.p || [], 1.2e-7), 0);
    c.water = fill(area(d.w || [], 1.6e-7), 1);
    const per = CLS.map(() => []), river = [];
    const seg = (arr, pts, h) => { for (let i = 1; i < pts.length; i++) { const p = at(...pts[i - 1], h), q = at(...pts[i], h); arr.push(p.x, p.y, p.z, q.x, q.y, q.z); } };
    for (const [cl, , a] of d.r) seg(per[cl] || per[5], dec(a), 2.5e-7);
    for (const [, a] of d.v || []) seg(river, dec(a), 2e-7);
    c.lines = [];
    const mk = (arr, cls, order) => {
      if (!arr.length) return;
      const geo = new LineSegmentsGeometry(); geo.setPositions(arr);
      const mat = new LineMaterial({ linewidth: 1, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      edgeFade(mat, r0, r1, true);
      mat.resolution.set(this.g.w || 1, this.g.h || 1);
      const l = new LineSegments2(geo, mat); l.frustumCulled = false; l.renderOrder = 6 + order; grp.add(l);
      c.lines.push({ l, mat, cls });
    };
    mk(river, 'river', 0);
    for (let k = CLS.length - 1; k >= 0; k--) mk(per[k], k, CLS.length - k);
    // Street names: one label per named street. It sits on the part of the street nearest the middle of the
    // screen (worked out again as the view moves), so a street that crosses the screen is always named.
    const byName = new Map(), cosl = Math.cos(clat * D2R);
    for (const [cl, ni, a] of d.r) {
      if (ni < 0 || cl > 6) continue;
      const pts = dec(a); let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], (pts[i][1] - pts[i - 1][1]) * cosl);
      const e = byName.get(ni) || { score: 0, cl, len: 0, segs: [] };
      e.score += len * (1 + (6 - cl) * 0.35); e.len += len; e.cl = Math.min(e.cl, cl); e.segs.push(pts);
      byName.set(ni, e);
    }
    c.cosl = cosl;
    c.labels = [...byName.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, 700).map(([ni, b]) => {
      const node = document.createElement('span'); node.className = `st-label${b.cl <= 3 ? ' is-major' : ''}`; node.textContent = d.n[ni];
      node.hidden = true; this.el.appendChild(node);
      return { node, cl: b.cl, segs: b.segs, lenM: b.len * D2R * EARTH_M, v: null, a: null, b: null, far: 1 };
    });
    c.cen = [clat, clon]; c.grp = grp; c.built = true; this.group.add(grp);
    this.paint(c);
  }

  paint(c) {
    const col = this.colours || { land: '#ffffff', sea: '#C9D7DF', ink: '#222222' };
    const land = new THREE.Color(col.land), light = lum(land) > 0.45;
    const target = light ? '#000000' : '#ffffff';
    c.water.material.color.set(col.sea);
    c.ground.material.color.set(col.land);
    c.park.material.color.copy(mix(col.land, light ? '#4E7A3E' : '#9CC48A', 0.14));
    for (const L of c.lines) L.mat.color.copy(L.cls === 'river' ? new THREE.Color(col.sea) : mix(col.land, target, CLS[L.cls].k));
    this.el.style.setProperty('--st-ink', `#${mix(col.land, target, 0.72).getHexString()}`);
    this.el.style.setProperty('--st-halo', col.land);
  }

  update(now, dt) {
    const g = this.g;
    const alt = g.flat ? 1 : g.camera.position.length() - R;
    this.relief.update(alt);
    const on = !g.flat && alt < LOAD_AT;
    if (on && this.index) {
      const dir = g.camera.position.clone().normalize();
      for (const cut of this.index) if (cut.v.dot(dir) > Math.cos(RAD * D2R * 2.2)) this.ensure(cut);
    }
    const mPerPx = (alt * EARTH_M * 2 * Math.tan((g.camera.fov * Math.PI) / 360)) / (g.h || 800);
    const W = g.w || 1, H = g.h || 1, fillOn = on ? smooth(0.03, 0.012, alt) : 0;
    let any = false;
    this.taken = [];
    for (const c of this.cuts.values()) {
      if (!c.built) continue;
      c.grp.visible = fillOn > 0.001;
      if (!c.grp.visible) { for (const lb of c.labels) if (!lb.node.hidden) lb.node.hidden = true; continue; }
      any = true;
      c.water.material.opacity = fillOn; c.park.material.opacity = fillOn; c.ground.material.opacity = fillOn;
      for (const L of c.lines) {
        const cl = L.cls === 'river' ? null : CLS[L.cls];
        L.mat.linewidth = Math.max(0.6, (cl ? cl.w : 6) / mPerPx);
        // Each class eases in at its own altitude, so the map gains detail smoothly as you descend.
        L.mat.opacity = cl ? smooth(cl.at, cl.at * 0.55, alt) : fillOn;
        L.l.visible = L.mat.opacity > 0.002;
        if (L.mat.resolution.x !== W || L.mat.resolution.y !== H) L.mat.resolution.set(W, H);
      }
      this.placeLabels(c, alt, mPerPx);
    }
    const cr = !any; if (this.credit.hidden !== cr) this.credit.hidden = cr;
  }

  /** Street names along their street, largest first, never overlapping. */
  placeLabels(c, alt, mPerPx) {
    const g = this.g, o = {}, oa = {}, ob = {}, taken = this.taken;
    const vis = smooth(LABELS_AT, LABELS_AT * 0.6, alt);
    // The point under the middle of the screen, in degrees; anchors move only once it has moved ~20 m.
    const dir = g.camera.position.clone().normalize();
    const clat = Math.asin(Math.max(-1, Math.min(1, dir.y))) / D2R, clon = ((Math.atan2(dir.z, -dir.x) / D2R - 180 + 540) % 360) - 180;
    const [olat, olon] = c.cen, cl = c.cosl;
    const moved = !c.anchor || Math.hypot(clat - c.anchor[0], (clon - c.anchor[1]) * cl) > 0.00018;
    if (vis > 0 && moved) {
      c.anchor = [clat, clon];
      for (const lb of c.labels) {
        let best = Infinity, bp = null, bs = null;
        for (const pts of lb.segs) for (let i = 1; i < pts.length; i++) {
          const ax = pts[i - 1][1] * cl, ay = pts[i - 1][0], bx = pts[i][1] * cl, by = pts[i][0], px = clon * cl, py = clat;
          const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-12;
          const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
          const qx = ax + dx * t, qy = ay + dy * t, d2 = (qx - px) ** 2 + (qy - py) ** 2;
          if (d2 < best) { best = d2; bp = [qy, qx / cl]; bs = [pts[i - 1], pts[i]]; }
        }
        if (!bp) continue;
        lb.v = llToVec(bp[0], bp[1], R + 3e-7); lb.a = llToVec(bs[0][0], bs[0][1], R); lb.b = llToVec(bs[1][0], bs[1][1], R);
        lb.far = Math.hypot(bp[0] - olat, (bp[1] - olon) * cl) / RAD;
      }
    }
    for (const lb of c.labels) {
      if (!lb.v) { if (!lb.node.hidden) lb.node.hidden = true; continue; }
      // Side-street names only near the venues (where their streets are), main roads further out.
      const ok = vis > 0 && (lb.cl <= 4 ? lb.far < 0.85 : lb.far < (INNER / RAD) * 1.6) && (lb.cl <= 4 || alt < LABELS_AT * 0.6);
      if (!ok) { if (!lb.node.hidden) lb.node.hidden = true; continue; }
      g.project(lb.v, o);
      if (o.facing < 0.2 || o.x < -40 || o.y < -20 || o.x > g.w + 40 || o.y > g.h + 20) { if (!lb.node.hidden) lb.node.hidden = true; continue; }
      g.project(lb.a, oa); g.project(lb.b, ob);
      let ang = Math.atan2(ob.y - oa.y, ob.x - oa.x);
      if (ang > Math.PI / 2) ang -= Math.PI; else if (ang < -Math.PI / 2) ang += Math.PI;
      const wpx = (lb.w ||= lb.node.textContent.length * 6.4 + 10), hpx = 14;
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

/** Sharp terrain around each venue: a 150 m hillshade with the true coastline, laid over the globe
 *  and blended into it at the edges, so zooming in stays crisp instead of turning into big pixels. */
class Relief {
  constructor(globe, base) {
    this.g = globe; this.base = base; this.regions = null; this.loaded = new Map(); this.land = new THREE.Color('#fff'); this.sea = new THREE.Color('#C9D7DF');
    this.group = new THREE.Group(); globe.world.add(this.group);
    fetch(`${base}relief/index.json`).then((r) => r.json()).then((ix) => { this.regions = Object.entries(ix).map(([k, [lat, lon, span]]) => ({ k, lat, lon, span, v: llToVec(lat, lon).normalize() })); this.prefetch(this._pl || []); }).catch(() => {});
  }
  setColours(land, sea) { this.land.set(land); this.sea.set(sea); }
  prefetch(places) {
    this._pl = places;
    if (!this.regions) return;
    // Only the near tier is fetched up front; the wide tier is large and loads as the camera comes close.
    for (const r of this.regions) if (r.span < 2 && near(r.lat, r.lon, places, r.span * 1.2)) this.load(r);
  }
  load(r) {
    if (this.loaded.has(r.k)) return;
    const st = { r, mesh: null };
    this.loaded.set(r.k, st);
    const img = new Image(); img.decoding = 'async'; img.src = `${this.base}relief/${r.k}.jpg`;
    Promise.all([img.decode(), this.g.landPolys().catch(() => null)]).then(([, polys]) => this.build(st, img, polys)).catch(() => {});
  }
  build(st, img, polys) {
    const { lat: clat, lon: clon, span } = st.r, N = img.naturalWidth || 1024, wide = span > 2, dl = span / Math.max(Math.cos(clat * D2R), 0.25);
    // Texture: red = shading as the globe's baked relief applies it, green = land (drawn from the coastline).
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, N, N);
    const sh = cx.getImageData(0, 0, N, N);
    cx.fillStyle = '#000'; cx.fillRect(0, 0, N, N); cx.fillStyle = '#fff';
    const X = (lon) => ((lon - (clon - dl)) / (2 * dl)) * N, Y = (lat) => ((clat + span - lat) / (2 * span)) * N;
    if (polys) for (const poly of polys) for (const ring of poly) {
      // Bounding-box overlap: an inland region has no coastline vertex near it but still sits inside the ring.
      let a = 180, b = -180, c = 90, d = -90; for (const [lo, la] of ring) { if (lo < a) a = lo; if (lo > b) b = lo; if (la < c) c = la; if (la > d) d = la; }
      if (b < clon - dl * 1.5 || a > clon + dl * 1.5 || d < clat - span * 1.5 || c > clat + span * 1.5) continue;
      cx.beginPath(); ring.forEach(([lo, la], k) => (k ? cx.lineTo(X(lo), Y(la)) : cx.moveTo(X(lo), Y(la)))); cx.closePath(); cx.fill('evenodd');
    }
    const mk = cx.getImageData(0, 0, N, N);
    for (let i = 0; i < sh.data.length; i += 4) {
      const s = sh.data[i] / 255;
      sh.data[i] = Math.round(255 * (1 - 0.65 * Math.max(0, 1 - 2 * s))); sh.data[i + 1] = mk.data[i]; sh.data[i + 2] = 0; sh.data[i + 3] = 255;
    }
    cx.putImageData(sh, 0, 0);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
    // Mesh: a grid laid on the true sphere around the region centre.
    const origin = llToVec(clat, clon, R), S = wide ? 192 : 96, pos = [], nrm = [], uv = [], idx = [];
    for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) {
      const la = clat + span - (2 * span * j) / S, lo = clon - dl + (2 * dl * i) / S;
      const v = llToVec(la, lo, R + (wide ? 2e-7 : 0.4e-7)).sub(origin); pos.push(v.x, v.y, v.z);
      const n = llToVec(la, lo).normalize(); nrm.push(n.x, n.y, n.z); uv.push(i / S, 1 - j / S);
    }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, toneMapped: false, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const u = { uLandC: { value: this.land }, uSeaC: { value: this.sea }, uShade: { value: 1 } };
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLandC, uSeaC; uniform float uShade;')
        .replace('#include <map_fragment>', `vec4 rt = texture2D(map, vMapUv);
float lm = smoothstep(0.3, 0.7, rt.g);
diffuseColor.rgb = mix(uSeaC, uLandC * mix(1.0, rt.r, uShade), lm);
vec2 e = abs(vMapUv - 0.5) * 2.0;
diffuseColor.a *= 1.0 - smoothstep(0.5, 0.97, max(e.x, e.y));`);
    };
    mat.customProgramCacheKey = () => 'tf-relief';
    const mesh = new THREE.Mesh(geo, mat); mesh.position.copy(origin); mesh.renderOrder = wide ? 1.9 : 2; mesh.frustumCulled = false;
    st.mesh = mesh; st.u = u; this.group.add(mesh);
  }
  update(alt) {
    const g = this.g, sf = g.surface;
    // Only for the painted terrains; satellite has its own full-resolution tiles, outline is see-through.
    const kind = sf === 'relief' ? 1 : sf === 'flat' ? 0 : -1;
    const ok = kind >= 0 && !g.flat && !g.morph;
    const opN = ok ? smooth(0.12, 0.05, alt) : 0, opW = ok ? smooth(0.55, 0.28, alt) : 0;
    const dir = g.camera.position.clone().normalize();
    if (this.regions) for (const r of this.regions) if ((r.span > 2 ? opW : opN) > 0 && r.v.dot(dir) > Math.cos(r.span * D2R * 1.6)) this.load(r);
    for (const [k, st] of this.loaded) {
      if (!st.mesh) continue;
      const op = st.r.span > 2 ? opW : opN;
      // Free regions far behind the camera (a wide one holds a 2048 px texture).
      if (st.r.span > 2 && st.r.v.dot(dir) < Math.cos(st.r.span * D2R * 3)) { st.mesh.geometry.dispose(); st.mesh.material.map.dispose(); st.mesh.material.dispose(); this.group.remove(st.mesh); this.loaded.delete(k); continue; }
      st.mesh.visible = op > 0.002; st.mesh.material.opacity = op; st.u.uShade.value = kind === 1 ? 1 : 0;
    }
  }
}
