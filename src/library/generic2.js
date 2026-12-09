// More generic building archetypes (second set): stores, hotels and everyday buildings.
// Parametric like generic.js: the variant seed changes proportions and details, the chosen
// colour (k.accent) drives facades, awnings and trims. [name, category, size class, builder(k)]

const PI = Math.PI;
const awning = (k, w, x, y, z, mat = k.accent) => { k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, 0.5], [-w / 2, 0.5]], 0.9, mat, x, y, z + 0.45).rotation.x = 0.35; };
const sign = (k, w, x, y, z, mat = k.accent) => k.box(w, 0.6, 0.12, mat, x, y, z);
const gable = (k, w, d, h, mat, x, y, z, ry = 0) => k.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], d, mat, x, y, z, ry);
const hip = (k, w, d, h, mat, x, y, z) => k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2 - h, h], [-w / 2 + h, h]], d, mat, x, y, z);

export const CATEGORIES2 = ['Retail & food', 'Hotels', 'Offices & services', 'Homes', 'Civic & transport'];

export const GENERIC2 = {
  // ---------- Stores ----------
  supermarket: ['Supermarket', 'Retail & food', 'low', (k) => {
    const w = k.range(10, 12);
    k.ground(w + 3, 10, k.m.concrete);
    k.box(w, 3, 6, k.m.white, 0, 0.12, -1.5); k.box(w * 0.6, 2.4, 0.1, k.m.clear, -w * 0.15, 0.12, 1.55);
    k.box(w + 0.4, 0.8, 6.4, k.accent, 0, 3.12, -1.5); sign(k, 4, w * 0.2, 3.3, 1.75, k.m.white);
    for (let i = 0; i < 4; i++) k.box(1.6, 0.02, 0.1, k.m.white, -4 + i * 2.2, 0.12, 3.6);
    for (let i = 0; i < 3; i++) k.box(0.9, 0.9, 1.4, k.m.metal, -3 + i * 3, 0.12, 4.2);
  }],
  pharmacy: ['Pharmacy', 'Retail & food', 'low', (k) => {
    k.ground(8, 7);
    k.box(6.4, 3.2, 4.6, k.m.white, 0, 0.12); k.box(4, 2.2, 0.08, k.m.clear, 0, 0.12, 2.33);
    k.box(6.6, 0.5, 4.8, k.accent, 0, 3.32);
    k.box(1.4, 0.45, 0.2, k.m.green, 2.4, 3.4, 2.5); k.box(0.45, 1.4, 0.2, k.m.green, 2.4, 2.92, 2.5);
  }],
  boutique: ['Fashion boutique', 'Retail & food', 'low', (k) => {
    k.ground(7, 6);
    k.box(5, 4.4, 4, k.accent, 0, 0.12); k.box(4, 2.6, 0.08, k.m.clear, 0, 0.12, 2.03);
    k.box(4.4, 0.06, 0.6, k.m.gold, 0, 2.9, 2.3); sign(k, 3, 0, 3.4, 2.05, k.m.dark);
    for (const x of [-1, 1]) { k.cyl(0.18, 0.18, 1.6, k.m.white, x, 0.12, 1.4, 12); k.sphere(0.18, k.m.white, x, 1.9, 1.4, 12); }
    k.box(5.2, 0.3, 4.2, k.m.white, 0, 4.52);
  }],
  bookstore: ['Bookshop', 'Retail & food', 'low', (k) => {
    k.ground(7, 6);
    k.box(5, 5.4, 4, k.win(4, 3, '#efe6d6', '#33414c', 0.4), 0, 0.12); k.box(5.1, 2.4, 4.1, k.accent, 0, 0.12);
    k.box(3.6, 1.7, 0.08, k.m.warm, 0, 0.4, 2.06); awning(k, 4.4, 0, 2.3, 2.05);
    for (let i = 0; i < 8; i++) k.box(0.3, 0.9 + (i % 3) * 0.15, 0.4, [k.m.red, k.m.blue, k.m.gold, k.m.green][i % 4], -1.2 + i * 0.32, 0.5, 1.8);
  }],
  florist: ['Florist', 'Retail & food', 'low', (k) => {
    k.ground(7, 6);
    k.box(5, 3.6, 3.6, k.m.white, 0, 0.12); k.box(3.4, 2.2, 0.08, k.m.clear, 0, 0.12, 1.83); awning(k, 5, 0, 2.6, 1.85);
    for (let i = 0; i < 7; i++) { const x = -2.1 + i * 0.7; k.cyl(0.22, 0.18, 0.4, k.m.tile, x, 0.12, 2.6, 10); k.sphere(0.32, [k.m.pink, k.m.red, k.m.gold, k.m.orange][i % 4], x, 0.75, 2.6, 12); }
  }],
  convenience: ['Corner shop', 'Retail & food', 'low', (k) => {
    k.ground(7, 7);
    k.box(5.4, 3, 5.4, k.m.redbrick, 0, 0.12); k.box(5.5, 0.7, 5.5, k.accent, 0, 2.2);
    k.box(3.8, 1.8, 0.08, k.m.warm, 0, 0.3, 2.73); k.box(0.08, 1.8, 3.8, k.m.warm, 2.73, 0.3, 0);
    k.box(0.9, 1.1, 0.6, k.m.blue, -1.8, 0.12, 3.1);
  }],
  department: ['Department store', 'Retail & food', 'mid', (k) => {
    const h = k.range(7, 9);
    k.ground(12, 9);
    k.box(10, h, 6.4, k.win(12, 5, '#e8e0cf', '#33414c', 0.25), 0, 0.12);
    k.box(10.4, 0.5, 6.8, k.m.white, 0, h + 0.12); k.box(10.2, 1.8, 6.6, k.accent, 0, 0.12);
    for (let i = 0; i < 4; i++) k.box(1.8, 1.3, 0.08, k.m.warm, -3.6 + i * 2.4, 0.3, 3.32);
    k.cyl(0.9, 0.9, 1.4, k.m.white, 4.2, h + 0.62, 2.2, 16); k.dome(0.95, k.accent, 4.2, h + 2.02, 2.2);
  }],
  mall: ['Shopping mall with atrium', 'Retail & food', 'mid', (k) => {
    k.ground(14, 11, k.m.concrete);
    k.box(12, 4.6, 8, k.m.white, 0, 0.12); k.box(12.2, 0.6, 8.2, k.accent, 0, 4.72);
    k.dome(2.6, k.m.clear, 0, 5.3, 0, 0.5, 0.6); k.box(4, 3.6, 0.08, k.m.clear, 0, 0.12, 4.03);
    for (const x of [-4.5, 4.5]) sign(k, 2.4, x, 3.4, 4.05, k.m.dark);
  }],
  stripmall: ['Strip mall', 'Retail & food', 'low', (k) => {
    k.ground(16, 9, k.m.concrete);
    k.box(14, 3, 4.4, k.m.sand, 0, 0.12, -2);
    const cols = [k.accent, k.m.red, k.m.blue, k.m.green, k.m.gold];
    for (let i = 0; i < 5; i++) { const x = -5.6 + i * 2.8; k.box(2.2, 1.9, 0.08, k.m.clear, x, 0.12, 0.23); sign(k, 2.2, x, 2.3, 0.25, cols[i]); }
    k.box(14.4, 0.25, 1.6, k.m.white, 0, 2.2, 0.8);
    for (let i = 0; i < 6; i++) k.box(0.1, 0.02, 2.2, k.m.white, -6 + i * 2.4, 0.12, 3.4);
  }],
  gasstation: ['Petrol station', 'Retail & food', 'low', (k) => {
    k.ground(12, 9, k.m.concrete);
    k.box(9, 0.6, 5, k.accent, 0, 3.4, 1); for (const [x, z] of [[-3, 1], [3, 1]]) k.box(0.4, 3.3, 0.4, k.m.white, x, 0.12, z);
    for (const x of [-1.5, 1.5]) { k.box(0.6, 1.3, 0.4, k.m.white, x, 0.12, 1); k.box(0.62, 0.4, 0.42, k.accent, x, 1.1, 1); }
    k.box(5, 2.6, 2.6, k.m.white, 2.4, 0.12, -2.8); k.box(3, 1.6, 0.06, k.m.clear, 2.4, 0.12, -1.48);
    k.box(0.3, 4.4, 0.3, k.m.metal, -5, 0.12, 3.5); k.box(1.6, 2.2, 0.3, k.accent, -5, 4.5, 3.5);
  }],
  pizzeria: ['Pizzeria', 'Retail & food', 'low', (k) => {
    k.ground(7, 7);
    k.box(5, 3.4, 4, k.m.white, 0, 0.12); k.box(5.1, 1.6, 4.1, k.m.redbrick, 0, 0.12);
    awning(k, 5, 0, 2.2, 2.05, k.m.green); k.box(3, 1.2, 0.08, k.m.warm, 0, 0.5, 2.05);
    k.cyl(0.35, 0.4, 2.4, k.m.redbrick, 1.8, 3.52, -1, 10); sign(k, 2.6, 0, 3.3, 2.06, k.m.red);
    for (const x of [-1.4, 1.4]) { k.cyl(0.4, 0.4, 0.05, k.m.white, x, 0.75, 3, 16); k.cyl(0.04, 0.04, 2, k.m.metal, x, 0.12, 3, 6); k.cone(0.9, 0.6, k.m.green, x, 2.1, 3, 8); }
  }],
  icecream: ['Ice cream parlour', 'Retail & food', 'low', (k) => {
    k.ground(7, 7);
    k.box(4.6, 3.2, 3.6, k.m.pink, 0, 0.12); awning(k, 4.6, 0, 2.3, 1.85, k.m.white);
    k.box(3, 1.4, 0.08, k.m.warm, 0, 0.6, 1.85);
    k.cone(0.5, 1.4, k.m.sand, 0, 3.32, 0, 12).rotation.x = PI; k.sphere(0.55, k.accent, 0, 4.9, 0, 16); k.sphere(0.45, k.m.white, 0, 5.5, 0, 16);
  }],
  fastfood: ['Drive-thru restaurant', 'Retail & food', 'low', (k) => {
    k.ground(12, 9, k.m.concrete);
    k.box(7, 3, 5, k.accent, 0, 0.12); k.box(7.2, 0.5, 5.2, k.m.dark, 0, 3.12);
    k.box(5, 1.7, 0.06, k.m.clear, 0, 0.6, 2.53); k.box(1, 1, 0.06, k.m.warm, 3.53, 1, 0).rotation.y = PI / 2;
    k.tube([[4.5, 0.15, 3.5], [5.2, 0.15, 0], [4.5, 0.15, -3.5]], 0.6, k.m.dark);
    k.box(0.3, 5, 0.3, k.m.metal, -5, 0.12, 3); k.cyl(1.1, 1.1, 0.4, k.accent, -5, 5.1, 3, 24).rotation.x = PI / 2;
  }],
  pub: ['Pub', 'Retail & food', 'low', (k) => {
    k.ground(7, 7);
    k.box(5.4, 5.6, 4.4, k.win(4, 3, '#efe6d6', '#33414c', 0.4), 0, 0.12); k.box(5.5, 2.4, 4.5, k.accent, 0, 0.12);
    k.box(4, 1.6, 0.08, k.m.warm, 0, 0.5, 2.27); k.box(5.6, 0.3, 4.6, k.m.gold, 0, 2.5);
    gable(k, 5.6, 4.6, 1.8, k.m.roof, 0, 5.72, 0); k.box(0.1, 0.9, 0.7, k.m.gold, 2.9, 3.4, 1.6);
    for (const x of [-1.6, 1.6]) { k.cyl(0.35, 0.35, 0.3, k.m.green, x, 2.75, 2.4, 12); k.sphere(0.3, k.m.red, x, 3.15, 2.4, 10); }
  }],
  winebar: ['Wine bar', 'Retail & food', 'low', (k) => {
    k.ground(7, 7);
    k.box(5, 3.6, 4, k.m.dark, 0, 0.12); k.box(4, 2.4, 0.08, k.m.warm, 0, 0.12, 2.03);
    k.box(5.4, 0.15, 1.4, k.accent, 0, 2.8, 2.5);
    for (let i = 0; i < 6; i++) k.sphere(0.07, k.m.warm, -2 + i * 0.8, 2.6, 3.1, 8);
    for (const x of [-1.6, 0, 1.6]) { k.cyl(0.35, 0.35, 0.05, k.m.metal, x, 0.9, 3.4, 12); k.cyl(0.04, 0.04, 0.8, k.m.metal, x, 0.12, 3.4, 6); }
  }],
  salon: ['Salon and spa', 'Retail & food', 'low', (k) => {
    k.ground(7, 6);
    k.box(5, 3.4, 3.8, k.m.white, 0, 0.12); k.box(4.2, 2.2, 0.08, k.m.clear, 0, 0.12, 1.93);
    k.box(5.2, 0.4, 4, k.accent, 0, 3.52); sign(k, 2.6, 0, 2.6, 1.95, k.accent);
    k.cyl(0.18, 0.18, 1.8, k.m.white, 2.2, 0.8, 2.1, 12); for (let i = 0; i < 3; i++) k.torus(0.19, 0.04, k.m.red, 2.2, 1.1 + i * 0.5, 2.1, PI / 2.6);
  }],
  gym: ['Gym and fitness club', 'Retail & food', 'mid', (k) => {
    k.ground(11, 8);
    k.box(9, 4.6, 6, k.m.dark, 0, 0.12); k.box(8.6, 3.6, 0.08, k.m.clear, 0, 0.6, 3.03);
    k.box(9.2, 0.6, 6.2, k.accent, 0, 4.72);
    for (const x of [-2.4, 0, 2.4]) { k.box(1.2, 0.6, 1.6, k.m.metal, x, 0.12, 2); k.box(0.3, 1.2, 0.3, k.m.metal, x, 0.72, 1.4); }
  }],
  carshowroom: ['Car showroom', 'Retail & food', 'low', (k) => {
    k.ground(13, 9, k.m.concrete);
    k.box(10, 4, 6, k.m.clear, 0, 0.12); k.box(10.4, 0.6, 6.4, k.m.white, 0, 4.12); sign(k, 5, 0, 3.3, 3.05, k.accent);
    for (const [x, c] of [[-2.5, k.accent], [2.5, k.m.dark]]) { k.box(2.6, 0.6, 1.3, c, x, 0.4, 0); k.box(1.4, 0.45, 1.2, c, x - 0.2, 1, 0); for (const dx of [-0.8, 0.8]) for (const dz of [-0.62, 0.62]) k.cyl(0.25, 0.25, 0.2, k.m.dark, x + dx, 0.4, dz, 12).rotation.x = PI / 2; }
  }],
  coffeedrive: ['Coffee kiosk', 'Retail & food', 'low', (k) => {
    k.ground(7, 7, k.m.concrete);
    k.box(3.6, 2.8, 3, k.m.wood, 0, 0.12); k.box(3.8, 0.3, 3.2, k.accent, 0, 2.92);
    k.box(2.4, 1, 0.08, k.m.warm, 0, 1.1, 1.53); k.box(2.8, 0.12, 0.6, k.m.white, 0, 1, 1.8);
    k.cyl(0.4, 0.3, 0.8, k.m.white, 0, 3.22, 0, 16); k.cyl(0.42, 0.42, 0.12, k.accent, 0, 4.02, 0, 16);
  }],
  popup: ['Pop-up container shop', 'Retail & food', 'low', (k) => {
    k.ground(9, 6);
    k.box(6, 2.6, 2.4, k.accent, 0, 0.12); for (let i = 0; i < 12; i++) k.box(0.06, 2.4, 0.06, k.m.dark, -2.8 + i * 0.5, 0.22, 1.24);
    k.box(3, 1.6, 0.06, k.m.warm, 0.8, 0.6, 1.25); k.box(3, 0.1, 1.2, k.accent, 0.8, 2.2, 1.8).rotation.x = -0.3;
    k.box(4, 2.2, 2.2, k.m.white, -1, 2.72, 0, 0.2);
  }],
  marketstall: ['Market stalls', 'Retail & food', 'low', (k) => {
    k.ground(10, 7);
    for (let i = 0; i < 3; i++) { const x = -3.2 + i * 3.2, c = [k.accent, k.m.white, k.m.red][i]; k.box(2.6, 0.9, 1.4, k.m.wood, x, 0.12); for (const dx of [-1.2, 1.2]) k.cyl(0.05, 0.05, 2.2, k.m.wood, x + dx, 0.12, -0.6, 6); gable(k, 2.8, 2, 0.7, c, x, 2.3, 0); for (let j = 0; j < 4; j++) k.sphere(0.18, [k.m.orange, k.m.green, k.m.red, k.m.gold][j], x - 0.9 + j * 0.6, 1.2, 0.2, 10); }
  }],
  // ---------- Hotels ----------
  motel: ['Roadside motel', 'Hotels', 'low', (k) => {
    k.ground(14, 9, k.m.concrete);
    k.box(12, 2.2, 3, k.m.white, 0, 0.12, -2); k.box(12, 2.2, 3, k.m.white, 0, 2.32, -2);
    k.box(12.4, 0.15, 1.4, k.m.concrete, 0, 2.32, -0.2); k.box(12.4, 0.4, 3.4, k.accent, 0, 4.52, -2);
    for (let i = 0; i < 8; i++) for (const y of [0.12, 2.47]) k.box(0.7, 1.4, 0.06, i % 2 ? k.accent : k.m.blue, -5.2 + i * 1.5, y, -0.47);
    k.box(0.3, 5, 0.3, k.m.metal, 6.8, 0.12, 3); k.box(2.4, 1.6, 0.3, k.m.red, 6.8, 5, 3); k.box(1.4, 0.5, 0.32, k.m.warm, 6.8, 4.2, 3);
    k.box(4, 0.06, 2, k.m.water, -3, 0.12, 2.8);
  }],
  beachresort: ['Beach resort tower', 'Hotels', 'tall', (k) => {
    const h = k.range(13, 17);
    k.ground(13, 10, k.m.sand);
    k.box(11, h, 3, k.win(12, Math.round(h * 1.4), '#f4f1ea', '#7aa4b4', 0.1), 0, 0.12, -2);
    for (let y = 1.2; y < h; y += 1.2) k.box(11.4, 0.1, 0.8, k.m.white, 0, y, -0.2);
    k.box(6, 0.08, 3, k.m.water, -1, 0.12, 3); for (const x of [3.5, 5]) { k.cyl(0.08, 0.12, 3.2, k.m.wood, x, 0.12, 3, 6); k.cone(1, 0.5, k.m.green, x, 3.3, 3, 8); }
    for (const x of [-3, -1.5, 0.5]) { k.cyl(0.03, 0.03, 1.4, k.m.white, x, 0.12, 4.5, 6); k.cone(0.7, 0.3, k.accent, x, 1.5, 4.5, 12); }
  }],
  capsule: ['Capsule hotel', 'Hotels', 'mid', (k) => {
    k.ground(8, 7);
    k.box(6, 9, 4, k.m.white, 0, 0.12);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) k.cyl(0.42, 0.42, 0.1, (r + c) % 3 ? k.m.warm : k.accent, -2.1 + c * 1.4, 1 + r * 1.2, 2.05, 16).rotation.x = PI / 2;
    sign(k, 4, 0, 0.3, 2.1, k.accent);
  }],
  ryokan: ['Ryokan inn', 'Hotels', 'low', (k) => {
    k.ground(12, 9, k.m.grass);
    k.box(9, 2.2, 5, k.m.wood, 0, 0.12); k.box(8.4, 1.6, 0.08, k.m.white, 0, 0.3, 2.53);
    hip(k, 10.6, 6.6, 1.4, k.m.roof, 0, 2.32, 0); k.box(6, 1.4, 3.4, k.m.wood, 0, 3.72); hip(k, 7.4, 4.8, 1.2, k.m.roof, 0, 5.12, 0);
    k.box(3, 0.06, 2, k.m.water, -3.5, 0.12, 3.6); for (const x of [-1, 3]) k.tree(x, 3.8, 1.4);
  }],
  chalet: ['Alpine chalet lodge', 'Hotels', 'mid', (k) => {
    k.ground(11, 9);
    k.box(8, 2.8, 6, k.m.stone, 0, 0.12); k.box(8, 3.4, 6, k.win(8, 3, '#6a4a35', '#2f3a40', 0.4), 0, 2.92);
    for (const y of [3, 4.6]) k.box(8.6, 0.12, 1, k.m.wood, 0, y, 3.3);
    gable(k, 9.4, 7.4, 3.4, k.m.wood, 0, 6.32, 0); k.box(9.4, 0.2, 7.4, k.m.white, 0, 6.32).visible = false;
    for (const x of [-3.6, 3.6]) for (const z of [-2.6, 2.6]) k.cone(0.7, 2.2, k.m.green, x * 1.4, 0.12, z * 1.5, 8);
  }],
  hostel: ['Hostel', 'Hotels', 'mid', (k) => {
    k.ground(8, 7);
    k.box(6, 8, 4.6, k.win(6, 8, '#efe9de', '#33414c', 0.35), 0, 0.12);
    for (let i = 0; i < 5; i++) k.box(1.2, 1.4, 0.1, [k.accent, k.m.gold, k.m.blue, k.m.green, k.m.red][i], -2.4 + i * 1.2, 1.6 + i * 1.2, 2.36);
    sign(k, 3, 0, 0.6, 2.36, k.accent); gable(k, 6.4, 5, 1.6, k.m.tile, 0, 8.12, 0);
  }],
  casino: ['Casino resort', 'Hotels', 'tall', (k) => {
    k.ground(14, 12);
    k.box(12, 3.4, 8, k.m.dark, 0, 0.12); k.box(12.2, 0.4, 8.2, k.m.gold, 0, 3.52);
    const g = k.win(8, 36, '#e7d9b5', '#6a5a3a', 0.08);
    for (const r of [0, 2 * PI / 3, 4 * PI / 3]) k.box(2.4, k.range(16, 20), 6, g, Math.sin(r) * 2.2, 3.9, Math.cos(r) * 2.2 - 1, r);
    k.box(6, 1.6, 0.2, k.accent, 0, 1.6, 4.12);
  }],
  curvedhotel: ['Curved glass hotel', 'Hotels', 'tall', (k) => {
    const h = k.range(14, 18);
    k.ground(12, 10);
    const arc = []; for (let i = 0; i <= 14; i++) { const a = PI * 0.15 + (i / 14) * PI * 0.7; arc.push([Math.cos(a) * 6, Math.sin(a) * 4 - 2]); }
    for (let i = 13; i >= 0; i -= 1) { const a = PI * 0.15 + (i / 14) * PI * 0.7; arc.push([Math.cos(a) * 4, Math.sin(a) * 2.4 - 2]); }
    k.extrude(arc, h, k.win(20, 40, '#cfe0e8', '#5f8191', 0.06), 0, h / 2 + 0.12, 0).rotation.x = PI / 2;
    k.box(9, 1.4, 4, k.accent, 0, 0.12, 2);
  }],
  palacehotel: ['Palace hotel', 'Hotels', 'mid', (k) => {
    k.ground(14, 9);
    k.box(12, 6, 4.6, k.arcade('#efe6d4', 14, 4), 0, 0.12); k.box(4, 7.4, 5.4, k.m.stone, 0, 0.12, 0.4);
    hip(k, 12.4, 5, 1.2, k.m.roof, 0, 6.12, 0); k.cyl(1.2, 1.2, 1, k.m.white, 0, 7.52, 0.4, 24); k.dome(1.3, k.accent === k.m.stone ? k.m.copper : k.accent, 0, 8.5, 0.4, 0.5, 1.3);
    k.box(3.4, 0.2, 1.6, k.accent, 0, 2.4, 3.3); for (const x of [-1.4, 1.4]) k.cyl(0.06, 0.06, 2.3, k.m.gold, x, 0.12, 3.9, 6);
  }],
  ecolodge: ['Eco lodge', 'Hotels', 'low', (k) => {
    k.ground(12, 9, k.m.grass);
    for (const [x, z, r] of [[-3, -1, 0.2], [0.5, 1, -0.1], [3.8, -1.2, 0.3]]) { k.box(2.6, 0.4, 2.6, k.m.wood, x, 0.6, z, r); for (const dx of [-1, 1]) for (const dz of [-1, 1]) k.cyl(0.06, 0.06, 0.6, k.m.wood, x + dx, 0.12, z + dz, 6); k.box(2.2, 1.8, 2.2, k.m.wood, x, 1, z, r); gable(k, 2.8, 2.6, 1.3, k.m.green, x, 2.8, z, r); }
    for (const [x, z] of [[-5, 3], [5, 3], [-1, -3.5]]) k.tree(x, z, 1.8);
  }],
  boutiquehotel2: ['Townhouse hotel', 'Hotels', 'mid', (k) => {
    k.ground(9, 7);
    k.box(7, 7, 4.4, k.win(6, 6, '#e8e0cf', '#33414c', 0.4), 0, 0.12); k.box(7.1, 1.6, 4.5, k.accent, 0, 0.12);
    for (let y = 2.6; y < 7; y += 1.6) for (let i = 0; i < 3; i++) k.box(1.4, 0.08, 0.5, k.m.dark, -2.2 + i * 2.2, y, 2.45);
    k.box(2.4, 0.15, 1.4, k.m.dark, 0, 1.9, 2.9); hip(k, 7.4, 4.8, 0.9, k.m.roof, 0, 7.12, 0);
  }],
  skyhotel: ['Skyline hotel with rooftop bar', 'Hotels', 'tall', (k) => {
    const h = k.range(18, 24);
    k.ground(10, 10);
    k.box(6, h, 6, k.win(8, Math.round(h * 1.2), '#c7cfd4', '#3f5563', 0.1), 0, 0.12);
    k.box(6.6, 0.3, 6.6, k.m.white, 0, h + 0.12); k.box(4, 1.2, 4, k.m.clear, 0, h + 0.42); k.box(2, 0.05, 3, k.m.water, 2, h + 0.43, 0);
    k.box(6.2, 2.4, 6.2, k.accent, 0, 0.12);
  }],
  // ---------- Offices & services ----------
  lowoffice: ['Low-rise office', 'Offices & services', 'mid', (k) => {
    const h = k.range(5, 7);
    k.ground(12, 9);
    k.box(10, h, 6, k.win(14, Math.round(h * 1.4), '#c7cfd4', '#3f5563', 0.1), 0, 0.12);
    for (let y = 1.4; y < h; y += 1.4) k.box(10.3, 0.15, 6.3, k.accent, 0, y);
    k.box(3, 0.2, 2, k.m.white, 0, 2.6, 3.8); k.tree(-4.5, 4, 1.2); k.tree(4.5, 4, 1.2);
  }],
  campus: ['Tech campus', 'Offices & services', 'low', (k) => {
    k.ground(14, 14, k.m.grass);
    const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * PI * 2; pts.push([Math.cos(a) * 6, Math.sin(a) * 6]); }
    const hole = []; for (let i = 40; i >= 0; i--) { const a = (i / 40) * PI * 2; hole.push([Math.cos(a) * 4, Math.sin(a) * 4]); }
    k.extrude(pts, 2.8, k.win(60, 3, '#e5ecef', '#6b8a99', 0.05), 0, 1.52, 0, 0, [hole]).rotation.x = PI / 2;
    k.ground(7, 7, k.m.green, 0.14); for (const [x, z] of [[-1.5, 1], [1, -1.5], [1.6, 1.4]]) k.tree(x, z, 1.4);
  }],
  coworking: ['Co-working loft', 'Offices & services', 'mid', (k) => {
    k.ground(9, 7);
    k.box(7, 6, 5, k.win(6, 4, '#9b4a36', '#2f3a40', 0.5), 0, 0.12); k.box(7.2, 1.2, 5.2, k.m.dark, 0, 6.12);
    k.box(5, 1, 3, k.m.clear, 0, 7.32); for (let i = 0; i < 4; i++) k.box(0.8, 0.5, 0.8, k.m.green, -2.4 + i * 1.6, 7.32, 2);
    k.box(3, 0.6, 0.12, k.accent, 0, 4.6, 2.56);
  }],
  bank: ['Bank', 'Offices & services', 'mid', (k) => {
    k.ground(10, 8);
    for (let i = 0; i < 3; i++) k.box(8.4 - i * 0.4, 0.25, 6.4 - i * 0.3, k.m.stone, 0, 0.12 + i * 0.25);
    k.box(7, 4.6, 4.8, k.m.stone, 0, 0.87, -0.4); for (let i = 0; i < 6; i++) k.cyl(0.28, 0.32, 4.2, k.m.white, -3 + i * 1.2, 0.87, 2.3, 16);
    k.box(7.6, 0.7, 6, k.m.white, 0, 5.07); k.extrude([[-3.8, 0], [3.8, 0], [0, 1.4]], 0.6, k.m.white, 0, 5.77, 2.7);
    sign(k, 3, 0, 4.4, 2.6, k.accent);
  }],
  hospital: ['Hospital', 'Offices & services', 'mid', (k) => {
    k.ground(13, 10);
    k.box(10, 7, 4, k.win(14, 8, '#f2f2f0', '#6b8a99', 0.15), 0, 0.12, -1.5); k.box(4, 4, 8, k.win(5, 5, '#f2f2f0', '#6b8a99', 0.15), -3, 0.12, 0.5);
    k.box(1.6, 0.5, 0.15, k.m.red, 3, 6, 0.6); k.box(0.5, 1.6, 0.15, k.m.red, 3, 5.45, 0.6);
    k.box(4, 0.2, 2, k.accent, 2.5, 2.4, 1.6); k.cyl(1.4, 1.4, 0.06, k.m.white, 2, 7.14, -1.5, 24);
  }],
  clinic: ['Clinic', 'Offices & services', 'low', (k) => {
    k.ground(8, 7, k.m.grass);
    k.box(6.4, 3, 4.4, k.m.white, 0, 0.12); k.box(6.6, 0.3, 4.6, k.accent, 0, 3.12);
    k.box(3, 1.8, 0.06, k.m.clear, -1, 0.12, 2.23); k.box(1, 0.3, 0.12, k.m.green, 2, 2.2, 2.26); k.box(0.3, 1, 0.12, k.m.green, 2, 1.85, 2.26);
  }],
  university: ['University hall', 'Offices & services', 'mid', (k) => {
    k.ground(14, 9, k.m.grass);
    k.box(12, 5, 4, k.win(14, 4, '#9b4a36', '#2f3a40', 0.2), 0, 0.12); gable(k, 12.4, 4.4, 1.8, k.m.roof, 0, 5.12, 0, 0);
    k.box(2.4, 9, 2.4, k.m.redbrick, 0, 0.12, 2); k.box(2.6, 0.4, 2.6, k.m.stone, 0, 9.12, 2); k.pyramid(2.4, 2.6, k.accent === k.m.stone ? k.m.copper : k.accent, 0, 9.52, 2);
    k.cyl(0.5, 0.5, 0.06, k.m.white, 0, 7.2, 3.22, 16).rotation.x = PI / 2;
  }],
  datacentre: ['Data centre', 'Offices & services', 'low', (k) => {
    k.ground(14, 9, k.m.concrete);
    k.box(12, 3.6, 6, k.m.concrete, 0, 0.12); for (let i = 0; i < 10; i++) k.box(0.9, 0.5, 0.9, k.m.metal, -5 + i * 1.1, 3.72, 0);
    k.box(12.1, 0.3, 6.1, k.accent, 0, 1.2); k.box(2, 2.2, 0.06, k.m.darkglass, -4, 0.12, 3.03);
  }],
  police: ['Police and fire station', 'Offices & services', 'low', (k) => {
    k.ground(12, 9, k.m.concrete);
    k.box(10, 4, 5, k.m.redbrick, 0, 0.12); for (const x of [-3, 0, 3]) k.box(2.2, 2.6, 0.08, k.m.red, x, 0.12, 2.53);
    k.box(10.4, 0.4, 5.4, k.m.white, 0, 4.12); k.box(1.6, 6, 1.6, k.m.redbrick, 4.6, 0.12, -2); sign(k, 4, -1, 3.2, 2.56, k.accent);
  }],
  parking: ['Parking garage', 'Offices & services', 'mid', (k) => {
    k.ground(12, 9, k.m.concrete);
    for (let i = 0; i < 5; i++) { k.box(10, 0.35, 6, k.m.concrete, 0, 0.12 + i * 1.6); k.box(10, 0.5, 0.15, k.accent, 0, 0.47 + i * 1.6, 2.95); if (i < 4) for (const x of [-4.8, -1.6, 1.6, 4.8]) for (const z of [-2.8, 2.8]) k.box(0.3, 1.25, 0.3, k.m.concrete, x, 0.47 + i * 1.6, z); }
    k.box(10.2, 0.5, 0.1, k.accent, 0, 7.2, 3.05); k.box(1.6, 1.6, 0.2, k.m.blue, -4, 4, 3.1);
  }],
  // ---------- Homes and everyday buildings ----------
  brownstone: ['Brownstones', 'Homes', 'mid', (k) => {
    k.ground(12, 7);
    for (let i = 0; i < 4; i++) { const x = -4.2 + i * 2.8, h = k.range(6, 7.5); k.box(2.7, h, 4.4, k.win(3, 4, i % 2 ? '#7a4a36' : '#8a5a42', '#2b3640', 0.3), x, 0.12); k.box(2.8, 0.4, 4.5, k.m.stone, x, h + 0.12); for (let s = 0; s < 4; s++) k.box(1, 0.3, 0.4, k.m.stone, x - 0.6, 0.12 + s * 0.3, 2.6 + (3 - s) * 0.35); }
  }],
  condo: ['Mid-rise condo', 'Homes', 'mid', (k) => {
    const h = k.range(9, 12);
    k.ground(10, 8);
    k.box(8, h, 5, k.win(8, Math.round(h * 1.2), '#e8e4dc', '#3f5563', 0.25), 0, 0.12);
    for (let y = 1.6; y < h; y += 1.6) for (const x of [-2.5, 0, 2.5]) { k.box(1.8, 0.1, 0.9, k.m.white, x, y, 2.9); k.box(1.8, 0.5, 0.04, k.m.clear, x, y + 0.1, 3.34); }
    k.box(8.2, 1.2, 5.2, k.accent, 0, 0.12);
  }],
  bungalow: ['Bungalow', 'Homes', 'low', (k) => {
    k.ground(9, 8, k.m.grass);
    k.box(6, 2.4, 4.4, k.accent, 0, 0.12); hip(k, 7, 5.4, 1.4, k.m.roof, 0, 2.52, 0);
    k.box(2.6, 0.12, 1.4, k.m.wood, 1, 0.12, 2.9); for (const x of [0, 2]) k.cyl(0.08, 0.08, 2.3, k.m.white, x, 0.12, 3.5, 6);
    k.box(1, 1.8, 0.06, k.m.wood, -1, 0.12, 2.23); k.tree(-3.4, 2.6, 1.2);
  }],
  cottage: ['Thatched cottage', 'Homes', 'low', (k) => {
    k.ground(9, 7, k.m.grass);
    k.box(6, 2.4, 3.6, k.m.white, 0, 0.12); k.extrude([[-3.4, 0], [3.4, 0], [1.6, 2.2], [-1.6, 2.2]], 4.4, k.m.sand, 0, 2.52, 0);
    k.box(0.9, 1.6, 0.06, k.accent, 0, 0.12, 1.83); k.cyl(0.35, 0.35, 1.6, k.m.redbrick, 2.2, 3.2, 0, 8);
    for (let i = 0; i < 6; i++) k.sphere(0.25, [k.m.pink, k.m.red, k.m.gold][i % 3], -2.6 + i * 1, 0.35, 2.3, 8);
  }],
  modernhouse: ['Modern box house', 'Homes', 'low', (k) => {
    k.ground(11, 8, k.m.grass);
    k.box(7, 2.4, 4.4, k.m.white, -0.5, 0.12); k.box(5, 2.2, 4.8, k.accent, 1, 2.52, -0.2);
    k.box(6.6, 2, 0.06, k.m.clear, -0.5, 0.2, 2.23); k.box(4.6, 1.8, 0.06, k.m.clear, 1, 2.7, 2.23);
    k.box(4, 0.06, 2, k.m.water, -2, 0.12, 3.4);
  }],
  tinyhome: ['Cabin in the woods', 'Homes', 'low', (k) => {
    k.ground(9, 8, k.m.grass);
    k.box(3.4, 2, 2.6, k.m.wood, 0, 0.12); gable(k, 3.8, 3, 1.6, k.accent, 0, 2.12, 0, PI / 2);
    k.box(0.4, 1.4, 0.4, k.m.stone, 1.4, 2.6, 0);
    for (const [x, z, s] of [[-3, -2, 2], [3, -2.5, 2.4], [-3.2, 2.2, 1.6], [3.3, 2, 1.8]]) { k.cyl(0.12, 0.15, 1, k.m.wood, x, 0.12, z, 6); k.cone(0.8 * s / 2, 3 * s / 2, k.m.green, x, 1, z, 8); }
  }],
  // ---------- Civic & transport ----------
  metrostation: ['Metro station entrance', 'Civic & transport', 'low', (k) => {
    k.ground(8, 7);
    k.box(4, 0.1, 3, k.m.dark, 0, 0.12); k.box(4.4, 1, 0.2, k.m.metal, 0, 0.12, -1.6);
    for (const x of [-2.1, 2.1]) k.box(0.15, 1, 3.2, k.m.metal, x, 0.12);
    k.extrude([[-2.4, 0], [2.4, 0], [2.4, 0.2], [0, 0.9], [-2.4, 0.2]], 3.6, k.m.clear, 0, 2.6, 0);
    for (const x of [-2.2, 2.2]) k.cyl(0.08, 0.08, 2.5, k.m.metal, x, 0.12, 1.6, 8);
    k.box(0.12, 3, 0.12, k.m.metal, 3, 0.12, 2); k.box(0.9, 0.9, 0.15, k.accent, 3, 3, 2);
  }],
  busstation: ['Bus terminal', 'Civic & transport', 'low', (k) => {
    k.ground(14, 9, k.m.concrete);
    k.box(12, 0.4, 4, k.m.white, 0, 3.2); for (let i = 0; i < 5; i++) k.cyl(0.1, 0.1, 3.1, k.m.metal, -5 + i * 2.5, 0.12, 1.6, 8);
    k.box(6, 2.6, 2.4, k.m.clear, -2, 0.12, -1);
    k.box(6, 1.8, 2, k.accent, 2.5, 0.4, 3.4); k.box(5.6, 0.6, 0.04, k.m.darkglass, 2.5, 1.2, 4.42); for (const x of [0.6, 4.4]) k.cyl(0.35, 0.35, 0.3, k.m.dark, x, 0.4, 3.4, 12).rotation.x = PI / 2;
  }],
  ferry: ['Ferry terminal', 'Civic & transport', 'low', (k) => {
    k.ground(14, 10, k.m.water);
    k.box(8, 0.6, 5, k.m.concrete, -2.5, 0.12, -1.5); k.box(6, 2.6, 3.4, k.m.clear, -3, 0.72, -2); k.extrude([[-3.4, 0], [3.4, 0], [0, 1]], 4, k.accent, -3, 3.32, -2);
    k.box(6, 1.2, 2.4, k.m.white, 3.5, 0.12, 2.5); k.box(3.6, 1, 2, k.accent, 3.2, 1.32, 2.5); k.cyl(0.25, 0.3, 1, k.m.dark, 3.8, 2.32, 2.5, 8);
  }],
  helipad: ['Heliport tower', 'Civic & transport', 'tall', (k) => {
    k.ground(9, 9);
    k.box(5, 16, 5, k.win(6, 20, '#c7cfd4', '#3f5563', 0.1), 0, 0.12);
    k.cyl(3.4, 3.4, 0.3, k.m.dark, 0, 16.12, 0, 32); k.torus(2.4, 0.08, k.m.white, 0, 16.45, 0); k.box(0.3, 0.02, 1.8, k.m.white, -0.6, 16.43); k.box(0.3, 0.02, 1.8, k.m.white, 0.6, 16.43); k.box(1.2, 0.02, 0.3, k.m.white, 0, 16.43);
    k.box(5.2, 1.6, 5.2, k.accent, 0, 0.12);
  }],
  watertower: ['Water tower', 'Civic & transport', 'tall', (k) => {
    k.ground(7, 7, k.m.grass);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.beam([Math.cos(a) * 2.2, 0.12, Math.sin(a) * 2.2], [Math.cos(a) * 1.3, 9, Math.sin(a) * 1.3], 0.25, k.m.metal); }
    k.cyl(2.2, 2.2, 3, k.accent, 0, 9, 0, 24); k.cone(2.3, 1.4, k.accent, 0, 12, 0, 24);
  }],
  church2: ['Village chapel', 'Culture & faith', 'low', (k) => {
    k.ground(9, 7, k.m.grass);
    k.box(6, 3, 3.6, k.m.white, 0, 0.12); gable(k, 4, 6.4, 2.2, k.accent === k.m.stone ? k.m.roof : k.accent, 0, 3.12, 0, PI / 2);
    k.box(1.6, 5, 1.6, k.m.white, -3.2, 0.12); k.pyramid(1.7, 3, k.m.roof, -3.2, 5.12); k.box(0.06, 0.8, 0.06, k.m.gold, -3.2, 8.1); k.box(0.5, 0.06, 0.06, k.m.gold, -3.2, 8.6);
  }],
};
