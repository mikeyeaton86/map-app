// Third set of landmark miniatures, mostly for cities in the search list that had none.
// meta: [name, city, lat, lon, size class, builder(k)]

const PI = Math.PI;
const ring = (n, r, f) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; f(Math.cos(a) * r, Math.sin(a) * r, a, i); } };

export const LANDMARKS3 = {
  gatewayindia: ['Gateway of India', 'Mumbai', 18.9220, 72.8347, 'mid', (k) => {
    k.ground(12, 8, k.m.water);
    k.box(9, 1, 5, k.m.sand, 0, 0.12);
    const pts = [[-4, 0], [-1.3, 0], [-1.3, 3.6]]; for (let i = 1; i < 12; i++) { const a = PI - (i / 12) * PI; pts.push([Math.cos(a) * 1.3, 3.6 + Math.sin(a) * 1.3]); } pts.push([1.3, 3.6], [1.3, 0], [4, 0], [4, 6.2], [-4, 6.2]);
    k.extrude(pts, 3, k.m.sand, 0, 1.12, 0);
    for (const x of [-3.3, 3.3]) { k.cyl(0.55, 0.55, 1.6, k.m.sand, x, 7.32, 0, 12); k.dome(0.6, k.m.sand, x, 8.9, 0, 0.5, 1.2); }
    k.box(4, 0.8, 2.6, k.m.sand, 0, 7.32);
  }],
  osakacastle: ['Osaka Castle', 'Osaka', 34.6873, 135.5262, 'mid', (k) => {
    k.ground(12, 12, k.m.green);
    k.box(10, 2.4, 10, k.m.concrete, 0, 0.12);
    for (let i = 0; i < 5; i++) { const w = 7 - i * 1.2; k.box(w, 1.3, w * 0.8, k.m.white, 0, 2.52 + i * 1.7); k.extrude([[-w / 2 - 0.6, 0], [w / 2 + 0.6, 0], [w / 2 - 0.1, 0.45], [-w / 2 + 0.1, 0.45]], w * 0.8 + 1, k.m.copper, 0, 3.82 + i * 1.7, 0); }
    for (const x of [-0.8, 0.8]) k.cone(0.2, 0.6, k.m.gold, x, 11.4, 0, 6);
  }],
  tablemountain: ['Table Mountain cableway', 'Cape Town', -33.9628, 18.4098, 'mid', (k) => {
    k.ground(16, 8, k.m.green);
    k.extrude([[-8, 0], [8, 0], [6, 5], [-5.5, 5.3]], 6, k.m.concrete, 0, 0.12, 0);
    k.tube([[-7, 1, 3.2], [0, 3.4, 3.4], [5.4, 5.4, 3.2]], 0.04, k.m.dark);
    k.cyl(0.5, 0.5, 0.6, k.m.red, -1, 2.4, 3.4, 12);
  }],
  christchurchmiami: ['Art deco hotels, Ocean Drive', 'Miami', 25.7810, -80.1300, 'mid', (k) => {
    k.ground(16, 8, k.m.sand);
    const cols = ['#f4c7c3', '#bfe3df', '#f7e3a8', '#d7c7f0'];
    for (let i = 0; i < 4; i++) { const x = -5.4 + i * 3.6, h = 4 + (i % 2) * 1.4; k.box(3.2, h, 3.6, k.win(4, 4, cols[i], '#2f4a5a', 0.1), x, 0.12, -1.6); k.box(0.5, h + 1.6, 0.6, k.m.white, x, 0.12, 0.3); k.box(3.4, 0.25, 3.8, k.m.white, x, h + 0.12, -1.6); }
    for (const x of [-6, -2, 2, 6]) { k.cyl(0.08, 0.12, 3.2, k.m.wood, x, 0.12, 3, 6); k.cone(1, 0.5, k.m.green, x, 3.3, 3, 8); }
  }],
  pyramidmuseum: ['Elbphilharmonie', 'Hamburg', 53.5413, 9.9841, 'mid', (k) => {
    k.ground(12, 8, k.m.water);
    k.box(9, 4.5, 5, k.win(16, 6, '#8a4a36', '#2f3a40', 0.05), 0, 0.12);
    const wave = [[-4.5, 0], [4.5, 0], [4.5, 2.6]]; for (let i = 0; i <= 12; i++) { const t = i / 12; wave.push([4.5 - t * 9, 2.6 + Math.sin(t * PI * 2) * 0.9 + t * 0.6]); }
    k.extrude(wave, 5, k.win(20, 6, '#dfe8ec', '#7c95a2', 0.1), 0, 4.62, 0);
  }],
  europaturm: ['Commerzbank Tower', 'Frankfurt', 50.1109, 8.6740, 'tall', (k) => {
    k.ground(9, 9);
    k.extrude([[-3, -1.7], [3, -1.7], [0, 3.4]], 22, k.win(12, 50, '#c5ced4', '#486070', 0.05), 0, 11.12, 0).rotation.x = PI / 2;
    k.cyl(0.05, 0.12, 4, k.m.metal, 0, 22.1, 0, 6);
    k.box(3, 14, 3, k.win(6, 30, '#2f3e4a', '#5a7080', 0.05), 4, 0.12, 2);
  }],
  armadillo: ['SEC Armadillo', 'Glasgow', 55.8607, -4.2872, 'low', (k) => {
    k.ground(14, 9, k.m.water);
    for (let i = 0; i < 6; i++) { const s = 1 - i * 0.12; const sh = k.dome(5 * s, k.m.metal, -1.6 + i * 0.9, 0.12, 0, 0.5, 1.1); sh.scale.z = 0.6; }
    k.box(8, 1.6, 3.6, k.m.clear, -1, 0.12, 0.8);
  }],
  halifaxclock: ['Halifax Town Clock', 'Halifax', 44.6475, -63.5800, 'mid', (k) => {
    k.ground(9, 9, k.m.grass);
    k.box(6, 3, 4.4, k.m.white, 0, 0.12); k.extrude([[-2.4, 0], [2.4, 0], [0, 1.4]], 6, k.m.roof, 0, 3.12, 0, PI / 2);
    k.box(2.2, 1.6, 2.2, k.m.white, 0, 4.12); for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.cyl(0.6, 0.6, 0.06, k.m.white, Math.sin(a) * 1.13, 4.9, Math.cos(a) * 1.13, 24).rotation.set(PI / 2, 0, a); }
    k.cyl(0.9, 0.9, 1.4, k.m.white, 0, 5.72, 0, 8); k.dome(0.95, k.m.copper, 0, 7.12, 0, 0.5, 1.1); k.cyl(0.03, 0.03, 1, k.m.gold, 0, 8, 0, 6);
  }],
  aloha: ['Aloha Tower', 'Honolulu', 21.3069, -157.8662, 'tall', (k) => {
    k.ground(9, 7, k.m.water);
    k.box(3, 12, 3, k.win(3, 14, '#efe9de', '#33414c', 0.1), 0, 0.12);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.cyl(0.9, 0.9, 0.06, k.m.white, Math.sin(a) * 1.53, 10.5, Math.cos(a) * 1.53, 24).rotation.set(PI / 2, 0, a); }
    k.box(3.6, 0.3, 3.6, k.m.white, 0, 12.1); k.pyramid(2.6, 2.4, k.m.tile, 0, 12.4); k.cyl(0.03, 0.03, 2, k.m.metal, 0, 14.8, 0, 6);
    for (const x of [-3, 3]) { k.cyl(0.08, 0.12, 3, k.m.wood, x, 0.12, 2.6, 6); k.cone(1, 0.5, k.m.green, x, 3.1, 2.6, 8); }
  }],
  gasworks: ['Williams Tower', 'Houston', 29.7398, -95.4614, 'tall', (k) => {
    k.ground(9, 9);
    k.box(4.4, 22, 4.4, k.win(8, 50, '#7f8f9a', '#3d4f5c', 0.05), 0, 0.12); k.pyramid(3, 1.4, k.m.metal, 0, 22.1);
    k.cyl(0.6, 0.6, 1.2, k.m.clear, 0, 23.5, 0, 12);
  }],
  monas: ['National Monument (Monas)', 'Jakarta', -6.1754, 106.8272, 'tall', (k) => {
    k.ground(12, 12, k.m.grass);
    k.box(9, 1.6, 9, k.m.white, 0, 0.12); k.extrude([[-3.5, 0], [3.5, 0], [1.4, 1.8], [-1.4, 1.8]], 3, k.m.white, 0, 1.72, 0);
    k.prism(0.5, 1.2, 15, k.m.white, 0, 1.72); k.cyl(1.1, 0.6, 1, k.m.white, 0, 16.7, 0, 16);
    k.lathe([[0, 0], [0.6, 0], [0.5, 1], [0.2, 2], [0, 2.4]], k.m.gold, 0, 17.7, 0, 16);
  }],
  hillbrow: ['Hillbrow Tower', 'Johannesburg', -26.1914, 28.0499, 'tall', (k) => {
    k.ground(8, 8);
    k.cyl(1, 1.2, 18, k.m.concrete, 0, 0.12, 0, 24);
    k.cyl(2.2, 1.6, 2.6, k.m.concrete, 0, 18, 0, 24); k.cyl(2.25, 2.25, 0.7, k.m.darkglass, 0, 19.3, 0, 24);
    k.cyl(0.6, 0.8, 2.6, k.m.red, 0, 20.6, 0, 16); k.cyl(0.2, 0.4, 4, k.m.white, 0, 23.2, 0, 8);
  }],
  plazamayor: ['Plaza Mayor cathedral', 'Lima', -12.0464, -77.0300, 'mid', (k) => {
    k.ground(12, 9);
    k.box(8, 4, 4, k.arcade('#e6d7b0', 6, 2), 0, 0.12);
    for (const x of [-4.4, 4.4]) { k.box(2, 8, 2, k.m.sand, x, 0.12); k.cyl(0.8, 0.8, 1.4, k.arcade('#e6d7b0', 4, 1), x, 8.12, 0, 8); k.dome(0.85, k.m.sand, x, 9.52, 0, 0.5, 1.4); }
    k.extrude([[-4, 0], [4, 0], [0, 1.6]], 4, k.m.sand, 0, 4.12, 0);
  }],
  fourviere: ['Basilica of Notre-Dame de Fourvière', 'Lyon', 45.7623, 4.8225, 'mid', (k) => {
    k.ground(12, 9, k.m.green);
    k.box(8, 5, 4.6, k.arcade('#f0ebe0', 6, 2), 0, 0.12); k.extrude([[-2.3, 0], [2.3, 0], [0, 1.6]], 8, k.m.roof, 0, 5.12, 0, PI / 2);
    for (const [x, z] of [[-4, 2.3], [4, 2.3], [-4, -2.3], [4, -2.3]]) { const t = k.box(1.2, 7.4, 1.2, k.m.white, x, 0.12, z, PI / 4); k.box(1.6, 0.4, 1.6, k.m.white, x, 7.52, z); }
    k.box(1, 1.6, 1, k.m.white, -1, 6.72, 0); k.sphere(0.35, k.m.gold, -1, 8.7, 0, 12);
  }],
  beetham: ['Beetham Tower', 'Manchester', 53.4757, -2.2547, 'tall', (k) => {
    k.ground(8, 8);
    k.box(2.6, 20, 5, k.win(6, 50, '#c4ced6', '#53697a', 0.05), 0, 0.12); k.box(2.6, 1.4, 6.4, k.m.clear, 0, 13, 0.7);
    k.box(0.3, 2.8, 5.4, k.m.metal, -1.4, 20.1);
  }],
  koutoubia: ['Koutoubia Mosque', 'Marrakesh', 31.6237, -7.9937, 'tall', (k) => {
    k.ground(12, 9, k.m.sand);
    k.box(9, 3, 6, k.m.tile, -1, 0.12); k.extrude([[-3.2, 0], [3.2, 0], [0, 1.2]], 9, k.m.green, -1, 3.12, 0, PI / 2);
    k.box(2.6, 15, 2.6, k.arcade('#c58a5a', 2, 7), 4.5, 0.12); k.box(3, 0.5, 3, k.m.tile, 4.5, 15.1);
    k.box(1.2, 2.2, 1.2, k.m.tile, 4.5, 15.6); k.dome(0.6, k.m.green, 4.5, 17.8, 0, 0.5, 1.2);
    for (let i = 0; i < 3; i++) k.sphere(0.25 - i * 0.05, k.m.gold, 4.5, 18.7 + i * 0.5, 0, 12);
  }],
  foshay: ['Foshay Tower', 'Minneapolis', 44.9750, -93.2723, 'tall', (k) => {
    k.ground(8, 8);
    k.box(6, 2, 6, k.m.stone, 0, 0.12); k.prism(1.2, 2, 16, k.win(6, 30, '#d9cfbd', '#4a5560', 0.08), 0, 2.12);
    k.prism(0.4, 1.2, 3, k.m.stone, 0, 18.1); k.cyl(0.04, 0.1, 2, k.m.metal, 0, 21.1, 0, 6);
  }],
  batman: ['AT&T "Batman" Building', 'Nashville', 36.1627, -86.7782, 'tall', (k) => {
    k.ground(9, 7);
    k.box(7, 14, 4, k.win(12, 30, '#a7b4bd', '#3e5262', 0.05), 0, 0.12); k.extrude([[-3.5, 0], [3.5, 0], [0, 3]], 4, k.m.darkglass, 0, 14.12, 0);
    for (const x of [-2.6, 2.6]) k.prism(0.2, 0.4, 5, k.m.dark, x, 14.1, 0);
  }],
  stlouiscathedral: ['St. Louis Cathedral', 'New Orleans', 29.9579, -90.0637, 'mid', (k) => {
    k.ground(12, 9, k.m.green);
    k.box(7, 5, 5, k.arcade('#f4f1ea', 5, 2), 0, 0.12);
    for (const x of [-3.2, 0, 3.2]) { const h = x ? 7.6 : 9; k.box(1.6, h, 1.6, k.m.white, x, 0.12, 2); k.cone(0.9, x ? 3 : 4, k.m.dark, x, h + 0.12, 2, 6); }
    for (let i = 0; i < 6; i++) k.cyl(0.04, 0.04, 2, k.m.metal, -5 + i * 2, 0.12, 4, 6);
  }],
  perthbell: ['Bell Tower', 'Perth', -31.9588, 115.8580, 'tall', (k) => {
    k.ground(9, 9, k.m.water);
    k.cyl(1.6, 2.6, 2, k.m.concrete, 0, 0.12, 0, 24);
    for (const s of [-1, 1]) k.extrude([[-0.4, 0], [0.4, 0], [0.1, 15], [-0.9, 13]], 1.2, k.m.clear, s * 1.3, 2.12, 0, 0).scale.x = s;
    k.cyl(1.1, 1.1, 5, k.m.clear, 0, 4, 0, 24); k.cone(0.4, 4, k.m.metal, 0, 14, 0, 8);
  }],
  portlandsign: ['White Stag sign', 'Portland', 45.5240, -122.6710, 'mid', (k) => {
    k.ground(12, 6, k.m.water);
    k.box(10, 4, 3, k.win(10, 4, '#9b4a36', '#2f3a40', 0.1), 0, 0.12);
    k.box(9, 2.6, 0.3, k.m.white, 0, 4.12, 0.2); k.box(8.4, 0.6, 0.32, k.m.red, 0, 4.4, 0.21);
    k.extrude([[-3, 0], [-2, 0], [-2.5, 1.2]], 0.32, k.m.green, -2.5, 6.72, 0.2);
  }],
  coronado: ['Hotel del Coronado', 'San Diego', 32.6809, -117.1784, 'mid', (k) => {
    k.ground(14, 9, k.m.sand);
    k.box(12, 3.6, 4.4, k.win(18, 4, '#f4f1ea', '#33414c', 0.15), 0, 0.12); k.extrude([[-2.4, 0], [2.4, 0], [0, 1.8]], 12, k.m.red, 0, 3.72, 0, PI / 2);
    k.cyl(1.8, 1.8, 4.6, k.win(10, 4, '#f4f1ea', '#33414c', 0.15), 3.5, 0.12, 1.5, 8); k.cone(2.2, 3.6, k.m.red, 3.5, 4.72, 1.5, 8);
    for (const x of [-4, -1]) k.cone(0.7, 2, k.m.red, x, 4.5, 2.2, 4);
  }],
  costanera: ['Gran Torre Costanera', 'Santiago', -33.4172, -70.6064, 'tall', (k) => {
    k.ground(9, 9);
    k.cyl(1.6, 2.6, 26, k.win(10, 60, '#c9d6dd', '#5f7d8f', 0.04), 0, 0.12, 0, 4).rotation.y = PI / 4;
    k.cyl(1.7, 1.6, 2.4, k.lattice('#cfd8dc'), 0, 26, 0, 4, true).rotation.y = PI / 4;
  }],
  masp: ['MASP (São Paulo Museum of Art)', 'São Paulo', -23.5614, -46.6559, 'low', (k) => {
    k.ground(16, 8, k.m.concrete);
    for (const x of [-6.5, 6.5]) k.box(1.2, 5, 1.2, k.m.red, x, 0.12, 0);
    k.box(14.2, 0.8, 1.4, k.m.red, 0, 5.12, 0);
    k.box(13, 2.6, 4.6, k.m.darkglass, 0, 2.4, 0);
    k.box(10, 0.1, 4.6, k.m.concrete, 0, 0.12, 0);
  }],
  azrieli: ['Azrieli Center', 'Tel Aviv', 32.0743, 34.7922, 'tall', (k) => {
    k.ground(12, 10);
    k.box(10, 3, 7, k.m.concrete, 0, 0.12);
    k.cyl(1.8, 1.8, 18, k.win(14, 40, '#cbd3d8', '#58707e', 0.04), -3, 3.12, 0, 32);
    k.cyl(1.8, 1.8, 16, k.win(14, 36, '#cbd3d8', '#58707e', 0.04), 0.5, 3.12, -1, 3);
    k.box(3.2, 15, 3.2, k.win(8, 34, '#cbd3d8', '#58707e', 0.04), 3.6, 3.12, 1.2);
  }],
  harbourctr: ['Canada Place', 'Vancouver', 49.2888, -123.1111, 'low', (k) => {
    k.ground(16, 9, k.m.water);
    k.box(13, 2, 5, k.win(20, 2, '#e8e4dc', '#4a5d6a', 0.1), 0, 0.12);
    for (let i = 0; i < 5; i++) { const x = -5 + i * 2.5; k.cone(1.2, 3, k.m.white, x, 2.12, 0, 4); for (const z of [-1.8, 1.8]) k.cyl(0.03, 0.03, 3, k.m.metal, x, 2.12, z, 6); }
  }],
  cmhr: ['Canadian Museum for Human Rights', 'Winnipeg', 49.8906, -97.1350, 'tall', (k) => {
    k.ground(14, 10, k.m.grass);
    k.extrude([[-6, 0], [6, 0], [4, 4], [-5, 3]], 6, k.m.stone, 0, 0.12, 0);
    const g = k.sphere(3, k.m.clear, 1, 5, 0, 24); g.scale.set(1.2, 0.9, 1);
    k.cyl(0.4, 0.9, 12, k.m.clear, -1, 3, 0, 12);
  }],
  sunsphere: ['Westin Peachtree Plaza', 'Atlanta', 33.7590, -84.3880, 'tall', (k) => {
    k.ground(8, 8);
    k.cyl(1.8, 1.8, 22, k.win(18, 50, '#5d7b8a', '#3d5361', 0.06), 0, 0.12, 0, 32);
    k.cyl(1.9, 1.9, 0.4, k.m.metal, 0, 22.1, 0, 32);
  }],
  texascapitol: ['Texas State Capitol', 'Austin', 30.2747, -97.7404, 'mid', (k) => {
    k.ground(14, 10, k.m.grass);
    k.box(12, 3.6, 6, k.win(18, 4, '#d8b8a0', '#33414c', 0.1), 0, 0.12);
    k.cyl(1.7, 1.7, 2.6, k.arcade('#d8b8a0', 12, 1), 0, 3.72, 0, 24); k.dome(1.8, k.m.sand, 0, 6.3, 0, 0.5, 1.4);
    k.cyl(0.4, 0.4, 0.9, k.m.sand, 0, 8.8, 0, 12); k.sphere(0.25, k.m.gold, 0, 9.9, 0, 12);
  }],
  reunion: ['Reunion Tower', 'Dallas', 32.7755, -96.8089, 'tall', (k) => {
    k.ground(8, 8);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.cyl(0.4, 0.4, 16, k.m.concrete, Math.sin(a) * 0.8, 0.12, Math.cos(a) * 0.8, 12); }
    k.cyl(0.9, 0.9, 1, k.m.concrete, 0, 16, 0, 16);
    k.sphere(2.4, k.lattice('#d7e3ea'), 0, 18.6, 0, 24); k.cyl(2.3, 2.3, 0.5, k.m.darkglass, 0, 17.2, 0, 24);
  }],
  denverairport: ['Denver Airport tent roof', 'Denver', 39.8561, -104.6737, 'low', (k) => {
    k.ground(16, 9, k.m.concrete);
    k.box(14, 1.6, 6, k.m.clear, 0, 0.12);
    for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; k.cone(1.6, 2.6, k.m.white, x, 1.72, -1.2, 4); k.cone(1.6, 2.2, k.m.white, x, 1.72, 1.4, 4); }
  }],
  renaissance: ['Renaissance Center', 'Detroit', 42.3293, -83.0398, 'tall', (k) => {
    k.ground(12, 10, k.m.water);
    k.cyl(2, 2, 22, k.win(18, 50, '#5f7684', '#3b4c58', 0.06), 0, 0.12, 0, 32);
    for (const [x, z] of [[-3.4, -2.4], [3.4, -2.4], [-3.4, 2.4], [3.4, 2.4]]) k.cyl(1.3, 1.3, 15, k.win(12, 34, '#5f7684', '#3b4c58', 0.06), x, 0.12, z, 8);
  }],
  calgarytower: ['Calgary Tower', 'Calgary', 51.0443, -114.0631, 'tall', (k) => {
    k.ground(8, 8);
    k.cyl(1.1, 1.6, 17, k.m.concrete, 0, 0.12, 0, 24);
    k.cyl(2.4, 1.6, 1.4, k.m.darkglass, 0, 17, 0, 32); k.cyl(2.5, 2.4, 1, k.m.white, 0, 18.4, 0, 32);
    k.cyl(0.9, 0.9, 1, k.m.red, 0, 19.4, 0, 16); k.cyl(0.15, 0.3, 2, k.m.gold, 0, 20.4, 0, 8);
  }],
  muttart: ['Muttart Conservatory', 'Edmonton', 53.5357, -113.4802, 'low', (k) => {
    k.ground(14, 12, k.m.grass);
    for (const [x, z, s] of [[-3, -2.4, 1], [3, -2.4, 1], [-3, 2.4, 0.85], [3, 2.4, 0.85]]) k.pyramid(5 * s, 5 * s, k.m.clear, x, 0.12, z);
  }],
  lagosnat: ['National Theatre', 'Lagos', 6.4757, 3.3790, 'low', (k) => {
    k.ground(14, 14, k.m.grass);
    k.cyl(5.6, 5.8, 3, k.win(40, 3, '#efe9de', '#2f3a40', 0.1), 0, 0.12, 0, 48);
    k.cyl(5.9, 5.9, 0.4, k.m.white, 0, 3.12, 0, 48);
    k.cone(5.6, 1.6, k.m.green, 0, 3.52, 0, 48);
  }],
  bogotamonserrate: ['Monserrate sanctuary', 'Bogotá', 4.6058, -74.0560, 'mid', (k) => {
    k.ground(12, 10, k.m.green);
    k.extrude([[-6, 0], [6, 0], [3, 4], [-2, 4.4]], 9, k.m.green, 0, 0.12, 0);
    k.box(4, 2.4, 2.4, k.m.white, 0, 4.4); for (const x of [-1.4, 1.4]) { k.box(0.9, 3.6, 0.9, k.m.white, x, 4.4, 1.3); k.dome(0.45, k.m.red, x, 8, 1.3, 0.5, 1.3); }
  }],
  bitexco: ['Bitexco Financial Tower', 'Ho Chi Minh City', 10.7717, 106.7044, 'tall', (k) => {
    k.ground(9, 9);
    k.lathe([[0, 0], [2.4, 0], [2.6, 8], [2.2, 16], [1.2, 22], [0, 22.4]], k.win(14, 50, '#c9d6dd', '#5f7d8f', 0.04), 0, 0.12, 0, 32);
    k.cyl(2.4, 0.4, 0.5, k.m.metal, 2.2, 15, 0, 24).rotation.z = PI / 2;
  }],
  rizal: ['Manila Cathedral', 'Manila', 14.5916, 120.9735, 'mid', (k) => {
    k.ground(12, 9);
    k.box(8, 5, 4.6, k.arcade('#e1d8c4', 6, 2), 0, 0.12); k.extrude([[-2.3, 0], [2.3, 0], [0, 1.6]], 8, k.m.roof, 0, 5.12, 0, PI / 2);
    k.cyl(1.4, 1.4, 1.4, k.m.stone, 1.5, 5.12, 0, 16); k.dome(1.5, k.m.copper, 1.5, 6.52, 0, 0.5, 1.3);
    k.box(1.8, 8.6, 1.8, k.m.stone, -4.5, 0.12, 1.6); k.dome(0.9, k.m.copper, -4.5, 8.72, 1.6, 0.5, 1.3);
  }],
  brisbanestory: ['Story Bridge', 'Brisbane', -27.4636, 153.0353, 'mid', (k) => {
    k.ground(20, 5, k.m.water);
    for (const x of [-4, 4]) { k.box(1.2, 7, 2.8, k.m.iron, x, 0.12); }
    const t = []; for (let i = 0; i <= 16; i++) { const u = i / 16; t.push([-9 + u * 18, 2.6 + (Math.abs(u - 0.5) < 0.23 ? 4.4 - Math.abs(u - 0.5) * 6 : Math.max(0, 7 - Math.abs(u - 0.5) * 20)), 0]); }
    for (const z of [-1.2, 1.2]) k.tube(t.map(([x, y]) => [x, y, z]), 0.2, k.m.iron);
    k.box(19, 0.4, 2.6, k.m.iron, 0, 2.4);
  }],
  pigeon: ['Pigeon Rocks (Raouché)', 'Beirut', 33.8890, 35.4706, 'mid', (k) => {
    k.ground(12, 9, k.m.water);
    k.extrude([[-3, 0], [-1, 0], [-1, 3], [1, 3], [1, 0], [2.6, 0], [2.2, 6], [0.5, 7.4], [-2.6, 6.2]], 4, k.m.sand, -2, 0.12, 0);
    k.extrude([[-1, 0], [1.4, 0], [1, 3.6], [-0.6, 4]], 2.6, k.m.sand, 3.6, 0.12, 1);
  }],
  phoenixtower: ['Arizona Biltmore', 'Phoenix', 33.5151, -111.9615, 'low', (k) => {
    k.ground(14, 10, k.m.sand);
    k.extrude([[-7, 0], [7, 0], [5, 2.6], [2, 3.4], [0, 2.4], [-3, 4.2], [-6, 2]], 4, k.m.tile, 0, 0.12, -2.4);
    k.box(6, 2, 3, k.win(10, 2, '#e8dcc8', '#2f3a40', 0.2), 0, 0.12, 2.4);
    for (const x of [-5, 5]) { k.cyl(0.3, 0.35, 2.4, k.m.green, x, 0.12, 3, 8); k.cyl(0.18, 0.2, 1, k.m.green, x + 0.5, 1, 3, 8); }
  }],
};

