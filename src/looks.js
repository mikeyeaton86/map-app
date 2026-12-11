// Style looks: one tap sets the globe, backdrop, cards, routes, type AND the 3D buildings to one
// matching scheme. Buildings are recoloured from their own shading between a dark and a light
// colour (tint.a → tint.b), so a Chess look turns every building into black-and-white pieces.
// Everything stays editable afterwards. Colours and building tints are Pro.

export const LOOKS = [
  {
    key: 'plaster', name: 'Plaster', note: 'The Terrafold default',
    mode: 'light', terrain: 'relief', finish: 'paper', cardColour: null, outline: { gradient: false, a: null, b: null },
    custom: {}, tint: null,
  },
  {
    key: 'chess', name: 'Chess', note: 'Black and white, buildings too',
    mode: 'dark', terrain: 'relief', finish: 'ink', cardColour: null, outline: { gradient: false, a: '#FFFFFF', b: null },
    custom: { bg: '#1A1A1A', bg2: '#000000', ink: '#F5F5F5', accent: '#9C9C9C', card: '#101010', land: '#F2F2F2', sea: '#151515', display: 'gloock', body: 'inter' },
    tint: { a: '#161616', b: '#F4F4F4' },
  },
  {
    key: 'marble', name: 'Marble', note: 'White stone on soft grey',
    mode: 'light', terrain: 'relief', finish: 'card', cardColour: null, outline: { gradient: false, a: '#2B2B2B', b: null },
    custom: { bg: '#F3F3F1', bg2: '#DCDCD8', ink: '#141414', accent: '#141414', card: '#FFFFFF', land: '#FFFFFF', sea: '#C9CBCC', display: 'italiana', body: 'manrope' },
    tint: { a: '#9C9C98', b: '#FFFFFF' },
  },
  {
    key: 'blueprint', name: 'Blueprint', note: 'Architect lines on navy',
    mode: 'dark', terrain: 'outline', finish: 'ink', cardColour: null, outline: { gradient: false, a: '#CFE3FF', b: null },
    custom: { bg: '#123461', bg2: '#081A33', ink: '#EAF2FF', accent: '#8EC1FF', card: '#0E2747', land: '#1A4677', sea: '#0F2D55', display: 'grotesk', body: 'inter' },
    tint: { a: '#123461', b: '#D6E7FF' },
  },
  {
    key: 'gilded', name: 'Gilded', note: 'Gold leaf on black',
    mode: 'dark', terrain: 'relief', finish: 'ink', cardColour: null, outline: { gradient: true, a: '#E8C27A', b: '#FFF3D6' },
    custom: { bg: '#1B1814', bg2: '#060504', ink: '#F3ECDD', accent: '#D9B25F', card: '#1A1714', land: '#D2AE5E', sea: '#0E0C0A', display: 'cormorant', body: 'jost' },
    tint: { a: '#4A3612', b: '#F4D98F' },
  },
  {
    key: 'clay', name: 'Clay', note: 'Terracotta and sand',
    mode: 'light', terrain: 'flat', finish: 'paper', cardColour: null, outline: { gradient: false, a: null, b: null },
    custom: { bg: '#F4EFE6', bg2: '#E4D6C0', ink: '#1F2420', accent: '#A9573A', card: '#FBF6EC', land: '#EBD9C0', sea: '#9FB3AE', display: 'fraunces', body: 'inter' },
    tint: { a: '#8A4329', b: '#F3D6BC' },
  },
  {
    key: 'candy', name: 'Candy', note: 'Pastel pinks and sky blue',
    mode: 'light', terrain: 'flat', finish: 'tint', cardColour: { a: '#FFFFFF', b: '#FAD3E2' }, outline: { gradient: false, a: null, b: null },
    custom: { bg: '#FDF0F5', bg2: '#E6E2FA', ink: '#3A2E4D', accent: '#FF6F9F', card: '#FFFFFF', land: '#FFFFFF', sea: '#C7E2F6', display: 'youngserif', body: 'dmsans' },
    tint: { a: '#F08DB0', b: '#FFF6F9' },
  },
];
export const LOOK_MAP = Object.fromEntries(LOOKS.map((l) => [l.key, l]));

/** A small round swatch: the globe's land and sea, the backdrop around it, and a building in its tint. */
export function lookSwatch(l) {
  const c = l.custom, land = c.land || '#FFFFFF', sea = c.sea || '#C9D7DF', bg = c.bg || '#EFEBE4';
  const ta = l.tint?.a || '#B9B2A6', tb = l.tint?.b || '#FFFFFF';
  return `<span class="lk-sw" style="--lk-bg:${bg};--lk-land:${land};--lk-sea:${sea};--lk-a:${ta};--lk-b:${tb}"><i></i><b></b></span>`;
}
