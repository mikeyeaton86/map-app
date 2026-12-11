import { PRESETS } from '/home/user/map-app/src/data.js';
const out = [];
for (const [k, p] of Object.entries(PRESETS)) for (const l of p.locations || []) out.push({ p: k, name: l.name, city: l.city, lat: l.lat, lon: l.lon });
console.log(JSON.stringify(out));
