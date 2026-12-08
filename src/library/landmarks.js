// Studio miniatures of real landmarks. Stylised, not survey-accurate: each keeps the
// silhouette and materials that make the place recognisable at marker size.
// meta: [name, city, lat, lon, size class] — size sets the display height (tall / mid / low).

const deg = Math.PI / 180;

export const LANDMARKS = {
  eiffel: ['Eiffel Tower', 'Paris', 48.8584, 2.2945, 'tall', (k) => {
    const L = k.lattice('#6b5a4a'), m = k.m.iron;
    k.ground(16, 16, k.m.plinth);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      k.beam([sx * 6.2, 0, sz * 6.2], [sx * 3.4, 7, sz * 3.4], 1.5, m);
    }
    k.box(8.4, 0.6, 8.4, m, 0, 7);
    k.prism(1.9, 3.4, 5.4, L, 0, 7.6);
    k.box(4.4, 0.45, 4.4, m, 0, 13);
    k.prism(0.45, 1.9, 13, L, 0, 13.4);
    k.box(1.2, 0.8, 1.2, m, 0, 26.4);
    k.cyl(0.08, 0.15, 3, m, 0, 27.2, 0, 8);
  }],
  bigben: ['Elizabeth Tower (Big Ben)', 'London', 51.5007, -0.1246, 'tall', (k) => {
    const st = k.m.sand;
    k.ground(6, 6);
    k.box(3.2, 16, 3.2, k.win(3, 18, '#cdb68a', '#5b5245', 0.05), 0, 0.12);
    k.box(3.8, 3.6, 3.8, st, 0, 16.1);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.cyl(1.25, 1.25, 0.12, k.m.white, Math.sin(a) * 1.93, 16.1 + 0.6, Math.cos(a) * 1.93, 32).rotation.set(Math.PI / 2, 0, a); }
    k.box(3.4, 2.2, 3.4, k.arcade('#cdb68a', 3, 1), 0, 19.7);
    k.pyramid(3.6, 4.5, k.m.roof, 0, 21.9);
    for (const [x, z] of [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) k.cone(0.22, 1.6, k.m.gold, x, 21.9, z, 6);
    k.cyl(0.06, 0.12, 2.2, k.m.gold, 0, 26.2, 0, 6);
  }],
  royalalbert: ['Royal Albert Hall', 'London', 51.5009, -0.1774, 'low', (k) => {
    k.ground(12, 10);
    const drum = k.cyl(5, 5, 3.6, k.m.redbrick, 0, 0.12, 0, 64); drum.scale.z = 0.82;
    const band = k.cyl(5.05, 5.05, 0.6, k.m.sand, 0, 2.6, 0, 64); band.scale.z = 0.82;
    const d = k.dome(4.9, k.m.clear, 0, 3.7, 0, 0.5, 0.35); d.scale.z = 0.8;
    const rim = k.cyl(4.95, 4.95, 0.2, k.m.metal, 0, 3.6, 0, 64); rim.scale.z = 0.82;
    k.box(3, 3, 2, k.m.redbrick, 0, 0.12, 4.2);
  }],
  empire: ['Empire State Building', 'New York', 40.7484, -73.9857, 'tall', (k) => {
    const w = k.win(10, 40, '#c8c2b4', '#40505c', 0.08);
    k.ground(9, 9);
    k.box(8, 3, 8, w, 0, 0.12); k.box(6.6, 3, 6.6, w, 0, 3.1);
    k.box(5, 13, 4.4, w, 0, 6.1); k.box(4.2, 2, 3.6, w, 0, 19.1); k.box(3.2, 1.6, 2.8, w, 0, 21.1);
    k.cyl(0.9, 1.2, 1.8, k.m.stone, 0, 22.7, 0, 8); k.cyl(0.5, 0.8, 1.6, k.m.metal, 0, 24.5, 0, 8);
    k.cyl(0.05, 0.25, 3.5, k.m.metal, 0, 26.1, 0, 8);
  }],
  liberty: ['Statue of Liberty', 'New York', 40.6892, -74.0445, 'tall', (k) => {
    const cu = k.m.copper;
    // Star-shaped Fort Wood base.
    const star = []; for (let i = 0; i < 22; i++) { const a = i * Math.PI * 2 / 22, r = i % 2 ? 4.2 : 5.6; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
    k.extrude(star, 0.6, k.m.stone, 0, 0.3, 0).rotation.x = Math.PI / 2;
    k.box(4.2, 3.2, 4.2, k.m.stone, 0, 0.6); k.box(3.2, 3.4, 3.2, k.m.sand, 0, 3.8); k.box(3.8, 0.5, 3.8, k.m.stone, 0, 7.2);
    k.lathe([[0, 0], [1.3, 0], [1.1, 2.5], [0.95, 5], [0.8, 6.6], [0.45, 7.2], [0, 7.4]], cu, 0, 7.7, 0);
    k.sphere(0.5, cu, 0, 15.6, 0, 16);
    for (let i = 0; i < 7; i++) { const a = (-60 + i * 20) * deg; k.cone(0.08, 0.8, cu, Math.sin(a) * 0.5, 15.9, Math.cos(a) * 0.5 + 0.1, 4).rotation.set(Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9); }
    k.beam([0.6, 14, 0], [1.1, 18, 0.2], 0.4, cu);
    k.cone(0.45, 1.0, k.m.gold, 1.15, 18, 0.2, 12);
    k.box(0.5, 1.2, 0.2, cu, -0.9, 12.2, 0.4);
  }],
  radiocity: ['Radio City Music Hall', 'New York', 40.7600, -73.9800, 'mid', (k) => {
    k.ground(10, 8);
    k.box(9, 6, 6, k.win(14, 10, '#d8d0c0', '#3a4650', 0.12), 0, 0.12);
    const corner = k.cyl(3, 3, 6, k.win(14, 10, '#d8d0c0', '#3a4650', 0.12), 1.5, 0.12, 0, 48, false); corner.scale.z = 1;
    k.box(9.4, 0.7, 2.2, k.m.dark, -0.5, 1.6, 3.6);
    k.box(9.4, 0.25, 2.2, k.m.warm, -0.5, 1.4, 3.6);
    k.box(0.7, 5.5, 0.9, k.m.red, 3.6, 2.4, 3.6);
    k.box(0.75, 5.2, 0.6, k.m.warm, 3.6, 2.55, 3.85);
  }],
  cntower: ['CN Tower', 'Toronto', 43.6426, -79.3871, 'tall', (k) => {
    const c = k.m.concrete;
    k.ground(10, 10);
    for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; k.beam([Math.sin(a) * 3.5, 0, Math.cos(a) * 3.5], [Math.sin(a) * 0.6, 12, Math.cos(a) * 0.6], 0.8, c); }
    k.cyl(0.7, 1.4, 22, c, 0, 0, 0, 24);
    k.cyl(2.2, 2.2, 1.4, k.m.darkglass, 0, 21.4, 0, 48); k.cyl(2.5, 1.6, 0.8, c, 0, 22.8, 0, 48); k.cyl(1.4, 2.5, 0.8, c, 0, 20.6, 0, 48);
    k.cyl(0.55, 0.65, 5, c, 0, 23.6, 0, 16);
    k.cyl(0.8, 0.8, 0.6, k.m.darkglass, 0, 27.8, 0, 24);
    k.cyl(0.12, 0.4, 7, k.m.metal, 0, 28.6, 0, 8); k.box(0.14, 1, 0.14, k.m.red, 0, 35.4);
  }],
  opera: ['Sydney Opera House', 'Sydney', -33.8568, 151.2153, 'low', (k) => {
    k.box(17, 1.2, 8, k.m.sand, 0, 0); k.box(15, 0.4, 6.4, k.m.plinth, 0, 1.2);
    // Each shell: a sail with a near-vertical back and a sweeping front edge.
    const sail = (x, z, L, H, W, dir) => {
      const pts = [[0, 0], [L, 0]];
      for (let i = 1; i <= 8; i++) { const t = i / 8; pts.push([L * (1 - t) ** 1.6 * 0.95 + L * 0.05, H * Math.sin(t * Math.PI / 2)]); }
      pts.push([0, H * 0.92]);
      const m = k.extrude(pts, W, k.m.white, x, 1.6, z, dir < 0 ? Math.PI : 0);
      m.scale.z = 1; return m;
    };
    for (const [z, s] of [[-1.7, 1], [1.7, 0.85]]) {
      sail(-3.6, z, 3.4 * s, 6 * s, 2.6 * s, 1); sail(-1.2, z, 3.0 * s, 5.2 * s, 2.4 * s, 1); sail(1.0, z, 2.6 * s, 4.3 * s, 2.2 * s, 1);
      sail(-3.7, z, 1.6 * s, 3.4 * s, 2.2 * s, -1);
    }
    k.box(2, 1.6, 6, k.m.clear, 5.2, 1.6);
  }],
  tokyotower: ['Tokyo Tower', 'Tokyo', 35.6586, 139.7454, 'tall', (k) => {
    const R = k.lattice('#d8572a'), W = k.lattice('#f2efe8');
    k.ground(12, 12);
    k.box(7, 2.4, 7, k.win(8, 3, '#e8e2d6', '#3a4650', 0.2), 0, 0.12);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.beam([sx * 4.2, 0, sz * 4.2], [sx * 2.2, 8, sz * 2.2], 1, k.m.orange);
    k.prism(1.6, 2.6, 5, R, 0, 8); k.box(3.6, 1.1, 3.6, k.m.white, 0, 9.6);
    k.prism(1.0, 1.6, 4, W, 0, 13); k.prism(0.55, 1.0, 4.5, R, 0, 17);
    k.box(1.8, 0.8, 1.8, k.m.white, 0, 19.2);
    k.prism(0.2, 0.55, 4, R, 0, 21.5); k.cyl(0.05, 0.12, 2.5, k.m.white, 0, 25.5, 0, 6);
  }],
  budokan: ['Nippon Budokan', 'Tokyo', 35.6933, 139.7499, 'low', (k) => {
    k.ground(12, 12);
    k.cyl(5.2, 5.4, 2.6, k.m.stone, 0, 0.12, 0, 8);
    k.lathe([[6.4, 0], [5.2, 0.6], [3.6, 1.6], [2.2, 2.6], [1.2, 3.1], [0, 3.2]], k.m.copper, 0, 2.7, 0, 8);
    k.lathe([[0.5, 0], [0.7, 0.4], [0.5, 0.9], [0.15, 1.3], [0, 1.4]], k.m.gold, 0, 5.8, 0, 16);
  }],
  colosseum: ['Colosseum', 'Rome', 41.8902, 12.4922, 'low', (k) => {
    k.ground(16, 13, k.m.sand);
    const wall = k.cyl(7, 7, 5.6, k.arcade('#d8c6a2', 20, 4), 0, 0.12, 0, 64, true); wall.scale.z = 0.82;
    wall.geometry.dispose(); wall.geometry = new wall.geometry.constructor(7, 7, 5.6, 64, 1, true, 0.3, Math.PI * 1.55);
    const inner = k.cyl(5.8, 5.8, 3.8, k.arcade('#cdb891', 18, 3), 0, 0.12, 0, 64, true); inner.scale.z = 0.8;
    const floor = k.cyl(4.2, 4.2, 0.6, k.m.sand, 0, 0.12, 0, 48); floor.scale.z = 0.75;
  }],
  burj: ['Burj Khalifa', 'Dubai', 25.1972, 55.2744, 'tall', (k) => {
    const g = k.win(6, 50, '#b9c2c8', '#4b5a66', 0.03);
    k.ground(10, 10);
    const tiers = [[2.4, 10], [2.0, 16], [1.6, 22], [1.2, 27], [0.8, 31]];
    tiers.forEach(([r, h], i) => {
      for (let j = 0; j < 3; j++) { const a = j * 2 * Math.PI / 3, off = (3 - i * 0.5) * 0.5; k.cyl(r * 0.6, r * 0.65, h, g, Math.sin(a) * off, 0.12, Math.cos(a) * off, 12); }
    });
    k.cyl(0.6, 0.8, 34, g, 0, 0.12, 0, 12);
    k.cyl(0.08, 0.55, 10, k.m.metal, 0, 34, 0, 8);
  }],
  indiagate: ['India Gate', 'Delhi', 28.6129, 77.2295, 'mid', (k) => {
    k.ground(12, 6, k.m.sand);
    k.extrude([[-4, 0], [4, 0], [4, 8], [-4, 8]], 2.6, k.m.sand, 0, 0.12, 0, 0, [[[-1.6, 0], [1.6, 0], [1.6, 4.6], [1.2, 5.6], [0, 6.1], [-1.2, 5.6], [-1.6, 4.6]].map(([x, y]) => [x, y])]);
    k.box(8.6, 0.6, 3, k.m.sand, 0, 8.1); k.box(7, 1.2, 2.4, k.m.sand, 0, 8.7); k.dome(0.9, k.m.sand, 0, 9.9, 0, 0.5, 0.6);
  }],
  stbasil: ["St Basil's Cathedral", 'Moscow', 55.7525, 37.6231, 'mid', (k) => {
    k.ground(12, 12, k.m.stone);
    k.box(8, 3, 8, k.m.redbrick, 0, 0.12);
    const onion = (x, z, y, r, mat) => k.lathe([[0, 0], [r * 0.8, 0], [r * 1.15, r * 0.6], [r, r * 1.2], [r * 0.4, r * 1.8], [0.05, r * 2.4], [0, r * 2.6]], mat, x, y, z, 16);
    const cols = [k.m.green, k.m.red, k.m.blue, k.m.gold, k.m.orange, k.m.copper, k.m.red, k.m.blue];
    k.cyl(1.1, 1.3, 9, k.m.redbrick, 0, 3.1, 0, 8); k.cone(1.2, 4, k.m.copper, 0, 12.1, 0, 8); onion(0, 0, 16, 0.5, k.m.gold);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, d = i % 2 ? 3.1 : 2.6, h = i % 2 ? 4 : 5.5;
      k.cyl(0.75, 0.85, h, k.m.white, Math.sin(a) * d, 3.1, Math.cos(a) * d, 12);
      onion(Math.sin(a) * d, Math.cos(a) * d, 3.1 + h, 0.85, cols[i]);
    }
  }],
  brandenburg: ['Brandenburg Gate', 'Berlin', 52.5163, 13.3777, 'low', (k) => {
    k.ground(14, 6, k.m.stone);
    k.box(13, 0.5, 4, k.m.sand, 0, 0.12);
    for (let i = 0; i < 6; i++) k.cyl(0.38, 0.42, 5.6, k.m.sand, -5.5 + i * 2.2, 0.62, 0.8, 16), k.cyl(0.38, 0.42, 5.6, k.m.sand, -5.5 + i * 2.2, 0.62, -0.8, 16);
    k.box(13, 1.4, 3.6, k.m.sand, 0, 6.2); k.box(5, 1, 2.4, k.m.sand, 0, 7.6);
    k.box(2, 1.4, 1, k.m.copper, 0, 8.6);
  }],
  fernsehturm: ['TV Tower (Fernsehturm)', 'Berlin', 52.5208, 13.4094, 'tall', (k) => {
    k.ground(8, 8);
    k.cyl(0.9, 1.6, 20, k.m.concrete, 0, 0, 0, 24);
    k.sphere(2.6, k.m.metal, 0, 22, 0, 48);
    k.cyl(2.65, 2.65, 0.5, k.m.darkglass, 0, 21.5, 0, 48);
    k.cyl(0.5, 0.7, 4, k.m.concrete, 0, 24, 0, 12); k.cyl(0.12, 0.4, 6, k.m.red, 0, 28, 0, 8);
  }],
  spaceneedle: ['Space Needle', 'Seattle', 47.6205, -122.3493, 'tall', (k) => {
    k.ground(10, 10);
    for (let i = 0; i < 3; i++) {
      const a = i * 2 * Math.PI / 3;
      k.tube([[Math.sin(a) * 3, 0, Math.cos(a) * 3], [Math.sin(a) * 0.9, 9, Math.cos(a) * 0.9], [Math.sin(a) * 1.6, 17.5, Math.cos(a) * 1.6]], 0.3, k.m.white);
    }
    k.cyl(0.5, 0.5, 18, k.m.concrete, 0, 0, 0, 12);
    k.cyl(4, 2.2, 1.4, k.m.white, 0, 17.6, 0, 48); k.cyl(3.4, 4, 0.6, k.m.darkglass, 0, 19, 0, 48);
    k.cone(3, 1.2, k.m.white, 0, 19.6, 0, 48); k.cyl(0.06, 0.2, 3, k.m.metal, 0, 20.8, 0, 8);
  }],
  goldengate: ['Golden Gate Bridge', 'San Francisco', 37.8199, -122.4783, 'mid', (k) => {
    const red = k.m.orange;
    k.box(26, 0.3, 6, k.m.water, 0, 0);
    k.box(26, 0.5, 1.6, red, 0, 2.6);
    for (const x of [-6.5, 6.5]) for (const z of [-0.7, 0.7]) { k.box(0.5, 10, 0.5, red, x, 0, z); }
    for (const x of [-6.5, 6.5]) for (const y of [4.5, 7, 9.5]) k.box(0.4, 0.5, 1.9, red, x, y, 0);
    for (const z of [-0.7, 0.7]) {
      k.tube([[-13, 3.5, z], [-6.5, 10, z], [0, 4.2, z], [6.5, 10, z], [13, 3.5, z]], 0.09, red);
    }
  }],
  christ: ['Christ the Redeemer', 'Rio de Janeiro', -22.9519, -43.2105, 'tall', (k) => {
    k.lathe([[7, 0], [5, 2], [3, 5], [1.6, 7.5], [1.2, 8]], k.m.green, 0, 0, 0, 24);
    k.box(1.6, 2, 1.6, k.m.stone, 0, 8);
    k.lathe([[0, 0], [0.8, 0], [0.75, 3], [0.6, 5.4], [0.45, 6], [0, 6.1]], k.m.white, 0, 10, 0, 16);
    k.box(7.2, 0.55, 0.5, k.m.white, 0, 15);
    k.sphere(0.42, k.m.white, 0, 16.6, 0, 16);
  }],
  sagrada: ['Sagrada Família', 'Barcelona', 41.4036, 2.1744, 'tall', (k) => {
    const st = k.m.sand;
    k.ground(12, 9, k.m.stone);
    k.box(10, 5, 6, k.win(12, 5, '#cdb891', '#5b5245', 0.05), 0, 0.12);
    const spire = (x, z, h, r) => { k.cyl(r * 0.5, r, h, k.arcade('#cdb891', 6, 10), x, 5, z, 12); k.cone(r * 0.5, h * 0.25, k.m.gold, x, 5 + h, z, 12); };
    for (const x of [-3.6, -1.2, 1.2, 3.6]) { spire(x, 2.4, x === -1.2 || x === 1.2 ? 12 : 10, 0.75); spire(x, -2.4, x === -1.2 || x === 1.2 ? 11 : 9, 0.7); }
    spire(0, 0, 18, 1.2);
  }],
  parthenon: ['Parthenon', 'Athens', 37.9715, 23.7267, 'low', (k) => {
    const m = k.m.stone;
    k.box(14, 0.4, 8, k.m.sand); k.box(13.4, 0.4, 7.4, m, 0, 0.4); k.box(12.8, 0.4, 6.8, m, 0, 0.8);
    for (let i = 0; i < 8; i++) for (const z of [-3, 3]) k.cyl(0.32, 0.38, 4, m, -5.6 + i * 1.6, 1.2, z, 16);
    for (let j = 1; j < 5; j++) for (const x of [-5.6, 5.6]) k.cyl(0.32, 0.38, 4, m, x, 1.2, -3 + j * 1.2, 16);
    k.box(12.6, 0.8, 6.8, m, 0, 5.2);
    k.extrude([[-6.4, 0], [6.4, 0], [0, 1.2]], 6.8, m, 0, 6, 0, Math.PI / 2).rotation.y = 0;
  }],
  pyramids: ['Pyramids of Giza', 'Cairo', 29.9792, 31.1342, 'mid', (k) => {
    k.ground(15, 10, k.m.sand);
    k.pyramid(9, 6.2, k.m.sand, -3, 0.12, -1); k.pyramid(8, 5.6, k.m.sand, 4.5, 0.12, 2); k.pyramid(4.4, 3, k.m.sand, 8.5, 0.12, -3.5);
  }],
  templeheaven: ['Temple of Heaven', 'Beijing', 39.8822, 116.4066, 'mid', (k) => {
    for (let i = 0; i < 3; i++) k.cyl(7 - i * 1.4, 7 - i * 1.4, 0.6, k.m.white, 0, i * 0.6, 0, 48);
    k.cyl(2.8, 2.8, 2.4, k.m.red, 0, 1.8, 0, 32); k.cone(4.2, 1.4, k.m.blue, 0, 4.2, 0, 32);
    k.cyl(2.2, 2.2, 1.4, k.m.red, 0, 5.6, 0, 32); k.cone(3.4, 1.3, k.m.blue, 0, 7, 0, 32);
    k.cyl(1.6, 1.6, 1.2, k.m.red, 0, 8.3, 0, 32); k.cone(2.6, 2, k.m.blue, 0, 9.5, 0, 32);
    k.sphere(0.4, k.m.gold, 0, 11.7, 0, 16);
  }],
  mbs: ['Marina Bay Sands', 'Singapore', 1.2834, 103.8607, 'mid', (k) => {
    k.ground(18, 8);
    for (const x of [-5, 0, 5]) { k.prism(1.4, 1.7, 13, k.win(4, 30, '#d8dde0', '#4b5a66', 0.1), x - 0.6, 0.12, 0); k.prism(1.2, 1.5, 13, k.win(4, 30, '#d8dde0', '#4b5a66', 0.1), x + 0.8, 0.12, 0, 0.2); }
    k.box(15, 0.7, 2.8, k.m.white, 1, 13.1); k.box(3, 0.6, 1.8, k.m.white, 9.4, 13.2);
    k.box(10, 0.1, 1.4, k.m.water, 0, 13.82);
  }],
  petronas: ['Petronas Towers', 'Kuala Lumpur', 3.1579, 101.7116, 'tall', (k) => {
    const g = k.m.metal;
    k.ground(14, 8);
    for (const x of [-3.2, 3.2]) {
      [[1.9, 14], [1.6, 4], [1.3, 3], [1.0, 2.5], [0.7, 2]].reduce((y, [r, h]) => { k.cyl(r, r, h, k.win(16, Math.round(h * 2), '#c9ccd0', '#4b5a66', 0.06), x, y, 0, 16); return y + h; }, 0.12);
      k.cyl(0.05, 0.3, 5, g, x, 25.6, 0, 8);
    }
    k.box(4.6, 0.5, 0.8, g, 0, 10.5); k.beam([-1.6, 8, 0], [0, 10.5, 0], 0.15, g); k.beam([1.6, 8, 0], [0, 10.5, 0], 0.15, g);
  }],
  pearl: ['Oriental Pearl Tower', 'Shanghai', 31.2397, 121.4998, 'tall', (k) => {
    k.ground(10, 10);
    for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; k.beam([Math.sin(a) * 4, 0, Math.cos(a) * 4], [Math.sin(a) * 1.2, 6, Math.cos(a) * 1.2], 0.6, k.m.concrete); k.cyl(0.55, 0.55, 22, k.m.concrete, Math.sin(a) * 1.1, 0, Math.cos(a) * 1.1, 12); }
    k.sphere(3, k.m.pink, 0, 7.5, 0, 48); k.sphere(1, k.m.pink, 0, 13, 0, 24);
    k.sphere(1.9, k.m.pink, 0, 19, 0, 32); k.cyl(0.6, 0.8, 5, k.m.concrete, 0, 21, 0, 12);
    k.sphere(0.6, k.m.pink, 0, 26.2, 0, 16); k.cyl(0.08, 0.3, 5, k.m.metal, 0, 26.6, 0, 8);
  }],
  angel: ['Angel of Independence', 'Mexico City', 19.4270, -99.1677, 'tall', (k) => {
    k.ground(9, 9, k.m.stone);
    k.box(6, 1.6, 6, k.m.stone, 0, 0.12); k.box(4, 2, 4, k.m.white, 0, 1.7);
    k.cyl(0.9, 1.1, 14, k.m.white, 0, 3.7, 0, 24); k.cyl(1.4, 1.2, 1, k.m.stone, 0, 17.7, 0, 24);
    k.cone(0.5, 2, k.m.gold, 0, 18.7, 0, 12); k.sphere(0.3, k.m.gold, 0, 21, 0, 12);
    for (const s of [-1, 1]) k.box(1.4, 0.9, 0.1, k.m.gold, s * 0.6, 20.1, -0.2).rotation.z = s * 0.4;
  }],
  willis: ['Willis Tower', 'Chicago', 41.8789, -87.6359, 'tall', (k) => {
    const g = k.win(6, 50, '#2a2d31', '#46525c', 0.04);
    k.ground(10, 10);
    const hs = [[24, 20, 16], [24, 26, 20], [14, 26, 18]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) k.box(2.4, hs[i][j], 2.4, g, -2.4 + i * 2.4, 0.12, -2.4 + j * 2.4);
    for (const x of [-0.6, 0.6]) k.cyl(0.07, 0.15, 6, k.m.metal, x, 26.1, -0.2, 6);
  }],
  griffith: ['Griffith Observatory', 'Los Angeles', 34.1184, -118.3004, 'low', (k) => {
    k.ground(16, 8, k.m.grass);
    k.box(12, 2.6, 3, k.m.white, 0, 0.12); k.box(4, 3.6, 4, k.m.white, 0, 0.12);
    k.cyl(1.8, 1.8, 1.2, k.m.white, 0, 3.7, 0, 32); k.dome(1.9, k.m.copper, 0, 4.9, 0);
    for (const x of [-5.4, 5.4]) { k.cyl(1, 1, 1, k.m.white, x, 2.7, 0, 24); k.dome(1.05, k.m.copper, x, 3.7, 0); }
  }],
  capitol: ['US Capitol', 'Washington DC', 38.8899, -77.0091, 'mid', (k) => {
    const m = k.m.white;
    k.ground(20, 8, k.m.grass);
    k.box(18, 3, 4, k.win(30, 3, '#f7f5f0', '#9aa4ab', 0), 0, 0.12); k.box(6, 3.6, 5, m, 0, 0.12);
    for (let i = 0; i < 8; i++) k.cyl(0.18, 0.2, 2.6, m, -2.45 + i * 0.7, 0.5, 2.7, 12);
    k.cyl(2.6, 2.6, 1.4, m, 0, 3.7, 0, 32); k.cyl(2.2, 2.2, 1.6, k.arcade('#f7f5f0', 16, 1), 0, 5.1, 0, 32);
    k.lathe([[2.2, 0], [2.1, 1], [1.6, 2.2], [0.8, 2.8], [0, 3]], m, 0, 6.7, 0, 32);
    k.cyl(0.35, 0.4, 0.9, m, 0, 9.6, 0, 12); k.sphere(0.2, k.m.copper, 0, 10.7, 0, 12);
  }],
  canalhouses: ['Canal houses', 'Amsterdam', 52.3676, 4.9041, 'mid', (k) => {
    k.box(12, 0.12, 5, k.m.water, 0, 0, 2.6);
    k.ground(12, 3, k.m.plinth);
    const cols = ['#5a3a2e', '#2f3e4a', '#7a3b2e', '#3b4a3a', '#8a6a4a'];
    for (let i = 0; i < 5; i++) {
      const x = -4.6 + i * 2.3, h = k.range(5, 7), col = cols[i];
      k.box(2.1, h, 2.6, k.win(3, 5, col, '#e9e4da', 0.1), x, 0.12);
      k.extrude([[-1.05, 0], [1.05, 0], [1.05, 0.5], [0.6, 0.5], [0.6, 1.1], [0.25, 1.1], [0, 1.6], [-0.25, 1.1], [-0.6, 1.1], [-0.6, 0.5], [-1.05, 0.5]], 2.6, k.win(1, 2, col, '#e9e4da', 0.1), x, h + 0.12, 0);
    }
  }],
  campanile: ['Campanile di San Marco', 'Venice', 45.4339, 12.3389, 'tall', (k) => {
    k.ground(6, 6, k.m.stone);
    k.box(3.4, 15, 3.4, k.m.redbrick, 0, 0.12);
    k.box(3.6, 2.4, 3.6, k.arcade('#efe9de', 4, 1), 0, 15.1); k.box(3.8, 0.4, 3.8, k.m.stone, 0, 17.5);
    k.box(3, 2, 3, k.m.stone, 0, 17.9); k.pyramid(3, 4.5, k.m.copper, 0, 19.9); k.cone(0.3, 1.2, k.m.gold, 0, 24.4, 0, 8);
  }],
  hagia: ['Hagia Sophia', 'Istanbul', 41.0086, 28.9802, 'mid', (k) => {
    k.ground(16, 14, k.m.stone);
    k.box(10, 4.2, 9, k.m.tile, 0, 0.12);
    k.cyl(3.2, 3.4, 1.4, k.m.tile, 0, 4.3, 0, 32); k.dome(3.3, k.m.roof, 0, 5.6, 0, 0.5, 0.7);
    for (const z of [-3.6, 3.6]) { const d = k.dome(2.6, k.m.roof, 0, 4.2, z, 0.5, 0.6); d.scale.x = 1; }
    for (const [x, z] of [[-6.5, -5.5], [6.5, -5.5], [-6.5, 5.5], [6.5, 5.5]]) { k.cyl(0.35, 0.4, 10, k.m.stone, x, 0.12, z, 12); k.cone(0.4, 2, k.m.roof, x, 10.1, z, 12); }
  }],
  belem: ['Belém Tower', 'Lisbon', 38.6916, -9.2160, 'mid', (k) => {
    k.box(12, 0.12, 10, k.m.water, 0, 0);
    k.box(7, 3, 7, k.m.stone, 0, 0.12);
    k.box(4, 8, 4, k.win(2, 6, '#efe9de', '#5b5245', 0), 0, 3.1);
    for (const [x, z] of [[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.3], [3.3, 3.3]]) { k.cyl(0.45, 0.45, 1.2, k.m.stone, x, 3.1, z, 12); k.dome(0.5, k.m.stone, x, 4.3, z); }
    for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) { k.cyl(0.35, 0.35, 1, k.m.stone, x, 11.1, z, 12); k.dome(0.38, k.m.stone, x, 12.1, z); }
  }],
  boc: ['Bank of China Tower', 'Hong Kong', 22.2793, 114.1615, 'tall', (k) => {
    const g = k.win(8, 50, '#9aa7b0', '#2f3e48', 0.04);
    k.ground(10, 10);
    k.box(6, 18, 6, g, 0, 0.12);
    k.extrude([[-3, 0], [3, 0], [-3, 6]], 6, g, 0, 18.1, 0, 0).rotation.set(Math.PI / 2, 0, 0);
    k.box(3, 6, 3, g, -1.5, 18.1, -1.5);
    k.extrude([[0, 0], [3, 0], [0, 3]], 3, g, -3, 24.1, 0).rotation.set(Math.PI / 2, 0, 0);
    for (const x of [-2.7, -0.3]) k.cyl(0.06, 0.12, 5, k.m.metal, x, 27, -2.7, 6);
  }],
  taipei101: ['Taipei 101', 'Taipei', 25.0340, 121.5645, 'tall', (k) => {
    const g = k.win(6, 6, '#4f7a6e', '#2c4a44', 0.05);
    k.ground(10, 10);
    k.prism(3, 3.6, 6, g, 0, 0.12);
    for (let i = 0; i < 8; i++) k.prism(2.6, 2.1, 2.4, g, 0, 6.1 + i * 2.4);
    k.prism(1.4, 1.8, 2, g, 0, 25.3); k.prism(0.8, 1, 1.6, g, 0, 27.3);
    k.cyl(0.08, 0.3, 5, k.m.metal, 0, 28.9, 0, 8);
  }],
  pagoda: ['Five-storey pagoda (Tō-ji)', 'Kyoto', 34.9806, 135.7477, 'tall', (k) => {
    k.ground(9, 9, k.m.stone);
    for (let i = 0; i < 5; i++) {
      const w = 4 - i * 0.45, y = 0.12 + i * 3.1;
      k.box(w, 2.2, w, k.m.wood, 0, y);
      k.cone(w * 1.05, 0.9, k.m.roof, 0, y + 2.2, 0, 4, Math.PI / 4);
    }
    k.cyl(0.08, 0.14, 4, k.m.gold, 0, 15.6, 0, 8);
    for (let i = 0; i < 6; i++) k.torus(0.35, 0.05, k.m.gold, 0, 16 + i * 0.5, 0);
  }],
  watarun: ['Wat Arun', 'Bangkok', 13.7437, 100.4889, 'tall', (k) => {
    k.ground(12, 12, k.m.stone);
    const prang = (x, z, s) => { k.box(3 * s, 2 * s, 3 * s, k.m.white, x, 0.12, z); k.lathe([[1.6 * s, 0], [1.4 * s, 2 * s], [1.2 * s, 4 * s], [1.15 * s, 5.5 * s], [0.8 * s, 7.5 * s], [0.3 * s, 9 * s], [0.05 * s, 10 * s], [0, 10.4 * s]], k.m.stone, x, 2 * s + 0.12, z, 16); };
    prang(0, 0, 1.2);
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) prang(x, z, 0.45);
  }],
  obelisco: ['Obelisco', 'Buenos Aires', -34.6037, -58.3816, 'tall', (k) => {
    k.ground(8, 8, k.m.grass);
    k.prism(0.9, 1.5, 20, k.m.white, 0, 0.12); k.pyramid(1.8, 1.8, k.m.white, 0, 20.1);
  }],
  hallgrim: ['Hallgrímskirkja', 'Reykjavík', 64.1417, -21.9266, 'tall', (k) => {
    const c = k.m.concrete;
    k.ground(14, 9, k.m.stone);
    for (let i = 0; i < 6; i++) { const w = 1.1; for (const s of [-1, 1]) k.box(w, 3 + i * 2.2, 3, c, s * (6.2 - i * w), 0.12); }
    k.box(2.6, 16, 3, c, 0, 0.12); k.pyramid(2.6, 5, c, 0, 16.1); k.cyl(0.06, 0.1, 1.5, k.m.gold, 0, 21, 0, 6);
    k.box(4, 6, 6, c, 0, 0.12, -4);
  }],
  olympicmtl: ['Olympic Stadium', 'Montréal', 45.5580, -73.5519, 'mid', (k) => {
    k.ground(16, 14);
    const bowl = k.lathe([[6.5, 0], [6.4, 1.6], [5.6, 2.8], [4.4, 3.2]], k.m.concrete, -1, 0.12, 0, 48); bowl.scale.z = 0.85;
    const roof = k.dome(4.6, k.m.white, -1, 3, 0, 0.5, 0.18); roof.scale.z = 0.85;
    k.tube([[5.5, 0, 0], [6.4, 6, 0], [5.6, 12, 0], [3.4, 15, 0]], 0.9, k.m.concrete);
  }],
  lotte: ['Lotte World Tower', 'Seoul', 37.5126, 127.1025, 'tall', (k) => {
    k.ground(10, 10);
    k.cyl(0.6, 2.8, 30, k.win(12, 60, '#c9d2d8', '#5a6a76', 0.03), 0, 0.12, 0, 4).rotation.y = Math.PI / 4;
    k.cyl(0.02, 0.6, 3, k.m.metal, 0, 30.1, 0, 4);
  }],
};

