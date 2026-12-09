// More studio miniatures of real landmarks (second set). Same rules as landmarks.js: stylised,
// keeping the silhouette and materials that make each place recognisable at marker size.
// meta: [name, city, lat, lon, size class, builder(k)]

const PI = Math.PI;
const ring = (n, r, f) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; f(Math.cos(a) * r, Math.sin(a) * r, a, i); } };
const onion = (k, r, mat, x, y, z) => { k.lathe([[0, 0], [r, 0.1], [r * 1.25, r * 0.7], [r, r * 1.3], [r * 0.4, r * 1.8], [0, r * 2.4]], mat, x, y, z, 24); };
const arches = (w, h, opens) => { // outline of a wall w x h with round-topped openings [[centre x, half-width, spring height]]
  const pts = [[-w / 2, 0]];
  for (const [cx, t, sp] of opens) { pts.push([cx - t, 0], [cx - t, sp]); for (let i = 1; i < 12; i++) { const a = PI - (i / 12) * PI; pts.push([cx + Math.cos(a) * t, sp + Math.sin(a) * t]); } pts.push([cx + t, sp], [cx + t, 0]); }
  pts.push([w / 2, 0], [w / 2, h], [-w / 2, h]); return pts; };
const arch = (w, h, t) => [arches(w, h, [[0, t, h * 0.62]]), []];