export const CITY_LANDMARKS3 = {
  Mumbai: ['gatewayindia'], Osaka: ['osakacastle'], 'Cape Town': ['tablemountain'], Miami: ['christchurchmiami'], Hamburg: ['pyramidmuseum'],
  Frankfurt: ['europaturm'], Glasgow: ['armadillo'], Halifax: ['halifaxclock'], Honolulu: ['aloha'], Houston: ['gasworks'], Jakarta: ['monas'],
  Johannesburg: ['hillbrow'], Lima: ['plazamayor'], Lyon: ['fourviere'], Manchester: ['beetham'], Marrakesh: ['koutoubia'], Minneapolis: ['foshay'],
  Nashville: ['batman'], 'New Orleans': ['stlouiscathedral'], Perth: ['perthbell'], Portland: ['portlandsign'], 'San Diego': ['coronado'],
  Santiago: ['costanera'], 'São Paulo': ['masp'], 'Tel Aviv': ['azrieli'], Vancouver: ['harbourctr'], Winnipeg: ['cmhr'], Atlanta: ['sunsphere'],
  Austin: ['texascapitol'], Dallas: ['reunion'], Denver: ['denverairport'], Detroit: ['renaissance'], Calgary: ['calgarytower'], Edmonton: ['muttart'],
  Lagos: ['lagosnat'], Bogotá: ['bogotamonserrate'], 'Ho Chi Minh City': ['bitexco'], Manila: ['rizal'], Brisbane: ['brisbanestory'], Beirut: ['pigeon'],
  Phoenix: ['phoenixtower'],
};
