// Generic building archetypes. Each one is parametric: the variant seed changes proportions
// and details, and the chosen colour drives facades, awnings and trims. 55 archetypes ×
// 4 variants × 10 colours gives the editor a library of about two thousand buildings.
// [name, category, size class, builder(k)]

export const CATEGORIES = ['Towers', 'Hotels', 'Venues', 'Retail & food', 'Homes', 'Culture & faith', 'Civic & transport', 'Outdoors'];

const hex = (m) => `#${m.color.getHexString()}`;

export const GENERIC = {
  // ---------- Towers ----------
  office: ['Glass office tower', 'Towers', 'tall', (k) => {
    const h = k.range(14, 22), w = k.range(3.2, 4.4);
    k.ground(w + 3, w + 3);
    k.box(w + 1.2, 1.6, w + 1.2, k.m.stone, 0, 0.12);
    k.box(w, h, w, k.win(8, 40, '#9fb0bb', '#4a5d6a', 0.05), 0, 1.7);
    k.box(w * 0.6, 1, w * 0.6, k.m.metal, 0, h + 1.7);
  }],
  residential: ['Residential tower', 'Towers', 'tall', (k) => {
    const h = k.range(12, 18), w = k.range(3, 4);
    k.ground(w + 3, w + 3);
    k.box(w, h, w, k.win(6, 24, hex(k.accent) === '#efe9de' ? '#e7e2d8' : hex(k.accent), '#3a4650', 0.2), 0, 0.12);
    for (let y = 1.5; y < h; y += 1.5) k.box(w + 0.4, 0.12, w + 0.4, k.m.white, 0, y);
  }],
  artdeco: ['Art deco skyscraper', 'Towers', 'tall', (k) => {
    const w = k.win(10, 40, '#d6cdb8', '#40505c', 0.08);
    k.ground(9, 9);
    let y = 0.12, s = 7;
    for (let i = 0; i < 5; i++) { const h = i === 2 ? 8 : 2.6; k.box(s, h, s * 0.85, w, 0, y); y += h; s *= 0.8; }
    k.cone(s * 0.5, 4, k.m.metal, 0, y, 0, 8);
  }],
  supertall: ['Supertall with spire', 'Towers', 'tall', (k) => {
    const g = k.win(6, 50, '#b9c2c8', '#4b5a66', 0.03);
    k.ground(9, 9);
    k.cyl(1.4, 3, 26, g, 0, 0.12, 0, k.pick([4, 6, 8]));
    k.cyl(0.05, 0.6, 6, k.m.metal, 0, 26.1, 0, 8);
  }],
  twisted: ['Twisting tower', 'Towers', 'tall', (k) => {
    const g = k.win(4, 3, '#e8eef0', '#5a6a76', 0.05);
    k.ground(8, 8);
    for (let i = 0; i < 18; i++) k.box(3, 1.2, 3, g, 0, 0.12 + i * 1.2, 0, i * 0.06);
  }],
  // ---------- Hotels ----------
  hotel: ['Hotel slab', 'Hotels', 'mid', (k) => {
    k.ground(12, 8);
    k.box(10, 2.4, 6, k.m.stone, 0, 0.12); k.box(10.4, 0.2, 6.4, k.accent, 0, 2.5);
    k.box(8, k.range(9, 13), 2.2, k.win(16, 26, '#e7e2d8', '#3a4650', 0.25), 0, 2.7);
  }],
  grandhotel: ['Grand hotel', 'Hotels', 'mid', (k) => {
    const w = k.range(9, 11), h = k.range(5.5, 7);
    k.ground(w + 3, 7);
    k.box(w, 1.2, 4, k.m.stone, 0, 0.12);
    k.box(w, h, 4, k.win(Math.round(w * 1.6), Math.round(h * 1.4), '#efe6d6', '#33414c', 0.3), 0, 1.32);
    k.box(w + 0.3, 0.25, 4.3, k.m.white, 0, h + 1.32);
    // Mansard roof with a corner dome either side.
    k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2 - 0.7, 1.4], [-w / 2 + 0.7, 1.4]], 3.4, k.m.roof, 0, h + 1.57, 0);
    for (const x of [-w / 2 + 0.9, w / 2 - 0.9]) { k.cyl(0.9, 0.9, 1.2, k.m.white, x, h + 1.57, 0, 24); k.dome(0.9, k.accent === k.m.stone ? k.m.copper : k.accent, x, h + 2.77, 0); }
    // Entrance canopy and flags.
    k.box(3, 0.15, 1.4, k.accent, 0, 2.1, 2.7);
    for (const x of [-1.6, 0, 1.6]) { k.cyl(0.03, 0.03, 2, k.m.metal, x, 1.4, 2.1, 6); k.box(0.6, 0.38, 0.02, k.accent, x + 0.3, 3.0, 2.1); }
  }],
  boutique: ['Boutique hotel', 'Hotels', 'mid', (k) => {
    const floors = 4 + Math.floor(k.range(0, 3));
    k.ground(6, 5);
    k.box(3.4, floors * 1.1 + 0.4, 3, k.win(4, floors, k.pick(['#d9c7ad', '#ece5da', '#c9b8a6']), '#2f3a44', 0.35), 0, 0.12);
    for (let i = 1; i < floors; i++) k.box(3.6, 0.08, 0.5, k.m.iron, 0, 0.5 + i * 1.1, 1.7);
    const aw = k.box(3.2, 0.06, 0.9, k.accent, 0, 1.25, 1.85); aw.rotation.x = 0.3;
    k.box(3.6, 0.3, 3.2, k.m.white, 0, floors * 1.1 + 0.52);
    k.box(1, 0.5, 0.05, k.accent, 0, floors * 1.1 - 0.4, 1.52);
    k.tree(-2.3, 1.6, 0.8); k.tree(2.3, 1.6, 0.8);
  }],
  resort: ['Resort and pool', 'Hotels', 'low', (k) => {
    k.ground(16, 11, k.m.sand);
    // Stepped wings around a pool.
    for (const [x, ry] of [[-4.5, 0.25], [4.5, -0.25]]) for (let i = 0; i < 3; i++) k.box(5.5 - i * 1.2, 1.1, 2.4, k.m.white, x, 0.12 + i * 1.1, -2.2 + i * 0.3, ry);
    k.box(6, 1.4, 3, k.m.clear, 0, 0.12, -3);
    k.box(7, 0.08, 3.4, k.m.water, 0, 0.14, 1.6);
    for (let i = 0; i < 6; i++) { const x = -3 + i * 1.2; k.box(0.5, 0.12, 1, k.m.white, x, 0.16, 3.9); }
    const palm = (x, z) => { k.cyl(0.08, 0.12, 2.6, k.m.wood, x, 0.12, z, 8); for (let a = 0; a < 6; a++) { const f = k.box(1.4, 0.05, 0.35, k.m.green, x, 2.65, z, a); f.geometry.translate(0.7, 0, 0); f.rotation.z = -0.35; } };
    palm(-6.5, 3); palm(6.5, 3); palm(-3.8, 4.5); palm(5, 0.8);
    k.box(1.6, 0.06, 1.6, k.accent, 3.7, 1.1, 3.4); k.cyl(0.04, 0.04, 1, k.m.white, 3.7, 0.12, 3.4, 6);
  }],
  hightower: ['Hotel tower with spa deck', 'Hotels', 'tall', (k) => {
    const h = k.range(14, 19);
    k.ground(10, 9);
    k.box(8, 2.2, 7, k.m.clear, 0, 0.12); k.box(8.2, 0.25, 7.2, k.m.white, 0, 2.32);
    k.box(6.4, 0.08, 2.4, k.m.water, 0, 2.58, 1.8);
    const t = k.cyl(2.2, 2.2, h, k.win(20, Math.round(h * 2), '#dfe5ea', '#2a3540', 0.3), 0, 2.6, -1.2, 32); t.scale.z = 0.75;
    for (let i = 0; i < h; i += 1.6) { const b = k.cyl(2.35, 2.35, 0.08, k.m.white, 0, 2.6 + i, -1.2, 32); b.scale.z = 0.75; }
    k.cyl(1.4, 2.2, 1.2, k.accent, 0, 2.6 + h, -1.2, 32).scale.z = 0.75;
  }],
  // ---------- Venues ----------
  stadium: ['Stadium', 'Venues', 'low', (k) => {
    k.ground(16, 13);
    const bowl = k.lathe([[7, 0], [7, 2.6], [6.2, 3], [4.6, 1.4], [4.2, 0.4]], k.m.concrete, 0, 0.12, 0, 64); bowl.scale.z = 0.8;
    const pitch = k.cyl(4.3, 4.3, 0.2, k.m.grass, 0, 0.12, 0, 48); pitch.scale.z = 0.75;
    const roof = k.torus(6.2, 0.9, k.accent, 0, 3.2, 0); roof.scale.set(1, 0.8, 0.25);
  }],
  arena: ['Arena', 'Venues', 'low', (k) => {
    k.ground(10, 10);
    k.cyl(3.6, 3.8, 2.2, k.m.white, 0, 0.12, 0, 48, true);
    for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; k.box(0.12, 2.6, 0.3, k.m.white, Math.cos(a) * 3.85, 0.12, Math.sin(a) * 3.85, -a); }
    k.dome(3.7, k.m.glass, 0, 0.4, 0, 0.22);
    k.cyl(3.5, 3.5, 0.6, k.m.warm, 0, 0.3, 0, 48, true);
  }],
  theatre: ['Theatre', 'Venues', 'mid', (k) => {
    k.ground(9, 10);
    k.box(7, 4, 6, k.m.stone, 0, 0.12); k.box(4.6, 6.6, 3, k.m.stone, 0, 0.12, -1.4);
    k.box(7.4, 0.6, 1.6, k.accent, 0, 2.2, 3.6); k.box(7.4, 0.2, 1.6, k.m.warm, 0, 2.0, 3.6);
    k.box(0.5, 2.6, 0.3, k.m.warm, 3.2, 3.6, 3.1);
  }],
  concerthall: ['Concert hall', 'Venues', 'mid', (k) => {
    k.ground(12, 9);
    k.box(10, 3, 6, k.m.clear, 0, 0.12);
    for (let i = 0; i < 4; i++) { const t = k.torus(3 - i * 0.4, 0.25, k.m.white, -3 + i * 2.2, 2.8, 0, 0, Math.PI); t.rotation.set(0, Math.PI / 2, 0); t.scale.set(1, 1.1, 1); }
    k.box(10.4, 0.3, 6.4, k.m.white, 0, 3.1);
  }],
  amphitheatre: ['Open-air amphitheatre', 'Venues', 'low', (k) => {
    k.ground(14, 12, k.m.grass);
    for (let i = 0; i < 6; i++) k.add(new k.Cyl(6.5 - i * 0.6, 6.5 - i * 0.6, 0.4, 48, 1, false, -Math.PI / 2, Math.PI), k.m.stone, 0, 0.32 + (5 - i) * 0.4, 0);
    k.box(5, 0.5, 2.4, k.m.wood, 0, 0.12, 1.4); k.box(5.4, 3.6, 0.3, k.accent, 0, 0.12, 2.8);
  }],
  stage: ['Festival stage', 'Venues', 'mid', (k) => {
    k.ground(14, 10, k.m.grass);
    k.box(8, 1.4, 4.6, k.m.dark, 0, 0.12);
    for (const x of [-4, 4]) for (const z of [-2.2, 2.2]) k.box(0.3, 7, 0.3, k.m.metal, x, 0.12, z);
    k.box(8.6, 0.6, 5, k.m.metal, 0, 7.1); k.box(8.4, 0.3, 4.8, k.accent, 0, 7.7);
    for (const x of [-5.3, 5.3]) k.box(1.2, 3.2, 1.2, k.m.dark, x, 0.12, 2);
    k.box(6, 3.2, 0.12, k.m.warm, 0, 1.6, -2.1);
  }],
  club: ['Music club', 'Venues', 'low', (k) => {
    k.ground(9, 7);
    k.box(7, 3.4, 5, k.m.dark, 0, 0.12); k.box(7.05, 0.15, 5.05, k.accent, 0, 3.0);
    k.box(2, 2, 0.1, k.m.warm, -1.5, 0.12, 2.55); k.box(0.5, 2.2, 0.2, k.accent, 2.6, 1.2, 2.6);
  }],
  // ---------- Retail & food ----------
  storefront: ['Storefront café', 'Retail & food', 'low', (k) => {
    k.ground(6, 4.2);
    k.box(3.2, 2.2, 1.8, k.m.dark, 0, 0.12); k.box(2.6, 1.3, 0.05, k.m.warm, 0, 0.37, 0.91);
    k.box(3.4, 0.18, 2, k.m.stone, 0, 2.3);
    const aw = k.box(2.9, 0.06, 0.7, k.accent, 0, 1.85, 1.2); aw.rotation.x = 0.35;
    k.tree(-1.9, 1.2, 0.9); k.tree(1.9, 1.2, 0.9);
  }],
  flagship: ['Glass flagship store', 'Retail & food', 'low', (k) => {
    k.ground(9, 7);
    k.box(7, 4, 5, k.m.clear, 0, 0.12); k.box(7.2, 0.3, 5.2, k.m.white, 0, 4.1);
    k.box(2.6, 1.2, 0.1, k.accent, 0, 2.6, 2.55);
    for (let i = 0; i < 3; i++) k.box(1.2, 0.6, 0.8, k.m.white, -2 + i * 2, 0.12, 0);
  }],
  mall: ['Shopping centre', 'Retail & food', 'low', (k) => {
    k.ground(16, 9);
    k.box(14, 3, 7, k.m.stone, 0, 0.12); k.box(14.2, 0.4, 1, k.accent, 0, 2.8, 3.6);
    k.add(new k.Cyl(2, 2, 10, 24, 1, false, 0, Math.PI), k.m.clear, 0, 3.1, 0).rotation.set(0, 0, Math.PI / 2);
  }],
  market: ['Market hall', 'Retail & food', 'low', (k) => {
    k.ground(12, 7);
    k.box(10, 2, 5, k.m.redbrick, 0, 0.12);
    const v = k.add(new k.Cyl(2.6, 2.6, 10, 32, 1, false, -Math.PI / 2, Math.PI), k.m.metal, 0, 2.1, 0); v.rotation.z = Math.PI / 2; v.scale.y = 1;
    for (let i = 0; i < 5; i++) k.box(1.4, 0.2, 0.8, k.accent, -4 + i * 2, 1.6, 2.8);
  }],
  kiosk: ['Kiosk', 'Retail & food', 'low', (k) => {
    k.ground(5, 5);
    k.cyl(1.4, 1.4, 2, k.accent, 0, 0.12, 0, 8); k.cone(2, 1, k.m.roof, 0, 2.1, 0, 8); k.sphere(0.2, k.m.gold, 0, 3.2, 0, 12);
  }],
  foodtruck: ['Food truck', 'Retail & food', 'low', (k) => {
    k.ground(7, 5, k.m.concrete);
    k.box(5, 2.2, 2.2, k.accent, 0, 0.6); k.box(1.4, 1.5, 2.2, k.accent, 3.1, 0.6);
    k.box(2.6, 0.9, 0.05, k.m.warm, -0.4, 1.4, 1.11); const aw = k.box(2.8, 0.05, 0.8, k.m.white, -0.4, 2.45, 1.4); aw.rotation.x = 0.3;
    for (const x of [-1.6, 1.6, 3.1]) for (const z of [-1, 1]) k.cyl(0.4, 0.4, 0.3, k.m.dark, x, 0.4, z, 16).rotation.x = Math.PI / 2;
  }],
  diner: ['Diner', 'Retail & food', 'low', (k) => {
    k.ground(9, 6, k.m.concrete);
    const b = k.box(6, 2.2, 3, k.m.metal, 0, 0.12); b.geometry.dispose(); b.geometry = new k.Cap(1.1, 3.8, 8, 16); b.rotation.z = Math.PI / 2; b.position.y = 1.3;
    k.box(6.2, 0.4, 0.1, k.accent, 0, 1.6, 1.15); k.box(4.6, 0.7, 0.1, k.m.warm, 0, 0.9, 1.12);
    k.box(0.3, 3, 0.3, k.m.metal, 3.6, 0.12, 0); k.box(1.6, 1, 0.2, k.accent, 3.6, 3.1, 0);
  }],
  bakery: ['Bakery', 'Retail & food', 'low', (k) => {
    k.ground(6, 4.6);
    k.box(4, 3.4, 3, k.m.stone, 0, 0.12); k.box(2.8, 1.4, 0.05, k.m.warm, 0, 0.4, 1.51);
    for (let i = 0; i < 6; i++) { const s = k.box(0.62, 0.05, 0.9, i % 2 ? k.m.white : k.accent, -1.55 + i * 0.62, 2.1, 1.85); s.rotation.x = 0.4; }
    k.pyramid(4.2, 1.4, k.m.tile, 0, 3.5);
  }],
  // ---------- Homes ----------
  townhouses: ['Row of townhouses', 'Homes', 'low', (k) => {
    k.ground(6, 3.4);
    const cols = ['#9b4a36', '#2f3e4a', '#c9a46a', '#6e7d6a', hex(k.accent)];
    for (let i = 0; i < 4; i++) {
      const h = 2.4 + ((i + Math.floor(k.r() * 2)) % 2) * 0.5;
      k.box(1.1, h, 1.4, k.win(3, 4, cols[(i + Math.floor(k.r() * 5)) % 5], '#2a2f35', 0.25), -1.65 + i * 1.1, 0.08);
      k.box(1.16, 0.12, 1.46, k.m.white, -1.65 + i * 1.1, h + 0.08);
    }
  }],
  house: ['Gabled house', 'Homes', 'low', (k) => {
    k.ground(7, 6, k.m.grass);
    k.box(4, 2.4, 3, k.win(4, 2, hex(k.accent), '#2a2f35', 0.3), 0, 0.12);
    k.extrude([[-2.3, 0], [2.3, 0], [0, 1.8]], 3.4, k.m.roof, 0, 2.5, 0);
    k.box(0.5, 1.2, 0.5, k.m.redbrick, 1.1, 3, 0.4); k.tree(-2.8, 1.8); k.tree(2.9, -1.6, 0.8);
  }],
  villa: ['Modern villa', 'Homes', 'low', (k) => {
    k.ground(8, 6, k.m.grass);
    k.box(3, 1.4, 2, k.m.clear, -0.2, 0.2); k.box(4.6, 0.22, 2.6, k.m.white, 0, 1.6);
    k.box(2.2, 0.9, 1.7, k.m.clear, 0.7, 1.8, -0.2); k.box(3.2, 0.22, 2.2, k.m.white, 0.6, 2.7, -0.2);
    k.box(2, 0.05, 1, k.m.water, -1.6, 0.2, 1.8); k.box(0.2, 1.6, 2.6, k.accent, 2.2, 0.2);
  }],
  cabin: ['A-frame cabin', 'Homes', 'low', (k) => {
    k.ground(6, 6, k.m.grass);
    k.extrude([[-2, 0], [2, 0], [0, 3.6]], 3.4, k.m.wood, 0, 0.12, 0);
    k.extrude([[-1.4, 0], [1.4, 0], [0, 2.5]], 0.05, k.m.warm, 0, 0.12, 1.72);
    k.tree(-2.6, -1, 1.3); k.tree(2.5, 1.5, 1.1);
  }],
  apartment: ['Apartment block', 'Homes', 'mid', (k) => {
    const h = k.range(5, 8);
    k.ground(9, 6);
    k.box(7, h, 4, k.win(10, 8, hex(k.accent) === '#efe9de' ? '#ddd5c6' : hex(k.accent), '#2f3a42', 0.2), 0, 0.12);
    for (let y = 1.3; y < h; y += 1.4) for (let x = -2.4; x <= 2.4; x += 1.6) k.box(1, 0.1, 0.6, k.m.white, x, y, 2.25);
  }],
  farmhouse: ['Farmhouse and barn', 'Homes', 'low', (k) => {
    k.ground(12, 8, k.m.grass);
    k.box(3.4, 2.2, 2.6, k.m.white, -3, 0.12); k.extrude([[-1.9, 0], [1.9, 0], [0, 1.4]], 2.8, k.m.roof, -3, 2.3, 0);
    k.box(4, 2.8, 3.4, k.m.red, 2, 0.12); k.extrude([[-2.2, 0], [-1.6, 1], [0, 1.8], [1.6, 1], [2.2, 0]], 3.6, k.m.roof, 2, 2.9, 0);
    k.cyl(0.7, 0.7, 4.4, k.m.metal, 4.8, 0.12, -1, 16); k.dome(0.7, k.m.metal, 4.8, 4.5, -1);
  }],
  // ---------- Culture & faith ----------
  museum: ['Classical museum', 'Culture & faith', 'mid', (k) => {
    const st = k.m.stone;
    k.box(5, 0.3, 2.6, st); k.box(4.7, 0.3, 2.4, st, 0, 0.3); k.box(4.4, 0.3, 2.2, st, 0, 0.6);
    for (let i = 0; i < 6; i++) k.cyl(0.17, 0.19, 2.2, st, -1.8 + i * 0.72, 0.9, 0.8, 24);
    k.box(3.9, 2.2, 1.2, k.m.sand, 0, 0.9, -0.3); k.box(4.6, 0.35, 2.1, st, 0, 3.1);
    k.extrude([[-2.3, 0], [2.3, 0], [0, 0.8]], 2, st, 0, 3.45, 0);
  }],
  gallery: ['Modern gallery', 'Culture & faith', 'low', (k) => {
    k.ground(10, 7);
    k.box(5, 2, 4, k.m.white, -1.5, 0.12); k.box(5, 1.8, 3.4, k.m.concrete, 1, 2.1, 0.3, 0.2); k.box(3.6, 1.4, 2.6, k.accent, -0.6, 3.9, -0.2, -0.15);
    k.box(2, 1.6, 0.05, k.m.clear, -2, 0.2, 2.03);
  }],
  church: ['Church with spire', 'Culture & faith', 'mid', (k) => {
    k.ground(10, 6, k.m.grass);
    k.box(6, 3, 3.4, k.m.stone, 0.8, 0.12); k.extrude([[-1.9, 0], [1.9, 0], [0, 2]], 6, k.m.roof, 0.8, 3.1, 0, Math.PI / 2);
    k.box(2, 5.2, 2, k.m.stone, -3, 0.12); k.pyramid(2, 4.6, k.m.roof, -3, 5.3); k.cyl(0.04, 0.04, 0.8, k.m.gold, -3, 9.9, 0, 6);
  }],
  cathedral: ['Gothic cathedral', 'Culture & faith', 'mid', (k) => {
    k.ground(14, 8, k.m.stone);
    k.box(10, 5, 4.4, k.arcade('#d9cbb3', 10, 2), 1, 0.12); k.extrude([[-2.4, 0], [2.4, 0], [0, 2.4]], 10, k.m.roof, 1, 5.1, 0, Math.PI / 2);
    for (const z of [-1.5, 1.5]) { k.box(2.4, 9, 2.4, k.m.sand, -5, 0.12, z); k.pyramid(2.4, 3.6, k.m.roof, -5, 9.1, z); }
    k.cyl(0.9, 0.9, 0.12, k.m.warm, -5.8, 5, 0, 24).rotation.z = Math.PI / 2;
  }],
  mosque: ['Domed mosque', 'Culture & faith', 'mid', (k) => {
    k.ground(12, 10, k.m.stone);
    k.box(7, 3, 7, k.m.white, 0, 0.12); k.cyl(2.6, 2.6, 0.8, k.m.white, 0, 3.1, 0, 32); k.dome(2.6, k.accent === k.m.stone ? k.m.copper : k.accent, 0, 3.9, 0, 0.5, 1.1);
    for (const [x, z] of [[-4.6, -4.6], [4.6, 4.6]]) { k.cyl(0.3, 0.35, 9, k.m.white, x, 0.12, z, 12); k.cone(0.35, 1.6, k.m.copper, x, 9.1, z, 12); }
  }],
  temple: ['Pagoda temple', 'Culture & faith', 'mid', (k) => {
    k.ground(9, 9, k.m.stone);
    const n = 3 + Math.floor(k.r() * 3);
    for (let i = 0; i < n; i++) { const w = 3.6 - i * 0.5, y = 0.12 + i * 2.2; k.box(w, 1.6, w, i ? k.m.wood : k.m.red, 0, y); k.cone(w * 1.1, 0.7, k.m.roof, 0, y + 1.6, 0, 4, Math.PI / 4); }
    k.cyl(0.06, 0.1, 2, k.m.gold, 0, 0.12 + n * 2.2, 0, 6);
  }],
  library: ['Library', 'Culture & faith', 'low', (k) => {
    k.ground(12, 7);
    k.box(10, 3.2, 5, k.win(12, 3, '#e7e0d0', '#3a4650', 0.2), 0, 0.12);
    k.cyl(1.6, 1.6, 1, k.m.stone, 0, 3.3, 0, 24); k.dome(1.7, k.m.copper, 0, 4.3, 0);
    for (let i = 0; i < 4; i++) k.cyl(0.2, 0.22, 3.2, k.m.white, -1.5 + i, 0.12, 2.7, 12);
  }],
  // ---------- Civic & transport ----------
  cityhall: ['City hall with clock', 'Civic & transport', 'mid', (k) => {
    k.ground(12, 7);
    k.box(10, 3.4, 4.4, k.win(14, 3, '#d9cbb3', '#3a4650', 0.15), 0, 0.12);
    k.box(2.2, 8, 2.2, k.m.sand, 0, 0.12); k.cyl(0.7, 0.7, 0.1, k.m.white, 0, 6.6, 1.15, 24).rotation.x = Math.PI / 2; k.pyramid(2.4, 2.4, k.accent === k.m.stone ? k.m.copper : k.accent, 0, 8.1);
  }],
  school: ['School', 'Civic & transport', 'low', (k) => {
    k.ground(12, 9, k.m.grass);
    k.box(9, 2.6, 3, k.win(12, 2, '#c9a46a', '#3a4650', 0.15), 0, 0.12, -1.5); k.box(3, 2.6, 6, k.win(4, 2, '#c9a46a', '#3a4650', 0.15), -3, 0.12, 1);
    k.cyl(0.05, 0.05, 4, k.m.metal, 3, 0.12, 2.5, 6); k.box(1.2, 0.7, 0.05, k.accent, 3.6, 3.2, 2.5);
  }],
  terminal: ['Airport terminal', 'Civic & transport', 'low', (k) => {
    k.ground(18, 10, k.m.concrete);
    k.box(14, 2.4, 5, k.m.clear, 0, 0.12);
    k.tube([[-8, 2.2, 0], [-4, 3.6, 0], [0, 3, 0], [4, 3.8, 0], [8, 2.2, 0]], 0.18, k.m.white);
    k.box(15, 0.25, 6, k.m.white, 0, 2.6); k.cyl(0.4, 0.6, 6, k.m.white, 6.5, 0.12, -3.6, 12); k.cyl(1, 1, 1, k.m.darkglass, 6.5, 6.1, -3.6, 16);
  }],
  station: ['Railway station', 'Civic & transport', 'low', (k) => {
    k.ground(14, 8);
    k.box(12, 3.2, 1.6, k.m.sand, 0, 0.12, 3);
    const shed = k.add(new k.Cyl(3, 3, 10, 32, 1, true, -Math.PI / 2, Math.PI), k.m.clear, 0, 0.6, -0.6); shed.rotation.z = Math.PI / 2;
    k.box(1.6, 5.4, 1.6, k.m.sand, 5.2, 0.12, 3); k.cyl(0.5, 0.5, 0.1, k.m.white, 5.2, 4.6, 3.85, 20).rotation.x = Math.PI / 2;
  }],
  lighthouse: ['Lighthouse', 'Civic & transport', 'tall', (k) => {
    k.lathe([[5, 0], [4, 0.6], [2.4, 1]], k.m.stone, 0, 0, 0, 24);
    for (let i = 0; i < 5; i++) k.cyl(1.1 - i * 0.12, 1.2 - i * 0.12, 2, i % 2 ? k.m.white : k.accent === k.m.stone ? k.m.red : k.accent, 0, 1 + i * 2, 0, 24);
    k.cyl(0.8, 0.8, 1, k.m.warm, 0, 11, 0, 16); k.cone(0.9, 1, k.m.dark, 0, 12, 0, 16);
  }],
  bridge: ['Arch bridge', 'Civic & transport', 'low', (k) => {
    k.box(18, 0.12, 6, k.m.water, 0, 0);
    k.box(18, 0.4, 2, k.m.concrete, 0, 2);
    k.torus(6, 0.25, k.accent === k.m.stone ? k.m.metal : k.accent, 0, 0, 0, 0, Math.PI);
    for (let x = -4.5; x <= 4.5; x += 1.5) k.box(0.08, Math.max(0.1, Math.sqrt(36 - x * x) - 2.2), 0.08, k.m.metal, x, 2.4);
  }],
  port: ['Harbour cranes', 'Civic & transport', 'mid', (k) => {
    k.box(16, 0.12, 8, k.m.water, 0, 0, 2); k.ground(16, 4, k.m.concrete, 0.6);
    for (const x of [-4, 3]) { k.box(0.3, 7, 0.3, k.accent === k.m.stone ? k.m.orange : k.accent, x - 1, 0.6, -1); k.box(0.3, 7, 0.3, k.accent === k.m.stone ? k.m.orange : k.accent, x + 1, 0.6, -1); k.box(0.4, 0.4, 9, k.m.dark, x, 7.4, 1); }
    const cols = [k.m.red, k.m.blue, k.m.green, k.accent];
    for (let i = 0; i < 6; i++) k.box(1.8, 0.8, 0.8, cols[i % 4], -6 + i * 2.2, 0.6, -0.6 + (i % 2) * 0.9);
  }],
  observation: ['Observation tower', 'Civic & transport', 'tall', (k) => {
    k.ground(8, 8);
    k.cyl(0.6, 1.2, 20, k.m.concrete, 0, 0, 0, 16);
    k.cyl(2.4, 1.4, 1.6, k.m.darkglass, 0, 18, 0, 32); k.cyl(2.6, 2.6, 0.3, k.accent, 0, 19.6, 0, 32);
    k.cyl(0.08, 0.3, 4, k.m.metal, 0, 19.9, 0, 8);
  }],
  castle: ['Castle', 'Civic & transport', 'mid', (k) => {
    k.ground(12, 12, k.m.grass);
    k.box(7, 3, 7, k.m.stone, 0, 0.12);
    for (const [x, z] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) { k.cyl(1, 1, 5, k.m.stone, x, 0.12, z, 16); k.cone(1.2, 2.2, k.accent === k.m.stone ? k.m.blue : k.accent, x, 5.1, z, 16); }
    k.box(3, 6, 3, k.m.stone, 0, 0.12); k.pyramid(3.2, 2.6, k.accent === k.m.stone ? k.m.blue : k.accent, 0, 6.1);
  }],
  factory: ['Factory', 'Civic & transport', 'low', (k) => {
    k.ground(12, 8, k.m.concrete);
    k.box(9, 2.4, 5, k.m.redbrick, 0, 0.12);
    for (let i = 0; i < 4; i++) k.extrude([[0, 0], [2.2, 0], [0, 1.2]], 5, k.m.roof, -4.5 + i * 2.25, 2.5, 0);
    for (const x of [3.4, 4.6]) k.cyl(0.4, 0.5, 6, k.m.redbrick, x, 0.12, -1.6, 16);
  }],
  warehouse: ['Warehouse loft', 'Civic & transport', 'low', (k) => {
    k.ground(10, 7, k.m.concrete);
    k.box(8, 4, 5, k.win(8, 3, '#8a4a36', '#2a3138', 0.3), 0, 0.12); k.box(8.1, 0.4, 5.1, k.m.dark, 0, 4.1);
    k.cyl(0.8, 0.8, 1.6, k.m.wood, 2.6, 4.5, -1, 12); k.cone(0.9, 0.6, k.m.wood, 2.6, 6.1, -1, 12);
    k.box(2.4, 2, 0.05, k.accent, -2, 0.12, 2.53);
  }],
  // ---------- Outdoors ----------
  park: ['Park', 'Outdoors', 'low', (k) => {
    k.ground(12, 12, k.m.grass);
    k.box(12, 0.02, 1.2, k.m.sand, 0, 0.12); k.box(1.2, 0.02, 12, k.m.sand, 0, 0.12);
    for (let i = 0; i < 12; i++) { const x = k.range(-5.5, 5.5), z = k.range(-5.5, 5.5); if (Math.abs(x) > 1 && Math.abs(z) > 1) k.tree(x, z, k.range(0.9, 1.6)); }
    k.cyl(1.2, 1.2, 0.4, k.m.stone, 0, 0.12, 0, 24); k.cyl(1, 1, 0.1, k.m.water, 0, 0.5, 0, 24);
  }],
  beach: ['Beach club', 'Outdoors', 'low', (k) => {
    k.box(14, 0.12, 6, k.m.water, 0, 0, -4); k.ground(14, 6, k.m.sand);
    for (let i = 0; i < 5; i++) { const x = -5 + i * 2.5; k.cyl(0.04, 0.04, 1.8, k.m.white, x, 0.12, 1, 6); k.cone(1, 0.4, i % 2 ? k.accent : k.m.white, x, 1.8, 1, 12); }
    k.box(4, 1.8, 2, k.m.wood, 3.5, 0.12, -1.4);
  }],
  campsite: ['Campsite', 'Outdoors', 'low', (k) => {
    k.ground(12, 10, k.m.grass);
    for (let i = 0; i < 4; i++) k.extrude([[-1, 0], [1, 0], [0, 1.4]], 2, i % 2 ? k.accent : k.m.orange, -4 + i * 2.6, 0.12, k.range(-2, 2), k.range(-0.5, 0.5));
    k.cone(0.4, 0.6, k.m.warm, 0, 0.12, 3, 8); k.tree(5, -3, 1.5); k.tree(-5, 3.5, 1.3);
  }],
  windmill: ['Windmill', 'Outdoors', 'mid', (k) => {
    k.ground(8, 8, k.m.grass);
    k.cyl(1.2, 2, 6, k.accent === k.m.stone ? k.m.dark : k.accent, 0, 0.12, 0, 8); k.cone(1.5, 1.6, k.m.roof, 0, 6.1, 0, 8);
    for (let i = 0; i < 4; i++) { const b = k.box(0.6, 4.5, 0.08, k.m.white, 0, 0, 1.7); b.geometry.translate(0, 2.25 - b.position.y, 0); b.position.set(0, 6.3, 1.7); b.rotation.z = i * Math.PI / 2 + 0.3; }
  }],
  vineyard: ['Winery', 'Outdoors', 'low', (k) => {
    k.ground(14, 10, k.m.grass);
    for (let i = 0; i < 6; i++) k.box(10, 0.5, 0.35, k.m.green, 1, 0.12, -4 + i * 1.2);
    k.box(4, 2.2, 3, k.m.stone, -4, 0.12, 3); k.extrude([[-2.2, 0], [2.2, 0], [0, 1.2]], 3.2, k.m.tile, -4, 2.3, 3);
  }],
};