export const LANDMARKS2 = {
  louvre: ['Louvre Pyramid', 'Paris', 48.8606, 2.3376, 'low', (k) => {
    k.ground(16, 12);
    k.box(15, 3, 2.6, k.win(30, 4, '#d9c9a6', '#4a5560', 0.1), 0, 0.12, -4.4);
    k.box(2.6, 3, 7, k.win(5, 4, '#d9c9a6', '#4a5560', 0.1), -6.2, 0.12, -0.5); k.box(2.6, 3, 7, k.win(5, 4, '#d9c9a6', '#4a5560', 0.1), 6.2, 0.12, -0.5);
    k.box(15.4, 0.6, 3, k.m.roof, 0, 3.12, -4.4);
    k.pyramid(5, 3.4, k.m.clear, 0, 0.12, 2.2);
    for (const x of [-3.6, 3.6]) k.pyramid(1.4, 1, k.m.clear, x, 0.12, 2.8);
    k.box(9, 0.04, 2, k.m.water, 0, 0.12, 5.2);
  }],
  arc: ['Arc de Triomphe', 'Paris', 48.8738, 2.2950, 'mid', (k) => {
    k.ground(10, 7);
    k.extrude(arches(7, 8, [[0, 1.6, 4.6]]), 3.6, k.m.sand, 0, 0.12, 0);
    k.box(7.3, 0.5, 3.9, k.m.stone, 0, 6.5); k.box(7, 1.4, 3.6, k.m.sand, 0, 7);
  }],
  notredame: ['Notre-Dame', 'Paris', 48.8530, 2.3499, 'mid', (k) => {
    const st = k.m.sand;
    k.ground(16, 8);
    for (const z of [-1.6, 1.6]) k.box(3, 9, 2.6, k.arcade('#cdb98d', 2, 4), -6, 0.12, z);
    k.box(3, 4, 6, st, -6, 0.12);
    k.box(11, 5, 4.4, k.arcade('#cdb98d', 8, 2), 0.5, 0.12);
    k.extrude([[-2.4, 0], [2.4, 0], [0, 2.6]], 11, k.m.roof, 0.5, 5.12, 0, PI / 2);
    k.cyl(0.9, 0.9, 1.8, k.arcade('#cdb98d', 6, 1), 1.5, 5.12, 0, 16); k.cone(0.4, 4.5, k.m.roof, 1.5, 7.6, 0, 8);
    k.cyl(2.2, 2.2, 5, st, 6.5, 0.12, 0, 24);
  }],
  sacrecoeur: ['Sacré-Cœur', 'Paris', 48.8867, 2.3431, 'mid', (k) => {
    const w = k.m.white;
    k.ground(12, 10);
    k.box(8, 4, 6, k.arcade('#f1ece2', 5, 2), 0, 0.12);
    k.cyl(1.6, 1.6, 2.4, k.arcade('#f1ece2', 10, 1), 0, 4.12, 0, 24); k.dome(1.7, w, 0, 6.5, 0, 0.5, 1.5); k.cone(0.25, 1.2, w, 0, 9, 0, 12);
    for (const [x, z] of [[-3, 2], [3, 2], [-3, -2], [3, -2]]) { k.cyl(0.6, 0.6, 1.2, w, x, 4.12, z, 16); k.dome(0.62, w, x, 5.3, z, 0.5, 1.4); }
    k.box(1.4, 9, 1.4, k.arcade('#f1ece2', 2, 5), 0, 0.12, -3.6); k.dome(0.8, w, 0, 9.1, -3.6, 0.5, 1.6);
  }],
  towerbridge: ['Tower Bridge', 'London', 51.5055, -0.0754, 'mid', (k) => {
    k.ground(18, 6, k.m.water);
    for (const x of [-3.5, 3.5]) {
      k.box(2.4, 1.2, 3, k.m.stone, x, 0.12);
      k.box(2, 8, 2.4, k.arcade('#c8b590', 2, 4), x, 1.3);
      k.pyramid(2.2, 1.8, k.m.roof, x, 9.3);
      for (const [dx, dz] of [[0.9, 1.1], [-0.9, 1.1], [0.9, -1.1], [-0.9, -1.1]]) k.cone(0.22, 2, k.m.roof, x + dx, 9.3, dz, 8);
    }
    k.box(5, 0.5, 1.6, k.m.blue, 0, 7.6); k.box(5, 0.5, 1.6, k.m.blue, 0, 2);
    for (const s of [-1, 1]) { k.box(5, 0.4, 2, k.m.blue, s * 7.5, 2); k.tube([[s * 4.6, 7.6, 0], [s * 7.5, 4.5, 0], [s * 9.5, 2.3, 0]], 0.18, k.m.blue); }
  }],
  londoneye: ['London Eye', 'London', 51.5033, -0.1196, 'tall', (k) => {
    k.ground(12, 6);
    const c = 9.2;
    k.torus(8.5, 0.15, k.m.white, 0, c, 0, 0); k.torus(8.1, 0.08, k.m.white, 0, c, 0, 0);
    ring(16, 8.3, (x, y, a) => { k.beam([0, c, 0], [x, c + y, 0], 0.05, k.m.metal); k.add(new k.Cap(0.25, 0.35, 4, 8), k.m.clear, x * 1.04, c + y * 1.04, 0, 0, 0, PI / 2); });
    k.cyl(0.6, 0.6, 0.6, k.m.metal, 0, c - 0.3, 0, 16);
    k.beam([-2.5, 0, 2.5], [0, c, 0], 0.35, k.m.white); k.beam([2.5, 0, 2.5], [0, c, 0], 0.35, k.m.white);
  }],
  shard: ['The Shard', 'London', 51.5045, -0.0865, 'tall', (k) => {
    k.ground(8, 8);
    k.prism(0.4, 3.2, 27, k.win(6, 60, '#d6e2e8', '#6f8693', 0.03), 0, 0.12);
    k.prism(0.05, 0.45, 3, k.m.clear, 0, 27.1);
  }],
  gherkin: ['30 St Mary Axe (Gherkin)', 'London', 51.5145, -0.0803, 'tall', (k) => {
    k.ground(8, 8);
    k.lathe([[0, 0], [2.4, 0], [3, 4], [3.1, 8], [2.6, 13], [1.4, 16.5], [0, 17.6]], k.win(16, 30, '#3e5a6a', '#5f7f8f', 0.04), 0, 0.12, 0, 40);
  }],
  flatiron: ['Flatiron Building', 'New York', 40.7411, -73.9897, 'tall', (k) => {
    k.ground(9, 8);
    k.extrude([[-3.5, -3], [3.5, -3], [0.2, 3.4], [-0.2, 3.4]], 15, k.win(14, 30, '#d9cdb6', '#47535c', 0.1), 0, 7.62, 0, 0).rotation.x = PI / 2;
    k.extrude([[-3.7, -3.2], [3.7, -3.2], [0.2, 3.6], [-0.2, 3.6]], 0.6, k.m.stone, 0, 15.42, 0, 0).rotation.x = PI / 2;
  }],
  chrysler: ['Chrysler Building', 'New York', 40.7516, -73.9755, 'tall', (k) => {
    const w = k.win(10, 40, '#d0cab9', '#3c4852', 0.1);
    k.ground(9, 9);
    k.box(7, 4, 7, w, 0, 0.12); k.box(5, 14, 5, w, 0, 4.1); k.box(4, 3, 4, w, 0, 18.1);
    for (let i = 0; i < 5; i++) k.cyl(1.9 - i * 0.35, 2.1 - i * 0.35, 1.1, k.m.metal, 0, 21.1 + i * 1.1, 0, 4);
    k.cone(0.6, 4, k.m.metal, 0, 26.6, 0, 8);
  }],
  onewtc: ['One World Trade Center', 'New York', 40.7127, -74.0134, 'tall', (k) => {
    k.ground(9, 9);
    k.box(6, 3, 6, k.m.metal, 0, 0.12);
    k.prism(1.6, 3, 24, k.win(10, 70, '#c8d4dc', '#6b8291', 0.03), 0, 3.1, 0, PI / 4);
    k.cyl(0.04, 0.3, 7, k.m.metal, 0, 27.1, 0, 8);
  }],
  pisa: ['Leaning Tower', 'Pisa', 43.7230, 10.3966, 'tall', (k) => {
    k.ground(8, 8);
    const g = new k.g.constructor(); g.rotation.z = 0.07; k.g.add(g);
    const kk = Object.create(k); kk.g = g;
    for (let i = 0; i < 8; i++) { kk.cyl(1.8, 1.8, 1.7, k.arcade('#f1ece0', 12, 1), 0, 0.12 + i * 1.7, 0, 24); kk.cyl(1.95, 1.95, 0.15, k.m.white, 0, 1.75 + i * 1.7, 0, 24); }
    kk.cyl(1.2, 1.2, 1.4, k.arcade('#f1ece0', 8, 1), 0, 13.7, 0, 16);
  }],
  stpeters: ["St Peter's Basilica", 'Vatican City', 41.9022, 12.4539, 'mid', (k) => {
    k.ground(14, 12);
    k.box(12, 4.4, 3, k.arcade('#e6dcc7', 9, 2), 0, 0.12, 3.5); k.box(8, 5, 8, k.m.stone, 0, 0.12, -1.5);
    k.cyl(2.6, 2.6, 2.4, k.arcade('#e6dcc7', 16, 1), 0, 5.12, -1.5, 32); k.dome(2.7, k.m.copper, 0, 7.5, -1.5, 0.5, 1.25);
    k.cyl(0.5, 0.5, 1, k.m.white, 0, 10.8, -1.5, 12); k.cone(0.4, 0.8, k.m.copper, 0, 11.8, -1.5, 12);
    for (const s of [-1, 1]) k.beam([s * 6, 0, 6], [s * 9, 0, 10], 1.2, k.arcade('#e6dcc7', 6, 1));
  }],
  duomo: ['Florence Cathedral (Duomo)', 'Florence', 43.7731, 11.2560, 'mid', (k) => {
    k.ground(16, 9);
    k.box(10, 4, 4.4, k.arcade('#ece6da', 8, 2), -2, 0.12);
    k.cyl(3, 3, 3, k.m.white, 4, 0.12, 0, 8); k.cyl(2.6, 2.6, 1.4, k.arcade('#ece6da', 8, 1), 4, 3.12, 0, 8);
    k.dome(2.7, k.m.tile, 4, 4.5, 0, 0.5, 1.45); k.cyl(0.4, 0.5, 1.2, k.m.white, 4, 8.3, 0, 8); k.cone(0.3, 0.7, k.m.gold, 4, 9.5, 0, 8);
    k.box(1.6, 11, 1.6, k.arcade('#ece6da', 2, 6), -5.5, 0.12, 3); k.box(1.9, 0.4, 1.9, k.m.white, -5.5, 11.1, 3);
  }],
  colosseoMilan: ['Milan Cathedral', 'Milan', 45.4642, 9.1900, 'mid', (k) => {
    k.ground(14, 9);
    k.box(12, 5, 6, k.arcade('#efe9dd', 10, 3), 0, 0.12);
    k.extrude([[-3, 0], [3, 0], [0, 2.4]], 12, k.m.white, 0, 5.12, 0, PI / 2);
    for (let i = 0; i < 13; i++) for (const z of [-3, 3]) k.cone(0.12, 1.6, k.m.white, -5.6 + i * 0.93, 5.12, z, 6);
    k.cone(0.3, 6, k.m.white, 2, 7, 0, 8); k.sphere(0.25, k.m.gold, 2, 13.1, 0, 12);
  }],
  tajmahal: ['Taj Mahal', 'Agra', 27.1751, 78.0421, 'mid', (k) => {
    const w = k.m.white;
    k.ground(14, 14);
    k.box(11, 0.9, 11, w, 0, 0.12);
    k.box(6, 4.2, 6, k.arcade('#f4f1ea', 3, 2), 0, 1.02);
    k.cyl(1.8, 1.8, 1.4, w, 0, 5.2, 0, 24); onion(k, 2, w, 0, 6.6, 0); k.cone(0.1, 1.2, k.m.gold, 0, 11.4, 0, 8);
    for (const [x, z] of [[-2.2, 2.2], [2.2, 2.2], [-2.2, -2.2], [2.2, -2.2]]) { k.cyl(0.55, 0.55, 0.8, w, x, 5.2, z, 12); k.dome(0.6, w, x, 6, z, 0.5, 1.3); }
    for (const [x, z] of [[-5, 5], [5, 5], [-5, -5], [5, -5]]) { k.cyl(0.32, 0.4, 8, w, x, 1.02, z, 12); k.dome(0.45, w, x, 9.1, z, 0.5, 1.2); }
  }],
  burjalarab: ['Burj Al Arab', 'Dubai', 25.1412, 55.1853, 'tall', (k) => {
    k.ground(9, 9, k.m.sand);
    const sail = []; for (let i = 0; i <= 16; i++) { const t = i / 16; sail.push([-1.5 + Math.sin(t * PI) * 3.6 * (1 - t * 0.35), t * 22]); }
    sail.push([-1.5, 22], [-1.5, 0]);
    k.extrude(sail, 3.4, k.win(6, 40, '#f4f6f6', '#c9d2d6', 0.05), 0, 0.12, 0, PI / 2);
    k.beam([-1.5, 0.12, 1.6], [-1.5, 24, 0], 0.35, k.m.white); k.beam([-1.5, 0.12, -1.6], [-1.5, 24, 0], 0.35, k.m.white);
    k.cyl(1.3, 1.3, 0.2, k.m.white, 1.4, 16, 0, 24);
  }],
  stbasil: ["St Basil's Cathedral", 'Moscow', 55.7525, 37.6231, 'mid', (k) => {
    k.ground(12, 12);
    k.box(8, 3, 8, k.m.redbrick, 0, 0.12);
    k.cyl(1, 1.3, 6, k.m.redbrick, 0, 3.12, 0, 8); k.cone(1, 4, k.m.redbrick, 0, 9.1, 0, 8); onion(k, 0.45, k.m.gold, 0, 13, 0);
    const cols = [k.m.green, k.m.red, k.m.blue, k.m.orange, k.m.copper, k.m.gold, k.m.red, k.m.blue];
    ring(8, 3, (x, z, a, i) => { const h = i % 2 ? 2.4 : 3.6; k.cyl(0.6, 0.7, h, k.m.redbrick, x, 3.12, z, 8); onion(k, 0.7, cols[i], x, 3.12 + h, z); });
  }],
  atomium: ['Atomium', 'Brussels', 50.8949, 4.3415, 'tall', (k) => {
    k.ground(10, 10);
    const s = 3.2, c = [0, 9, 0], pts = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) pts.push([x * s, 9 + y * s, z * s]);
    for (const p of [...pts, c]) k.sphere(1.05, k.m.metal, ...p, 24);
    for (const p of pts) k.beam(c, p, 0.3, k.m.metal);
    for (const a of pts) for (const b of pts) { const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); if (d === s * 2 && a < b) k.beam(a, b, 0.25, k.m.metal); }
    for (const p of pts.filter((p) => p[1] < 9)) k.beam([p[0] * 0.6, 0, p[2] * 0.6], p, 0.3, k.m.concrete);
  }],
  harbourbridge: ['Sydney Harbour Bridge', 'Sydney', -33.8523, 151.2108, 'mid', (k) => {
    k.ground(20, 5, k.m.water);
    const arc = []; for (let i = 0; i <= 16; i++) { const t = i / 16; arc.push([-8 + t * 16, 1 + Math.sin(t * PI) * 6, 0]); }
    for (const z of [-1, 1]) k.tube(arc.map(([x, y]) => [x, y, z]), 0.3, k.m.iron);
    k.box(19, 0.4, 2.6, k.m.iron, 0, 2.4);
    for (let i = 1; i < 16; i += 2) { const [x, y] = arc[i]; for (const z of [-1, 1]) k.beam([x, 2.6, z], [x, y, z], 0.1, k.m.iron); }
    for (const x of [-8.6, 8.6]) { k.box(1.6, 4.5, 3, k.m.sand, x, 0.12); }
  }],
  neuschwanstein: ['Neuschwanstein Castle', 'Füssen', 47.5576, 10.7498, 'mid', (k) => {
    const w = k.m.white;
    k.ground(12, 8, k.m.grass);
    k.box(7, 5, 3, k.arcade('#f2eee6', 6, 3), 0, 0.12); k.extrude([[-1.6, 0], [1.6, 0], [0, 1.6]], 7, k.m.blue, 0, 5.12, 0, PI / 2);
    for (const [x, z, h] of [[-3.8, 1, 8], [3.8, -1, 6.5], [1.5, 1.8, 9.5], [-1, -1.8, 5.5]]) { k.cyl(0.7, 0.7, h, w, x, 0.12, z, 16); k.cone(0.85, 2.4, k.m.blue, x, h + 0.12, z, 16); }
    k.box(2, 7, 2, w, 5.5, 0.12, 1); k.cone(1.2, 2, k.m.blue, 5.5, 7.12, 1, 4);
  }],
  stonehenge: ['Stonehenge', 'Amesbury', 51.1789, -1.8262, 'low', (k) => {
    k.ground(13, 13, k.m.grass);
    ring(16, 5, (x, z, a) => { k.box(0.9, 3, 0.6, k.m.concrete, x, 0.12, z, -a); });
    ring(16, 5, (x, z, a) => { k.box(2.2, 0.5, 0.65, k.m.concrete, x, 3.12, z, -a + PI / 2 + PI / 16); });
    for (let i = 0; i < 5; i++) { const a = PI * 0.15 + i * PI * 0.35, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6; k.box(0.8, 3.8, 0.6, k.m.concrete, x - 0.5, 0.12, z, -a); k.box(0.8, 3.8, 0.6, k.m.concrete, x + 0.5, 0.12, z, -a); k.box(2, 0.5, 0.65, k.m.concrete, x, 3.92, z, -a + PI / 2); }
  }],
  chichenitza: ['El Castillo (Chichén Itzá)', 'Mérida', 20.6843, -88.5678, 'mid', (k) => {
    k.ground(14, 14, k.m.grass);
    for (let i = 0; i < 9; i++) k.box(12 - i * 1.1, 0.8, 12 - i * 1.1, k.m.sand, 0, 0.12 + i * 0.8);
    for (let s = 0; s < 4; s++) k.box(1.6, 0.1, 7, k.m.stone, 0, 3.6, 0, s * PI / 2).rotation.x = 0.7;
    k.box(2.6, 1.8, 2.6, k.m.sand, 0, 7.32);
  }],
  transamerica: ['Transamerica Pyramid', 'San Francisco', 37.7952, -122.4028, 'tall', (k) => {
    k.ground(8, 8);
    k.prism(0.3, 2.8, 22, k.win(8, 50, '#ece9e2', '#4d5b66', 0.08), 0, 0.12);
    for (const s of [-1, 1]) k.prism(0.2, 0.9, 6, k.m.white, s * 1.8, 6, 0);
    k.prism(0.05, 0.3, 4, k.m.white, 0, 22.1);
  }],
  gatewayarch: ['Gateway Arch', 'St. Louis', 38.6247, -90.1848, 'tall', (k) => {
    k.ground(16, 6, k.m.grass);
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * 2 - 1; pts.push([t * 7, 0.12 + 20 * (1 - Math.cosh(t * 2.3) + 1) / (1 + 1) * (1 - 0), 0]); }
    const h = (x) => 20 * (Math.cosh(2.3) - Math.cosh(x / 7 * 2.3)) / (Math.cosh(2.3) - 1);
    k.tube(pts.map(([x]) => [x, 0.12 + h(x), 0]), 0.45, k.m.metal);
  }],
  washmonument: ['Washington Monument', 'Washington DC', 38.8895, -77.0353, 'tall', (k) => {
    k.ground(9, 9, k.m.grass);
    ring(24, 3.8, (x, z) => { k.cyl(0.02, 0.02, 2, k.m.metal, x, 0.12, z, 4); k.box(0.4, 0.25, 0.02, k.m.red, x + 0.2, 1.8, z); });
    k.prism(0.95, 1.4, 22, k.m.stone, 0, 0.12); k.pyramid(1.9, 2.2, k.m.stone, 0, 22.1);
  }],
  bluemosque: ['Blue Mosque', 'Istanbul', 41.0054, 28.9768, 'mid', (k) => {
    const w = k.m.concrete;
    k.ground(14, 14);
    k.box(8, 3, 8, k.arcade('#d7d4cd', 6, 2), 0, 0.12);
    k.cyl(2.6, 2.6, 1, w, 0, 3.12, 0, 24); k.dome(2.8, k.m.roof, 0, 4.1, 0, 0.5, 0.9); k.cone(0.15, 1, k.m.gold, 0, 6.6, 0, 8);
    for (const [x, z] of [[0, 3], [0, -3], [3, 0], [-3, 0]]) k.dome(1.4, k.m.roof, x, 3.12, z, 0.5, 0.8);
    for (const [x, z] of [[-5, 5], [5, 5], [-5, -5], [5, -5], [-5, 0], [5, 0]]) { k.cyl(0.3, 0.35, 9, k.m.white, x, 0.12, z, 12); k.cone(0.35, 2, k.m.roof, x, 9.1, z, 12); }
  }],
  torii: ['Itsukushima Torii', 'Hiroshima', 34.2959, 132.3197, 'mid', (k) => {
    k.ground(12, 6, k.m.water);
    const r = k.m.red;
    for (const x of [-3, 3]) { k.cyl(0.4, 0.45, 7, r, x, 0.12, 0, 16); for (const z of [-1.4, 1.4]) k.cyl(0.2, 0.22, 4, r, x, 0.12, z, 12); }
    k.box(8, 0.5, 0.6, r, 0, 5.4);
    k.extrude([[-5.2, 0], [5.2, 0], [5.4, 0.7], [0, 0.45], [-5.4, 0.7]], 0.9, k.m.dark, 0, 7.12, 0);
    k.box(9.6, 0.4, 0.8, r, 0, 6.72);
  }],
  skytree: ['Tokyo Skytree', 'Tokyo', 35.7101, 139.8107, 'tall', (k) => {
    k.ground(8, 8);
    k.cyl(0.7, 2.6, 22, k.lattice('#d8dde0'), 0, 0.12, 0, 3);
    k.cyl(0.7, 0.7, 22, k.m.white, 0, 0.12, 0, 16);
    k.cyl(1.3, 1.3, 1, k.m.darkglass, 0, 15, 0, 24); k.cyl(1, 1, 0.7, k.m.darkglass, 0, 21, 0, 24);
    k.cyl(0.25, 0.6, 7, k.m.white, 0, 22.1, 0, 12);
  }],
  forbiddencity: ['Forbidden City (Hall of Supreme Harmony)', 'Beijing', 39.9163, 116.3972, 'low', (k) => {
    k.ground(14, 10);
    for (let i = 0; i < 3; i++) k.box(12 - i, 0.6, 8 - i, k.m.white, 0, 0.12 + i * 0.6);
    k.box(9, 2.6, 4.4, k.arcade('#9b2a22', 9, 1), 0, 1.92);
    k.extrude([[-5.8, 0], [5.8, 0], [4.8, 1.2], [-4.8, 1.2]], 6, k.m.gold, 0, 4.52, 0);
    k.extrude([[-4.6, 0], [4.6, 0], [3.4, 1.4], [-3.4, 1.4]], 4.2, k.m.gold, 0, 5.72, 0);
  }],
  shanghaitower: ['Shanghai Tower', 'Shanghai', 31.2335, 121.5056, 'tall', (k) => {
    k.ground(9, 9);
    const g = k.win(3, 3, '#c9d6dd', '#7590a0', 0.03);
    for (let i = 0; i < 26; i++) { const t = i / 26; k.cyl(2.8 - t * 1.6, 2.9 - t * 1.6, 1.1, g, 0, 0.12 + i * 1.1, 0, 3).rotation.y = t * 2.1; }
  }],
  supertrees: ['Supertree Grove', 'Singapore', 1.2816, 103.8636, 'mid', (k) => {
    k.ground(12, 10, k.m.grass);
    for (const [x, z, h] of [[0, 0, 9], [-3.5, 2, 7], [3.2, 2.5, 7.5], [-2.5, -2.8, 6], [3, -2.5, 6.5]]) {
      k.cyl(0.25, 0.5, h, k.m.green, x, 0.12, z, 10);
      k.cyl(2.2, 0.4, 1.4, k.lattice('#7c5aa6'), x, h - 1.1, z, 16, true);
    }
    k.tube([[-3.5, 6, 2], [0, 6.5, 0], [3.2, 6, 2.5]], 0.12, k.m.metal);
  }],
  lotustemple: ['Lotus Temple', 'Delhi', 28.5535, 77.2588, 'low', (k) => {
    k.ground(12, 12, k.m.water);
    k.cyl(5.4, 5.6, 0.6, k.m.white, 0, 0.12, 0, 9);
    for (const [r, s, h] of [[3.6, 1.1, 2.6], [2.4, 1, 4]]) ring(9, r * 0.5, (x, z, a) => { const p = k.sphere(1, k.m.white, x, 0.7, z, 16); p.scale.set(s * 0.8, h, s * 0.45); p.rotation.y = -a; p.rotation.z = 0.25; });
  }],
  bellasartes: ['Palacio de Bellas Artes', 'Mexico City', 19.4352, -99.1413, 'mid', (k) => {
    k.ground(12, 10);
    k.box(10, 4, 7, k.arcade('#f0ebe0', 8, 2), 0, 0.12);
    k.cyl(2.2, 2.2, 1, k.m.white, 0, 4.12, 0, 24); k.dome(2.3, k.m.orange, 0, 5.1, 0, 0.5, 1.3); k.sphere(0.4, k.m.gold, 0, 8.2, 0, 12);
    for (const x of [-4, 4]) { k.dome(1, k.m.orange, x, 4.12, 2.5, 0.5, 1.2); }
  }],
  frontenac: ['Château Frontenac', 'Quebec City', 46.8118, -71.2051, 'mid', (k) => {
    k.ground(12, 9);
    k.box(9, 6, 3, k.win(14, 8, '#9b4a36', '#2f3a40', 0.15), 0, 0.12); k.box(3, 6, 6, k.win(4, 8, '#9b4a36', '#2f3a40', 0.15), -3, 0.12, 2);
    k.extrude([[-4.5, 0], [4.5, 0], [3.8, 2], [-3.8, 2]], 3, k.m.copper, 0, 6.12, 0);
    k.box(2.6, 10, 2.6, k.win(3, 14, '#9b4a36', '#2f3a40', 0.15), 1, 0.12, 0.5); k.pyramid(3, 3.4, k.m.copper, 1, 10.1, 0.5);
    for (const x of [-4, 4]) { k.cyl(0.6, 0.6, 7, k.m.redbrick, x, 0.12, 1.5, 12); k.cone(0.75, 2, k.m.copper, x, 7.12, 1.5, 12); }
  }],
  peacetower: ['Peace Tower (Parliament Hill)', 'Ottawa', 45.4236, -75.7009, 'tall', (k) => {
    k.ground(14, 8, k.m.grass);
    k.box(12, 3.6, 4, k.arcade('#c9bb98', 12, 2), 0, 0.12); k.extrude([[-2, 0], [2, 0], [0, 1.6]], 12, k.m.copper, 0, 3.72, 0, PI / 2);
    k.box(2.4, 12, 2.4, k.arcade('#c9bb98', 2, 6), 0, 0.12, 2.6); k.box(2.8, 1.2, 2.8, k.m.sand, 0, 12.1, 2.6);
    k.pyramid(2.6, 4.5, k.m.copper, 0, 13.3, 2.6); k.cyl(0.03, 0.03, 2, k.m.metal, 0, 17.7, 2.6, 6); k.box(0.8, 0.5, 0.02, k.m.red, 0.4, 19.1, 2.6);
  }],
  stratosphere: ['The STRAT Tower', 'Las Vegas', 36.1475, -115.1566, 'tall', (k) => {
    k.ground(9, 9);
    for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; k.beam([Math.sin(a) * 2.6, 0.12, Math.cos(a) * 2.6], [Math.sin(a) * 0.9, 20, Math.cos(a) * 0.9], 0.7, k.m.concrete); }
    k.cyl(0.9, 1.2, 20, k.m.concrete, 0, 0.12, 0, 16);
    k.cyl(2.6, 2, 1.4, k.m.darkglass, 0, 20, 0, 32); k.cyl(2.3, 2.6, 1.2, k.m.white, 0, 21.4, 0, 32);
    k.cyl(0.2, 0.3, 4, k.m.red, 0, 22.6, 0, 8);
  }],
  luxor: ['Luxor pyramid', 'Las Vegas', 36.0955, -115.1761, 'mid', (k) => {
    k.ground(13, 13, k.m.sand);
    k.pyramid(11, 8.5, k.m.darkglass, 0, 0.12);
    k.cyl(0.05, 0.4, 6, k.m.warm, 0, 8.6, 0, 8);
    k.box(2, 3, 2, k.m.sand, 0, 0.12, 6.5); k.sphere(0.8, k.m.sand, 0, 3.6, 6.5, 12);
  }],
  spire: ['The Spire', 'Dublin', 53.3498, -6.2603, 'tall', (k) => {
    k.ground(6, 6);
    k.cyl(0.02, 0.6, 30, k.m.metal, 0, 0.12, 0, 16);
  }],
  hapenny: ["Ha'penny Bridge", 'Dublin', 53.3463, -6.2631, 'low', (k) => {
    k.ground(16, 5, k.m.water);
    const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([-7 + t * 14, 0.4 + Math.sin(t * PI) * 2.2]); }
    for (const z of [-1, 1]) { k.tube(pts.map(([x, y]) => [x, y, z]), 0.12, k.m.white); k.tube(pts.map(([x, y]) => [x, y + 0.9, z]), 0.06, k.m.white); }
    k.tube(pts.map(([x, y]) => [x, y, 0]), 0.9, k.m.dark).scale.z = 1;
  }],
  riesenrad: ['Wiener Riesenrad', 'Vienna', 48.2166, 16.3958, 'tall', (k) => {
    k.ground(12, 6);
    const c = 9;
    k.torus(8, 0.12, k.m.red, 0, c, 0, 0); k.torus(8, 0.12, k.m.red, 0, c, 0.8, 0);
    ring(15, 8, (x, y) => { k.beam([0, c, 0.4], [x, c + y, 0.4], 0.06, k.m.red); k.box(1.1, 0.8, 1.6, k.m.red, x * 1.08, c + y * 1.08 - 0.4, 0.4); });
    for (const s of [-1, 1]) for (const z of [-1, 1.8]) k.beam([s * 3.5, 0.12, z], [0, c, 0.4], 0.2, k.m.red);
  }],
  stephansdom: ["St Stephen's Cathedral", 'Vienna', 48.2085, 16.3731, 'tall', (k) => {
    k.ground(14, 8);
    k.box(10, 4.5, 4.6, k.arcade('#c7b896', 8, 2), 0, 0.12);
    k.extrude([[-2.6, 0], [2.6, 0], [0, 5]], 10, k.win(20, 10, '#d8a33a', '#2f6a5a', 0), 0, 4.62, 0, PI / 2);
    k.box(2.2, 6, 2.2, k.arcade('#c7b896', 2, 3), -3, 0.12, 2.8); k.cone(1.4, 11, k.arcade('#c7b896', 4, 6), -3, 6.12, 2.8, 8);
  }],
  frauenkirche: ['Frauenkirche', 'Munich', 48.1386, 11.5736, 'tall', (k) => {
    k.ground(12, 8);
    k.box(9, 6, 5, k.win(6, 3, '#9b4a36', '#2c3238', 0.05), 1.5, 0.12);
    k.extrude([[-2.7, 0], [2.7, 0], [0, 4.4]], 9, k.m.tile, 1.5, 6.12, 0, PI / 2);
    for (const z of [-1.2, 1.2]) { k.box(2.2, 11, 2.2, k.m.redbrick, -4, 0.12, z); k.cyl(1.1, 1.2, 1, k.m.copper, -4, 11.1, z, 16); onion(k, 0.95, k.m.copper, -4, 12, z); }
  }],
  puertaalcala: ['Puerta de Alcalá', 'Madrid', 40.4200, -3.6887, 'low', (k) => {
    k.ground(14, 5);
    k.extrude(arches(12, 4.2, [[-4.4, 0.6, 1.8], [-1.6, 0.85, 2.3], [1.6, 0.85, 2.3], [4.4, 0.6, 1.8]]), 2.2, k.m.stone, 0, 0.12, 0);
    k.box(12.4, 0.5, 2.4, k.m.white, 0, 4.3); k.box(4, 1.6, 2, k.m.stone, 0, 4.8); k.extrude([[-2, 0], [2, 0], [0, 0.8]], 2, k.m.stone, 0, 6.4, 0);
  }],
  stockholmhall: ['Stockholm City Hall', 'Stockholm', 59.3275, 18.0543, 'tall', (k) => {
    k.ground(13, 9, k.m.water);
    k.box(10, 4, 6, k.win(14, 5, '#9b4a36', '#2f3a40', 0.1), -1, 0.12);
    k.box(2.6, 13, 2.6, k.m.redbrick, 4, 0.12, -1.5); k.box(2.2, 2, 2.2, k.m.copper, 4, 13.1, -1.5);
    k.cone(0.9, 2, k.m.copper, 4, 15.1, -1.5, 8); k.sphere(0.35, k.m.gold, 4, 17.4, -1.5, 12);
  }],
  osloopera: ['Oslo Opera House', 'Oslo', 59.9075, 10.7531, 'low', (k) => {
    k.ground(16, 10, k.m.water);
    k.extrude([[-7, 0], [7, 0], [7, 1.2], [1, 3], [-7, 0.4]], 8, k.m.white, 0, 0.12, 0);
    k.box(4, 4.8, 4, k.m.clear, 2.5, 0.12, -0.5);
    k.box(2.6, 6, 3, k.win(4, 8, '#b9bcc0', '#7a7d80', 0), 0.8, 0.12, -1.8);
  }],
  helsinkicathedral: ['Helsinki Cathedral', 'Helsinki', 60.1702, 24.9522, 'mid', (k) => {
    const w = k.m.white;
    k.ground(12, 12);
    for (let i = 0; i < 4; i++) k.box(10 - i * 0.6, 0.35, 10 - i * 0.6, w, 0, 0.12 + i * 0.35);
    k.box(6, 4.5, 6, k.arcade('#f4f2ec', 4, 2), 0, 1.52);
    for (const r of [0, PI / 2, PI, PI * 1.5]) { k.extrude([[-2.4, 0], [2.4, 0], [0, 1.2]], 0.5, w, Math.sin(r) * 3.2, 6, Math.cos(r) * 3.2, r); }
    k.cyl(1.6, 1.6, 2.2, w, 0, 6, 0, 24); k.dome(1.75, k.m.copper, 0, 8.2, 0, 0.5, 1.3); k.cone(0.2, 0.8, k.m.gold, 0, 10.4, 0, 8);
    for (const [x, z] of [[-2.6, 2.6], [2.6, 2.6], [-2.6, -2.6], [2.6, -2.6]]) { k.cyl(0.6, 0.6, 1, w, x, 6, z, 12); k.dome(0.65, k.m.copper, x, 7, z, 0.5, 1.3); }
  }],
  nyhavn: ['Nyhavn harbour houses', 'Copenhagen', 55.6798, 12.5911, 'mid', (k) => {
    k.ground(16, 9, k.m.water);
    const cols = ['#d8572a', '#d8b25a', '#2d5f8a', '#c0392b', '#efe9de', '#6e7d6a', '#d9a0a0', '#3e7c8c'];
    let x = -7;
    for (let i = 0; i < 8; i++) { const w = 1.6 + (i % 3) * 0.3, h = 3.8 + ((i * 7) % 4) * 0.6; k.box(w, h, 3, k.win(3, 4, cols[i], '#2b3640', 0.1), x + w / 2, 0.12, -2.4); k.extrude([[-w / 2, 0], [w / 2, 0], [0, 1.1]], 3, k.m.tile, x + w / 2, h + 0.12, -2.4); x += w + 0.05; }
    for (const px of [-4, 0.5, 4.5]) { k.box(2.4, 0.5, 1, k.m.wood, px, 0.12, 2.2); k.cyl(0.04, 0.04, 2.6, k.m.wood, px, 0.6, 2.2, 6); }
  }],
  parliamentbud: ['Hungarian Parliament', 'Budapest', 47.5071, 19.0457, 'mid', (k) => {
    k.ground(18, 8, k.m.water);
    k.box(16, 3.6, 4.4, k.arcade('#f0ebe0', 16, 2), 0, 0.12);
    k.extrude([[-2.2, 0], [2.2, 0], [0, 2]], 16, k.m.tile, 0, 3.72, 0, PI / 2);
    k.cyl(1.6, 1.6, 3, k.arcade('#f0ebe0', 12, 2), 0, 3.72, 0, 16); k.dome(1.7, k.m.tile, 0, 6.7, 0, 0.5, 1.6); k.cone(0.3, 3.4, k.m.white, 0, 9.3, 0, 8);
    for (let i = -3; i <= 3; i++) if (i) k.cone(0.15, 2.2, k.m.white, i * 2.2, 3.72, 2.2, 6);
  }],
  tyn: ['Church of Our Lady before Týn', 'Prague', 50.0878, 14.4224, 'tall', (k) => {
    k.ground(10, 8);
    k.box(8, 6, 4.4, k.m.stone, 1, 0.12); k.extrude([[-2.2, 0], [2.2, 0], [0, 3.4]], 8, k.m.roof, 1, 6.12, 0, PI / 2);
    for (const z of [-1.2, 1.2]) { k.box(1.8, 9, 1.8, k.m.stone, -3.5, 0.12, z); k.cone(1.1, 5.5, k.m.dark, -3.5, 9.1, z, 8); for (const [dx, dz] of [[0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]]) k.cone(0.15, 1.6, k.m.dark, -3.5 + dx, 9.1, z + dz, 6); }
  }],
  palaceculture: ['Palace of Culture and Science', 'Warsaw', 52.2317, 21.0060, 'tall', (k) => {
    const st = k.win(8, 30, '#d9cfbd', '#4a5560', 0.08);
    k.ground(12, 12);
    k.box(10, 4, 10, st, 0, 0.12); k.box(6.4, 6, 6.4, st, 0, 4.1); k.box(4.4, 6, 4.4, st, 0, 10.1); k.box(3, 3, 3, st, 0, 16.1);
    k.cone(1.4, 5, k.m.stone, 0, 19.1, 0, 8); k.cyl(0.04, 0.12, 3, k.m.gold, 0, 24, 0, 6);
  }],
  grossmunster: ['Grossmünster', 'Zürich', 47.3700, 8.5440, 'tall', (k) => {
    k.ground(10, 8);
    k.box(8, 5, 5, k.arcade('#e6dfd1', 6, 2), 1, 0.12); k.extrude([[-2.5, 0], [2.5, 0], [0, 2.2]], 8, k.m.roof, 1, 5.12, 0, PI / 2);
    for (const z of [-1.3, 1.3]) { k.box(2.2, 9, 2.2, k.arcade('#e6dfd1', 2, 4), -3.6, 0.12, z); k.cyl(0.9, 0.9, 1.4, k.m.white, -3.6, 9.1, z, 8); onion(k, 0.75, k.m.dark, -3.6, 10.5, z); }
  }],
  jetdeau: ["Jet d'Eau", 'Geneva', 46.2074, 6.1559, 'tall', (k) => {
    k.ground(10, 10, k.m.water);
    k.lathe([[0, 0], [0.6, 0], [0.35, 8], [0.15, 18], [0.6, 20.5], [1.1, 21], [0, 21.4]], k.m.clear, 0, 0.12, 0, 24);
    k.box(6, 0.5, 1, k.m.stone, -3, 0.12, 0);
  }],
  edinburghcastle: ['Edinburgh Castle', 'Edinburgh', 55.9486, -3.1999, 'mid', (k) => {
    k.ground(14, 10, k.m.green);
    k.extrude([[-6, 0], [6, 0], [5, 3.5], [-4, 4], [-6, 2]], 8, k.m.concrete, 0, 0.12, 0);
    k.box(8, 3.4, 4, k.win(10, 3, '#8f8676', '#2c3238', 0.08), 0, 3.6, -1); k.box(2.4, 5, 2.4, k.m.concrete, -2.8, 3.6, 1.6);
    for (let i = 0; i < 8; i++) k.box(0.4, 0.5, 0.4, k.m.concrete, -2.8 + (i % 4 - 1.5) * 0.65, 8.6, 1.6 + (i < 4 ? -1 : 1));
    k.cyl(1.6, 1.6, 2, k.m.concrete, 4, 3.6, 1.5, 16);
  }],
  flinders: ['Flinders Street Station', 'Melbourne', -37.8183, 144.9671, 'mid', (k) => {
    k.ground(16, 7);
    k.box(14, 3.6, 4, k.arcade('#d6a24c', 14, 2), 0, 0.12);
    k.cyl(1.7, 1.7, 2, k.m.sand, -4, 3.72, 0, 24); k.dome(1.8, k.m.copper, -4, 5.7, 0, 0.5, 1.2);
    k.box(1.8, 8, 1.8, k.m.sand, 5.5, 0.12, 0); k.pyramid(1.9, 1.4, k.m.copper, 5.5, 8.1, 0);
    for (let i = 0; i < 5; i++) k.cyl(0.32, 0.32, 0.05, k.m.white, -6.4 + i * 1.6, 3.2, 2.02, 16).rotation.x = PI / 2;
  }],
  skytowerakl: ['Sky Tower', 'Auckland', -36.8485, 174.7622, 'tall', (k) => {
    k.ground(8, 8);
    k.cyl(0.9, 1.4, 20, k.m.concrete, 0, 0.12, 0, 16);
    for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; k.box(0.6, 12, 0.6, k.m.concrete, Math.sin(a) * 1.4, 0.12, Math.cos(a) * 1.4); }
    k.cyl(2.2, 1.4, 1.2, k.m.darkglass, 0, 19, 0, 24); k.cyl(1.9, 2.2, 1.2, k.m.white, 0, 20.2, 0, 24); k.cyl(1.3, 1.3, 0.8, k.m.darkglass, 0, 21.4, 0, 24);
    k.cyl(0.15, 0.4, 7, k.m.white, 0, 22.2, 0, 8);
  }],
  kingdomcentre: ['Kingdom Centre', 'Riyadh', 24.7114, 46.6744, 'tall', (k) => {
    k.ground(10, 8, k.m.sand);
    const outline = [[-3.5, 0], [3.5, 0], [3.5, 14], [2.2, 20], [0, 22], [-2.2, 20], [-3.5, 14]];
    const hole = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * PI; hole.push([Math.cos(a) * 2.2, 17 + Math.sin(a) * 2.2]); } hole.push([-2.2, 15], [2.2, 15]);
    k.extrude(outline, 2.4, k.win(10, 40, '#7d8f9a', '#4f6370', 0.04), 0, 0.12, 0, 0, [hole.reverse()]);
    k.box(4.4, 0.4, 2.2, k.m.metal, 0, 19.4);
  }],
  kicc: ['Kenyatta International Convention Centre', 'Nairobi', -1.2887, 36.8233, 'tall', (k) => {
    k.ground(12, 10, k.m.grass);
    k.cyl(1.9, 1.9, 15, k.win(16, 26, '#b5553c', '#2f3a40', 0.06), 0, 0.12, 0, 16);
    k.cyl(2.3, 2.3, 0.5, k.m.concrete, 0, 15.12, 0, 16); k.cyl(1.9, 1.9, 0.6, k.m.concrete, 0, 15.6, 0, 16);
    k.cyl(2.4, 2.4, 2, k.m.redbrick, 5, 0.12, 2, 32); k.cone(2.6, 1.6, k.m.redbrick, 5, 2.12, 2, 32);
  }],
  hassan2: ['Hassan II Mosque', 'Casablanca', 33.6084, -7.6325, 'tall', (k) => {
    k.ground(14, 10, k.m.water);
    k.box(11, 3.4, 7, k.arcade('#e9e3d5', 10, 2), -1.5, 0.12); k.extrude([[-3.6, 0], [3.6, 0], [2.6, 1.4], [-2.6, 1.4]], 11, k.m.green, -1.5, 3.52, 0, PI / 2);
    k.box(2.4, 18, 2.4, k.win(2, 18, '#e9e3d5', '#3e7c6a', 0), 5.5, 0.12, 0); k.box(1.6, 2.4, 1.6, k.m.green, 5.5, 18.1, 0); k.dome(0.6, k.m.gold, 5.5, 20.5, 0, 0.5, 1.4);
  }],
  christchurchbud: ['Fisherman\'s Bastion', 'Budapest', 47.5022, 19.0348, 'low', (k) => {
    k.ground(14, 7);
    k.box(12, 2.4, 3, k.arcade('#ece5d6', 12, 1), 0, 0.12);
    for (const x of [-5, -2.5, 0, 2.5, 5]) { k.cyl(0.8, 0.8, x === 0 ? 4.6 : 3.6, k.arcade('#ece5d6', 6, 2), x, 0.12, 0, 12); k.cone(1, x === 0 ? 2.8 : 2, k.m.roof, x, (x === 0 ? 4.6 : 3.6) + 0.12, 0, 12); }
  }],
  bostonstate: ['Massachusetts State House', 'Boston', 42.3588, -71.0638, 'mid', (k) => {
    k.ground(12, 9, k.m.grass);
    k.box(10, 5, 5, k.win(14, 5, '#9b4a36', '#2f3a40', 0.1), 0, 0.12);
    k.box(4.6, 3.6, 1.4, k.arcade('#f0ebe0', 6, 2), 0, 0.12, 3); k.extrude([[-2.4, 0], [2.4, 0], [0, 1]], 1.4, k.m.white, 0, 3.72, 3);
    k.cyl(1.7, 1.7, 1, k.m.white, 0, 5.12, 0, 24); k.dome(1.8, k.m.gold, 0, 6.1, 0, 0.5, 1.1); k.cyl(0.3, 0.3, 0.9, k.m.white, 0, 8, 0, 12); k.cone(0.3, 0.5, k.m.gold, 0, 8.9, 0, 12);
  }],
  libertybell: ['Independence Hall', 'Philadelphia', 39.9489, -75.1500, 'mid', (k) => {
    k.ground(14, 8, k.m.grass);
    k.box(10, 4, 4.4, k.win(14, 4, '#9b4a36', '#2f3a40', 0.1), 0, 0.12); k.extrude([[-2.4, 0], [2.4, 0], [0, 1.4]], 10, k.m.roof, 0, 4.12, 0, PI / 2);
    k.box(2.4, 6, 2.4, k.m.redbrick, 0, 0.12, 2.4); k.box(1.8, 2, 1.8, k.m.white, 0, 6.12, 2.4);
    k.cyl(0.8, 0.8, 1.6, k.m.white, 0, 8.12, 2.4, 8); k.cone(0.6, 1.8, k.m.white, 0, 9.7, 2.4, 8);
  }],
  hollywoodbowl: ['Hollywood Bowl', 'Los Angeles', 34.1122, -118.3391, 'low', (k) => {
    k.ground(12, 12, k.m.green);
    for (let i = 0; i < 5; i++) k.torus(4.2 - i * 0.6, 0.18, k.m.white, 0, 0.12, 1.5, 0, PI).rotation.set(0.25, 0, 0);
    k.box(8, 0.3, 4, k.m.wood, 0, 0.12, 2);
    for (let i = 0; i < 6; i++) k.torus(6 + i * 0.8, 0.25, k.m.concrete, 0, 0.12 + i * 0.25, 2, -PI / 2, PI).rotation.z = PI;
  }],
  space: ['Golden Gate Park Conservatory', 'San Francisco', 37.7726, -122.4602, 'low', (k) => {
    k.ground(14, 8, k.m.grass);
    k.box(10, 2.2, 3, k.m.clear, 0, 0.12); k.extrude([[-1.5, 0], [1.5, 0], [0, 1.4]], 10, k.m.clear, 0, 2.32, 0, PI / 2);
    k.cyl(1.8, 1.8, 2.4, k.m.clear, 0, 0.12, 0, 8); k.dome(1.9, k.m.white, 0, 2.5, 0, 0.5, 1.3);
    for (const x of [-5, 5]) k.box(1.6, 2.6, 3.4, k.m.white, x, 0.12);
  }],
};

