// Style looks: one tap sets the globe, backdrop, cards, routes, type AND the 3D buildings to one
// matching scheme. Buildings are recoloured from their own shading between a dark and a light
// colour (tint.a → tint.b), so a Chess look turns every building into black-and-white pieces.
// Everything stays editable afterwards. Colours and building tints are Pro.

// Every look has a light and a dark version (Mikey, 2026-12-11): the Light / Dark buttons switch between
// them, and picking a look keeps whichever mode is on.
const NO = { gradient: false, a: null, b: null };
export const LOOKS = [
  {
    key: 'plaster', name: 'Plaster', note: 'The Terrafold default', mode: 'light', terrain: 'relief',
    light: { finish: 'paper', cardColour: null, outline: NO, custom: {}, tint: null },
    dark: { finish: 'ink', cardColour: null, outline: NO,
      custom: { bg: '#24272C', bg2: '#0D0E11', ink: '#F2EFE9', accent: '#C9B79C', card: '#1E2126', land: '#6A6F77', sea: '#1A1D22' },
      tint: { a: '#2B2E34', b: '#D9D6CF' } },
  },
  {
    key: 'chess', name: 'Chess', note: 'Black and white, buildings too', mode: 'dark', terrain: 'relief',
    light: { finish: 'card', cardColour: null, outline: { gradient: false, a: '#111111', b: null },
      custom: { bg: '#F4F4F4', bg2: '#D6D6D6', ink: '#111111', accent: '#111111', card: '#FFFFFF', land: '#FFFFFF', sea: '#262626', display: 'gloock', body: 'inter' },
      tint: { a: '#161616', b: '#F4F4F4' } },
    dark: { finish: 'ink', cardColour: null, outline: { gradient: false, a: '#FFFFFF', b: null },
      custom: { bg: '#1A1A1A', bg2: '#000000', ink: '#F5F5F5', accent: '#9C9C9C', card: '#101010', land: '#F2F2F2', sea: '#151515', display: 'gloock', body: 'inter' },
      tint: { a: '#161616', b: '#F4F4F4' } },
  },
  {
    key: 'marble', name: 'Marble', note: 'White stone on soft grey', mode: 'light', terrain: 'relief',
    light: { finish: 'card', cardColour: null, outline: { gradient: false, a: '#2B2B2B', b: null },
      custom: { bg: '#F3F3F1', bg2: '#DCDCD8', ink: '#141414', accent: '#141414', card: '#FFFFFF', land: '#FFFFFF', sea: '#C9CBCC', display: 'italiana', body: 'manrope' },
      tint: { a: '#9C9C98', b: '#FFFFFF' } },
    dark: { finish: 'ink', cardColour: null, outline: { gradient: false, a: '#EDEDEA', b: null },
      custom: { bg: '#2B2B2C', bg2: '#111112', ink: '#F2F2F0', accent: '#E6E6E2', card: '#1C1C1D', land: '#C4C4BF', sea: '#38393B', display: 'italiana', body: 'manrope' },
      tint: { a: '#5E5E5A', b: '#F2F2EF' } },
  },
  {
    key: 'blueprint', name: 'Blueprint', note: 'Architect lines on navy', mode: 'dark', terrain: 'outline',
    light: { finish: 'card', cardColour: null, outline: { gradient: false, a: '#1F4F8F', b: null },
      custom: { bg: '#EEF4FB', bg2: '#D2E1F2', ink: '#0F2D55', accent: '#2F6FC0', card: '#FFFFFF', land: '#DCE9F8', sea: '#F6F9FD', display: 'grotesk', body: 'inter' },
      tint: { a: '#1F4F8F', b: '#F4F8FE' } },
    dark: { finish: 'ink', cardColour: null, outline: { gradient: false, a: '#CFE3FF', b: null },
      custom: { bg: '#123461', bg2: '#081A33', ink: '#EAF2FF', accent: '#8EC1FF', card: '#0E2747', land: '#1A4677', sea: '#0F2D55', display: 'grotesk', body: 'inter' },
      tint: { a: '#123461', b: '#D6E7FF' } },
  },
  {
    key: 'gilded', name: 'Gilded', note: 'Gold leaf, on black or ivory', mode: 'dark', terrain: 'relief',
    light: { finish: 'card', cardColour: null, outline: { gradient: true, a: '#9C7424', b: '#D9B25F' },
      custom: { bg: '#FBF6EA', bg2: '#EADBB6', ink: '#2A2216', accent: '#B08A2E', card: '#FFFDF6', land: '#E3C37A', sea: '#F6EFDF', display: 'cormorant', body: 'jost' },
      tint: { a: '#7A5A1C', b: '#FFF1C9' } },
    dark: { finish: 'ink', cardColour: null, outline: { gradient: true, a: '#E8C27A', b: '#FFF3D6' },
      custom: { bg: '#1B1814', bg2: '#060504', ink: '#F3ECDD', accent: '#D9B25F', card: '#1A1714', land: '#D2AE5E', sea: '#0E0C0A', display: 'cormorant', body: 'jost' },
      tint: { a: '#4A3612', b: '#F4D98F' } },
  },
  {
    key: 'clay', name: 'Clay', note: 'Terracotta and sand', mode: 'light', terrain: 'flat',
    light: { finish: 'paper', cardColour: null, outline: NO,
      custom: { bg: '#F4EFE6', bg2: '#E4D6C0', ink: '#1F2420', accent: '#A9573A', card: '#FBF6EC', land: '#EBD9C0', sea: '#9FB3AE', display: 'fraunces', body: 'inter' },
      tint: { a: '#8A4329', b: '#F3D6BC' } },
    dark: { finish: 'ink', cardColour: null, outline: NO,
      custom: { bg: '#2C211B', bg2: '#120C09', ink: '#F4E6D6', accent: '#E08A62', card: '#2A1F19', land: '#A9653F', sea: '#1F2B2A', display: 'fraunces', body: 'inter' },
      tint: { a: '#5C2A18', b: '#EDBE98' } },
  },
  {
    key: 'candy', name: 'Candy', note: 'Pastel pinks and sky blue', mode: 'light', terrain: 'flat',
    light: { finish: 'tint', cardColour: { a: '#FFFFFF', b: '#FAD3E2' }, outline: NO,
      custom: { bg: '#FDF0F5', bg2: '#E6E2FA', ink: '#3A2E4D', accent: '#FF6F9F', card: '#FFFFFF', land: '#FFFFFF', sea: '#C7E2F6', display: 'youngserif', body: 'dmsans' },
      tint: { a: '#F08DB0', b: '#FFF6F9' } },
    dark: { finish: 'ink', cardColour: null, outline: NO,
      custom: { bg: '#2E2344', bg2: '#140F22', ink: '#FCE8F1', accent: '#FF8FB5', card: '#2A2040', land: '#F3B3CB', sea: '#2B3C66', display: 'youngserif', body: 'dmsans' },
      tint: { a: '#B4507A', b: '#FFE0EC' } },
  },
];
/** The look's light or dark version, flattened (mode defaults to the look's own). */
export function lookFor(L, mode) {
  const m = mode === 'dark' || mode === 'light' ? mode : L.mode, v = L[m];
  return { ...L, ...v, mode: m };
}
export const LOOK_MAP = Object.fromEntries(LOOKS.map((l) => [l.key, l]));

/** A small round swatch: the globe's land and sea, the backdrop around it, and a building in its tint. */
export function lookSwatch(L, mode) {
  const l = lookFor(L, mode), c = l.custom, land = c.land || '#FFFFFF', sea = c.sea || '#C9D7DF', bg = c.bg || '#EFEBE4';
  const ta = l.tint?.a || '#B9B2A6', tb = l.tint?.b || '#FFFFFF';
  return `<span class="lk-sw" style="--lk-bg:${bg};--lk-land:${land};--lk-sea:${sea};--lk-a:${ta};--lk-b:${tb}"><i></i><b></b></span>`;
}
