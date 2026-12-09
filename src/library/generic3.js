// Third set of generic archetypes: more shop, hotel and building shapes.
// [name, category, size class, builder(k)] — k.accent is the chosen colour.

const PI = Math.PI;
const gable = (k, w, d, h, mat, x, y, z, ry = 0) => k.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], d, mat, x, y, z, ry);
const hip = (k, w, d, h, mat, x, y, z) => k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2 - h, h], [-w / 2 + h, h]], d, mat, x, y, z);
const awning = (k, w, x, y, z, mat = k.accent) => { k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, 0.5], [-w / 2, 0.5]], 0.9, mat, x, y, z + 0.45).rotation.x = 0.35; };
const shopfront = (k, w, d, h, wall, x = 0, z = 0) => { k.box(w, h, d, wall, x, 0.12, z); k.box(w * 0.75, h * 0.55, 0.08, k.m.warm, x, 0.3, z + d / 2 + 0.02); };

export const GENERIC3 = {
  // ---------- More stores ----------
  bakery2: ['Patisserie', 'Retail & food', 'low', (k) => {
    k.ground(7, 6); shopfront(k, 5, 3.6, 3.6, k.m.white); awning(k, 5, 0, 2.4, 1.85);
    for (let i = 0; i < 5; i++) k.sphere(0.2, [k.m.pink, k.m.gold, k.m.white][i % 3], -1.2 + i * 0.6, 0.9, 1.95, 10);
    hip(k, 5.4, 4, 1, k.m.roof, 0, 3.72, 0);
  }],
  butcher: ['Deli and butcher', 'Retail & food', 'low', (k) => {
    k.ground(7, 6); shopfront(k, 5, 3.6, 3.4, k.m.redbrick); awning(k, 5, 0, 2.3, 1.85, k.accent);
    k.box(5.2, 0.6, 0.12, k.m.white, 0, 2.9, 1.86); k.box(5.2, 0.4, 3.8, k.m.white, 0, 3.52);
  }],
  greengrocer: ['Greengrocer', 'Retail & food', 'low', (k) => {
    k.ground(8, 7); shopfront(k, 5, 3.6, 3.4, k.m.white); awning(k, 5.2, 0, 2.3, 1.85, k.m.green);
    for (let i = 0; i < 4; i++) { const x = -1.8 + i * 1.2; k.box(1, 0.5, 0.8, k.m.wood, x, 0.6, 2.6); for (let j = 0; j < 3; j++) k.sphere(0.16, [k.m.red, k.m.orange, k.m.green, k.m.gold][i], x - 0.3 + j * 0.3, 1.2, 2.6, 8); }
  }],
  hardware: ['Hardware store', 'Retail & food', 'low', (k) => {
    k.ground(12, 9, k.m.concrete);
    k.box(10, 4, 6, k.m.white, 0, 0.12, -1); k.box(10.2, 1, 6.2, k.accent, 0, 4.12, -1);
    k.box(3, 2.6, 0.08, k.m.clear, -2, 0.12, 2.03); k.box(3, 2.6, 0.08, k.m.metal, 2.2, 0.12, 2.03);
    for (let i = 0; i < 3; i++) k.box(1.2, 0.8, 1.2, k.m.wood, -4 + i * 1.4, 0.12, 3);
  }],
  electronics: ['Electronics store', 'Retail & food', 'low', (k) => {
    k.ground(9, 7);
    k.box(7, 3.8, 5, k.m.dark, 0, 0.12); k.box(6.4, 3, 0.08, k.m.clear, 0, 0.3, 2.53);
    k.box(7.2, 0.5, 5.2, k.accent, 0, 3.92); for (const x of [-2, 0, 2]) k.box(1.4, 0.9, 0.1, k.m.blue, x, 1.4, 2.4);
  }],
  toystore: ['Toy shop', 'Retail & food', 'low', (k) => {
    k.ground(7, 7); shopfront(k, 5, 4, 3.4, k.accent);
    for (const [x, c] of [[-1.5, k.m.red], [0, k.m.gold], [1.5, k.m.blue]]) { k.box(0.8, 0.8, 0.8, c, x, 3.52, 1.2); }
    k.sphere(0.6, k.m.red, 1.8, 4.9, 0, 16); k.cyl(0.02, 0.02, 1.2, k.m.white, 1.8, 3.52, 0, 6);
  }],
  jeweller: ['Jeweller', 'Retail & food', 'low', (k) => {
    k.ground(7, 6);
    k.box(5, 4, 3.6, k.m.dark, 0, 0.12); for (const x of [-1.4, 1.4]) k.box(1.6, 2, 0.08, k.m.warm, x, 0.8, 1.83);
    k.box(1, 2.6, 0.08, k.m.gold, 0, 0.12, 1.83); k.box(5.2, 0.12, 3.8, k.m.gold, 0, 4.12); k.box(3, 0.4, 0.1, k.m.gold, 0, 3.2, 1.86);
  }],
  laundromat: ['Laundromat', 'Retail & food', 'low', (k) => {
    k.ground(7, 6); shopfront(k, 5, 3.6, 3.2, k.m.white); k.box(5.2, 0.6, 3.8, k.accent, 0, 3.32);
    for (let i = 0; i < 4; i++) k.torus(0.3, 0.07, k.m.metal, -1.5 + i * 1, 1.2, 1.9, 0);
  }],
  cinema: ['Cinema', 'Venues', 'mid', (k) => {
    k.ground(11, 8);
    k.box(9, 6, 6, k.m.redbrick, 0, 0.12); k.box(6, 1.4, 1.6, k.m.white, 0, 3, 3.6);
    for (let i = 0; i < 12; i++) k.sphere(0.07, k.m.warm, -2.8 + i * 0.5, 3.1, 4.42, 6);
    k.box(1.2, 5, 0.4, k.accent, 3.2, 3.2, 3.2); k.box(3, 1.8, 0.08, k.m.warm, 0, 0.3, 3.03);
  }],
  bowling: ['Bowling alley', 'Venues', 'low', (k) => {
    k.ground(12, 9, k.m.concrete);
    k.box(10, 3.6, 6, k.accent, 0, 0.12); k.box(4, 2, 0.08, k.m.warm, 0, 0.12, 3.03);
    k.lathe([[0, 0], [0.35, 0], [0.5, 0.6], [0.25, 1.3], [0.32, 1.7], [0.18, 2.1], [0, 2.2]], k.m.white, 3.6, 3.72, 1.6, 16);
    k.box(0.5, 0.08, 0.1, k.m.red, 3.6, 5.1, 1.97);
  }],
  // ---------- More hotels ----------
  airporthotel: ['Airport hotel', 'Hotels', 'mid', (k) => {
    k.ground(12, 9, k.m.concrete);
    k.box(10, 8, 3.4, k.win(16, 10, '#cfd6db', '#3f5563', 0.2), 0, 0.12, -1);
    k.box(10.4, 0.8, 3.8, k.accent, 0, 8.12, -1); k.box(4, 2.4, 3, k.m.clear, 0, 0.12, 2);
    k.box(5, 0.2, 2.6, k.m.white, 0, 2.52, 2.4);
  }],
  overwater: ['Overwater villas', 'Hotels', 'low', (k) => {
    k.ground(14, 10, k.m.water);
    k.box(12, 0.2, 0.8, k.m.wood, 0, 0.8, 0);
    for (const [x, z] of [[-4.5, 2], [-1.5, 2.4], [1.5, 2], [4.5, 2.4], [-3, -2.2], [0, -2.4], [3, -2.2]]) {
      k.box(2, 0.2, 2, k.m.wood, x, 0.8, z); k.box(1.6, 1.2, 1.6, k.m.white, x, 1, z); hip(k, 2.4, 2.4, 0.9, k.m.sand, x, 2.2, z);
      for (const dx of [-0.8, 0.8]) k.cyl(0.05, 0.05, 0.8, k.m.wood, x + dx, 0, z + 0.8, 6);
    }
  }],
  safari: ['Safari tent camp', 'Hotels', 'low', (k) => {
    k.ground(13, 9, k.m.sand);
    for (const [x, z] of [[-4, 1], [0, -1], [4, 1]]) { k.box(2.6, 0.2, 3, k.m.wood, x, 0.12, z); gable(k, 2.4, 2.8, 1.8, k.accent === k.m.stone ? k.m.sand : k.accent, x, 0.32, z); }
    k.cyl(0.15, 0.2, 2.4, k.m.wood, -1.8, 0.12, 3, 6); k.cone(1.8, 0.5, k.m.green, -1.8, 2.5, 3, 10);
  }],
  pagodahotel: ['Pagoda-roof hotel', 'Hotels', 'mid', (k) => {
    k.ground(10, 10);
    for (let i = 0; i < 4; i++) { const w = 7 - i * 1.2; k.box(w * 0.82, 1.6, w * 0.82, k.win(6, 2, '#efe6d6', '#33414c', 0.4), 0, 0.12 + i * 2.1); hip(k, w + 0.6, w + 0.6, 0.5, k.accent === k.m.stone ? k.m.roof : k.accent, 0, 1.72 + i * 2.1, 0); }
    k.cone(0.1, 1.4, k.m.gold, 0, 8.6, 0, 6);
  }],
  lakeside: ['Lakeside lodge', 'Hotels', 'low', (k) => {
    k.ground(13, 10, k.m.grass); k.box(6, 0.04, 3, k.m.water, 0, 0.12, 3.4);
    k.box(9, 3, 4, k.m.wood, 0, 0.12, -1.6); gable(k, 9.8, 4.8, 2.4, k.accent === k.m.stone ? k.m.roof : k.accent, 0, 3.12, -1.6, 0);
    k.box(4, 0.15, 2, k.m.wood, 0, 0.6, 1.4); k.box(0.8, 2, 0.8, k.m.stone, 3.6, 3.6, -1.6);
  }],
  cubehotel: ['Stacked cube hotel', 'Hotels', 'mid', (k) => {
    k.ground(10, 10);
    let y = 0.12;
    for (let i = 0; i < 6; i++) { k.box(3.2, 1.6, 3.2, i % 2 ? k.accent : k.m.white, (i % 3 - 1) * 0.9, y, ((i * 2) % 3 - 1) * 0.9, i * 0.4); k.box(2.6, 0.9, 0.06, k.m.clear, (i % 3 - 1) * 0.9, y + 0.35, ((i * 2) % 3 - 1) * 0.9 + 1.63, i * 0.4); y += 1.6; }
  }],
  // ---------- More buildings ----------
  glasscube: ['Glass cube office', 'Offices & services', 'mid', (k) => {
    k.ground(10, 10, k.m.concrete);
    k.box(7, 7, 7, k.win(10, 10, '#d7e4ea', '#7a98a8', 0.05), 0, 0.12); k.box(7.2, 0.2, 7.2, k.accent, 0, 7.12);
  }],
  slabtower: ['Slab office tower', 'Towers', 'tall', (k) => {
    const h = k.range(16, 22);
    k.ground(10, 7);
    k.box(8, h, 2.6, k.win(14, Math.round(h * 1.8), '#bcc6cc', '#40525e', 0.06), 0, 0.12);
    for (const x of [-4.1, 4.1]) k.box(0.3, h, 2.8, k.accent, x, 0.12);
  }],
  steppedtower: ['Stepped terrace tower', 'Towers', 'tall', (k) => {
    k.ground(10, 10);
    let w = 7, y = 0.12;
    for (let i = 0; i < 6; i++) { k.box(w, 3, w, k.win(Math.round(w * 2), 4, '#e7e2d8', '#3f5563', 0.12), 0, y); for (let j = 0; j < 4; j++) k.tree((j % 2 ? 1 : -1) * (w / 2 - 0.4), (j < 2 ? 1 : -1) * (w / 2 - 0.4), 0.7); y += 3; w -= 0.9; k.box(w + 0.9, 0.12, w + 0.9, k.m.grass, 0, y - 0.12); }
  }],
  cylindertower: ['Round glass tower', 'Towers', 'tall', (k) => {
    const h = k.range(16, 22);
    k.ground(8, 8);
    k.cyl(2.4, 2.4, h, k.win(18, Math.round(h * 2), '#c5d2d9', '#5a7686', 0.05), 0, 0.12, 0, 40);
    for (let y = 3; y < h; y += 3) k.cyl(2.5, 2.5, 0.12, k.accent, 0, y, 0, 40);
  }],
  townhall2: ['Town hall', 'Civic & transport', 'mid', (k) => {
    k.ground(12, 9, k.m.stone);
    k.box(10, 4.4, 5, k.arcade('#e6dccb', 9, 2), 0, 0.12); hip(k, 10.6, 5.6, 1.2, k.m.roof, 0, 4.52, 0);
    k.box(2, 4, 2, k.m.stone, 0, 5.72); k.cyl(0.5, 0.5, 0.06, k.m.white, 0, 7.6, 1.02, 16).rotation.x = PI / 2; k.pyramid(2.2, 2, k.accent === k.m.stone ? k.m.copper : k.accent, 0, 9.72);
  }],
  library2: ['Modern library', 'Culture & faith', 'mid', (k) => {
    k.ground(12, 9, k.m.grass);
    k.box(10, 2.4, 6, k.m.clear, 0, 0.12); k.box(11, 3, 7, k.win(14, 3, '#e8e4dc', '#4a5d6a', 0.2), 0.5, 2.52, -0.3, 0.12);
    k.box(10.6, 0.3, 6.6, k.accent, 0.5, 5.52, -0.3);
  }],
  stadium2: ['Football ground', 'Venues', 'low', (k) => {
    k.ground(14, 11, k.m.grass);
    for (const [x, z, w, d, r] of [[0, -4, 12, 2, 0], [0, 4, 12, 2, 0], [-6, 0, 2, 6, 0], [6, 0, 2, 6, 0]]) { k.box(w, 2.2, d, k.m.concrete, x, 0.12, z); k.box(w, 0.2, d + 0.6, k.accent, x, 2.32, z); }
    k.box(9, 0.02, 5.4, k.m.grass, 0, 0.12); for (const [x, z] of [[-6.5, -4.5], [6.5, -4.5], [-6.5, 4.5], [6.5, 4.5]]) k.box(0.2, 5, 0.2, k.m.metal, x, 0.12, z);
  }],
  temple2: ['Hindu temple', 'Culture & faith', 'mid', (k) => {
    k.ground(10, 10);
    k.box(7, 1, 7, k.m.sand, 0, 0.12); k.box(5, 2.6, 5, k.arcade('#e9d7b0', 4, 1), 0, 1.12);
    for (let i = 0; i < 6; i++) k.box(3.6 - i * 0.55, 0.9, 3.6 - i * 0.55, i % 2 ? k.accent : k.m.sand, 0, 3.72 + i * 0.9);
    k.cone(0.3, 1, k.m.gold, 0, 9.12, 0, 8);
  }],
  synagogue: ['Synagogue', 'Culture & faith', 'mid', (k) => {
    k.ground(10, 8);
    k.box(7, 5, 5, k.arcade('#e9e1cf', 5, 2), 0, 0.12);
    for (const x of [-3, 3]) { k.box(1.4, 7, 1.4, k.m.stone, x, 0.12, 2); k.dome(0.75, k.accent === k.m.stone ? k.m.copper : k.accent, x, 7.12, 2, 0.5, 1.4); }
    k.dome(2, k.accent === k.m.stone ? k.m.copper : k.accent, 0, 5.12, 0, 0.5, 0.8);
  }],
  firestation: ['Fire station', 'Civic & transport', 'low', (k) => {
    k.ground(11, 9, k.m.concrete);
    k.box(9, 4, 5, k.m.redbrick, 0, 0.12, -0.5); for (const x of [-2.6, 0, 2.6]) k.box(2.2, 2.8, 0.08, k.m.red, x, 0.12, 2.03);
    k.box(1.6, 7, 1.6, k.m.redbrick, 4, 0.12, -2); k.box(9.2, 0.3, 5.2, k.m.white, 0, 4.12, -0.5);
    k.box(4, 1.4, 1.8, k.m.red, -1, 0.12, 3.6);
  }],
  postoffice: ['Post office', 'Civic & transport', 'low', (k) => {
    k.ground(9, 7);
    k.box(7, 3.6, 4.4, k.m.stone, 0, 0.12); for (let i = 0; i < 4; i++) k.cyl(0.2, 0.2, 2.8, k.m.white, -2.1 + i * 1.4, 0.12, 2.4, 12);
    k.box(7.4, 0.5, 5, k.m.white, 0, 3.72); k.box(0.6, 1.2, 0.6, k.accent === k.m.stone ? k.m.red : k.accent, 3, 0.12, 3.2);
  }],
  trainstation2: ['Small train station', 'Civic & transport', 'low', (k) => {
    k.ground(14, 8);
    k.box(6, 3, 3.4, k.m.redbrick, 0, 0.12, -1.6); hip(k, 6.8, 4.2, 1.2, k.m.roof, 0, 3.12, -1.6);
    k.box(12, 0.4, 2, k.m.concrete, 0, 0.12, 1.4); k.box(12, 0.12, 2.6, k.accent, 0, 3.1, 1.2);
    for (const x of [-5, -2.5, 2.5, 5]) k.cyl(0.08, 0.08, 2.6, k.m.metal, x, 0.52, 2.2, 6);
    for (const z of [3, 3.8]) k.box(14, 0.1, 0.12, k.m.metal, 0, 0.12, z);
  }],
  windfarm: ['Wind turbines', 'Outdoors', 'tall', (k) => {
    k.ground(12, 8, k.m.grass);
    for (const [x, z, s] of [[-3.5, 0, 1], [3, -1.5, 0.85]]) {
      k.cyl(0.15 * s, 0.35 * s, 14 * s, k.m.white, x, 0.12, z, 12); k.box(0.6 * s, 0.5 * s, 1.2 * s, k.m.white, x, 14 * s, z);
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; k.beam([x, 14.25 * s, z + 0.65 * s], [x + Math.sin(a) * 6 * s, 14.25 * s + Math.cos(a) * 6 * s, z + 0.65 * s], 0.25 * s, k.m.white); }
    }
  }],
  marina: ['Marina and yachts', 'Outdoors', 'low', (k) => {
    k.ground(14, 10, k.m.water);
    k.box(12, 0.3, 1, k.m.wood, 0, 0.3, 0); for (const x of [-4, 0, 4]) k.box(0.8, 0.3, 4, k.m.wood, x, 0.3, 2);
    for (const [x, z] of [[-2, 2], [2, 2.4], [6, 1.8], [-5.6, 2.2]]) { k.extrude([[-0.6, 0], [0.6, 0], [0.8, 0.6], [-0.8, 0.6]], 2.6, k.m.white, x, 0.12, z, PI / 2); k.cyl(0.04, 0.04, 4, k.m.metal, x, 0.7, z, 6); k.extrude([[0, 0], [1.6, 0], [0, 3.4]], 0.04, k.accent === k.m.stone ? k.m.white : k.accent, x, 0.9, z, PI / 2); }
  }],
  greenhouse: ['Greenhouse', 'Outdoors', 'low', (k) => {
    k.ground(11, 8, k.m.grass);
    k.box(8, 2, 4.4, k.m.clear, 0, 0.12); gable(k, 8, 4.4, 1.6, k.m.clear, 0, 2.12, 0, PI / 2);
    for (let i = 0; i < 4; i++) k.box(1.4, 0.6, 3.4, k.m.green, -3 + i * 2, 0.12);
  }],
  icerink: ['Skating rink', 'Outdoors', 'low', (k) => {
    k.ground(12, 9, k.m.stone);
    k.box(9, 0.06, 5.6, k.m.white, 0, 0.12); k.box(9.2, 0.6, 0.15, k.accent, 0, 0.12, 2.9); k.box(9.2, 0.6, 0.15, k.accent, 0, 0.12, -2.9);
    k.cone(1.2, 4.6, k.m.green, 0, 0.18, 0, 10); k.sphere(0.25, k.m.gold, 0, 5, 0, 10);
    for (let i = 0; i < 10; i++) k.sphere(0.07, k.m.warm, -4.4 + i, 2, 3, 6);
  }],
};
