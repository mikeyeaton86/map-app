// Single-country maps (Mikey, 2026-12-11: "people that just want to display a single country like the UK").
// The chosen country stays in full colour; every other country fades back into the water colour, and the
// opening view frames the country. Drawn as a see-through shell just above the globe, masked by the
// country's shape, so the sharp terrain patches and streets underneath fade the same way.
import * as THREE from 'three';
import { feature } from 'topojson-client';
import countriesUrl from 'world-atlas/countries-50m.json?url';

let topoP;
const topo = () => (topoP ||= fetch(countriesUrl).then((r) => r.json()));

/** Country names for the picker, A to Z. */
export async function countryNames() {
  const t = await topo();
  return t.objects.countries.geometries.map((g) => g.properties?.name).filter(Boolean).sort((a, b) => a.localeCompare(b));
}

async function countryPolys(name) {
  const t = await topo();
  const g = t.objects.countries.geometries.find((x) => x.properties?.name === name);
  if (!g) return null;
  const f = feature(t, g);
  return f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
}

/** Where to look to see the country: the centre and size (degrees) of its main landmass and what lies near it. */
function extentOf(polys) {
  const box = (p) => { let a = 180, b = -180, c = 90, d = -90; for (const [lo, la] of p[0]) { a = Math.min(a, lo); b = Math.max(b, lo); c = Math.min(c, la); d = Math.max(d, la); } return { a, b, c, d, area: (b - a) * (d - c) }; };
  const boxes = polys.map(box).sort((x, y) => y.area - x.area), main = boxes[0];
  // Keep islands and parts close to the main landmass (Northern Ireland, Sicily), not far territories.
  const near = boxes.filter((x) => x.a < main.b + 12 && x.b > main.a - 12 && x.c < main.d + 8 && x.d > main.c - 8);
  const a = Math.min(...near.map((x) => x.a)), b = Math.max(...near.map((x) => x.b)), c = Math.min(...near.map((x) => x.c)), d = Math.max(...near.map((x) => x.d));
  const lat = (c + d) / 2;
  return { lat, lon: (a + b) / 2, span: Math.max(d - c, (b - a) * Math.cos((lat * Math.PI) / 180)) };
}

export class Focus {
  constructor(globe) {
    this.g = globe; this.name = null; this.extent = null; this.op = 0; this.target = 0;
    this.u = { uMask: { value: null }, uCol: { value: new THREE.Color('#C9D7DF') }, uOp: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // Same latitude / longitude convention as llToVec, so the mask lines up with the painted globe.
      fragmentShader: `uniform sampler2D uMask; uniform vec3 uCol; uniform float uOp; varying vec3 vP;
        void main(){
          vec3 n = normalize(vP);
          float u = fract(atan(n.z, -n.x) / 6.2831853), v = asin(clamp(n.y, -1.0, 1.0)) / 3.1415927 + 0.5;
          float inside = texture2D(uMask, vec2(u, v)).g;
          gl_FragColor = vec4(uCol, (1.0 - inside) * uOp);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1.0000006, 256, 128), mat);
    this.mesh.renderOrder = 2.4; this.mesh.frustumCulled = false; this.mesh.visible = false;
    globe.world.add(this.mesh);
  }

  setColour(sea) { this.u.uCol.value.set(sea); }

  /** Show one country (by its Natural Earth name), or the whole world with null. Resolves to its extent. */
  set(name) {
    if (name === this.name && this.p) return this.p;
    this.name = name;
    return (this.p = this.load(name));
  }
  async load(name) {
    if (!name) { this.target = 0; this.extent = null; return null; }
    const polys = await countryPolys(name).catch(() => null);
    if (this.name !== name) return this.extent;
    if (!polys) { this.target = 0; this.extent = null; return null; }
    const W = this.g.paintHi ? 8192 : 4096, H = W / 2;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
    cx.filter = `blur(${W / 4096}px)`; cx.fillStyle = '#fff';
    for (const poly of polys) {
      cx.beginPath();
      for (const ring of poly) ring.forEach(([lo, la], k) => { const x = ((lo + 180) / 360) * W, y = ((90 - la) / 180) * H; k ? cx.lineTo(x, y) : cx.moveTo(x, y); });
      cx.fill('evenodd');
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace;
    tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.flipY = true;
    this.u.uMask.value?.dispose(); this.u.uMask.value = tex;
    this.target = 1; this.extent = extentOf(polys);
    return this.extent;
  }

  /** Eases the fade in and out; hidden on the flat map. */
  update(now) {
    const want = this.g.flat ? 0 : this.target, dt = Math.min(0.25, (now - (this.t || now)) / 1000); this.t = now;
    this.op += (want - this.op) * Math.min(1, dt * 4);
    if (Math.abs(want - this.op) < 0.002) this.op = want;
    this.mesh.visible = this.op > 0.002 && !!this.u.uMask.value;
    this.u.uOp.value = this.op * 0.84;
  }
}