// City name (as in the search list) → landmark keys, best first.
export const CITY_LANDMARKS = {
  Paris: ['eiffel'], London: ['bigben', 'royalalbert'], 'New York': ['empire', 'liberty', 'radiocity'], Toronto: ['cntower'],
  Sydney: ['opera'], Tokyo: ['tokyotower', 'budokan'], Rome: ['colosseum'], Dubai: ['burj'], Delhi: ['indiagate'], Moscow: ['stbasil'],
  Berlin: ['brandenburg', 'fernsehturm'], Seattle: ['spaceneedle'], 'San Francisco': ['goldengate'], 'Rio de Janeiro': ['christ'],
  Barcelona: ['sagrada'], Athens: ['parthenon'], Cairo: ['pyramids'], Beijing: ['templeheaven'], Singapore: ['mbs'],
  'Kuala Lumpur': ['petronas'], Shanghai: ['pearl'], 'Mexico City': ['angel'], Chicago: ['willis'], 'Los Angeles': ['griffith'],
  'Washington DC': ['capitol'], Amsterdam: ['canalhouses'], Venice: ['campanile'], Istanbul: ['hagia'], Lisbon: ['belem'],
  'Hong Kong': ['boc'], Taipei: ['taipei101'], Kyoto: ['pagoda'], Bangkok: ['watarun'], 'Buenos Aires': ['obelisco'],
  Reykjavík: ['hallgrim'], Montréal: ['olympicmtl'], Seoul: ['lotte'],
};