export const CITY_LANDMARKS2 = {
  Paris: ['louvre', 'arc', 'notredame', 'sacrecoeur'], London: ['towerbridge', 'londoneye', 'shard', 'gherkin'],
  'New York': ['chrysler', 'flatiron', 'onewtc'], Florence: ['duomo'], Milan: ['colosseoMilan'], Dubai: ['burjalarab'],
  Moscow: ['stbasil'], Brussels: ['atomium'], Sydney: ['harbourbridge'], 'San Francisco': ['transamerica', 'space'],
  'Washington DC': ['washmonument'], Istanbul: ['bluemosque'], Tokyo: ['skytree'], Beijing: ['forbiddencity'],
  Shanghai: ['shanghaitower'], Singapore: ['supertrees'], Delhi: ['lotustemple'], 'Mexico City': ['bellasartes'],
  'Quebec City': ['frontenac'], Ottawa: ['peacetower'], 'Las Vegas': ['stratosphere', 'luxor'], Dublin: ['spire', 'hapenny'],
  Vienna: ['riesenrad', 'stephansdom'], Munich: ['frauenkirche'], Madrid: ['puertaalcala'], Stockholm: ['stockholmhall'],
  Oslo: ['osloopera'], Helsinki: ['helsinkicathedral'], Copenhagen: ['nyhavn'], Budapest: ['parliamentbud', 'christchurchbud'],
  Prague: ['tyn'], Warsaw: ['palaceculture'], Zürich: ['grossmunster'], Geneva: ['jetdeau'], Edinburgh: ['edinburghcastle'],
  Melbourne: ['flinders'], Auckland: ['skytowerakl'], Riyadh: ['kingdomcentre'], Nairobi: ['kicc'], Casablanca: ['hassan2'],
  Boston: ['bostonstate'], Philadelphia: ['libertybell'], 'Los Angeles': ['hollywoodbowl'], Rome: ['stpeters'],
};
