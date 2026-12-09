// Design styles: each one sets the palette, the type pairing and sensible defaults for the
// surface, marker, card finish and route line. Fonts are self-hosted (fontsource) and only
// download when a style that uses them is picked.
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/bodoni-moda/latin-400.css';
import '@fontsource/archivo/latin-400.css';
import '@fontsource/archivo/latin-600.css';
import '@fontsource/fraunces/latin-400.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/playfair-display/latin-400.css';
import '@fontsource/syne/latin-600.css';
import '@fontsource/libre-caslon-text/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/dm-serif-display/latin-400.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';

const F = {
  instrument: "'Instrument Serif', 'Times New Roman', serif",
  inter: "Inter, system-ui, sans-serif",
  bodoni: "'Bodoni Moda', 'Didot', serif",
  archivo: "Archivo, 'Helvetica Neue', sans-serif",
  fraunces: "Fraunces, Georgia, serif",
  dmsans: "'DM Sans', system-ui, sans-serif",
  manrope: "Manrope, system-ui, sans-serif",
  cormorant: "'Cormorant Garamond', Garamond, serif",
  playfair: "'Playfair Display', Georgia, serif",
  syne: "Syne, system-ui, sans-serif",
  caslon: "'Libre Caslon Text', Georgia, serif",
  plex: "'IBM Plex Mono', ui-monospace, monospace",
  dmserif: "'DM Serif Display', Georgia, serif",
  grotesk: "'Space Grotesk', system-ui, sans-serif",
};

// Colour helpers to derive the full palette from a few key colours.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;

function palette({ name, bg, ink, accent, land, sea, dark = false, coast, card }) {
  return {
    name, bg, ink, accent, land, sea, dark,
    muted: mix(ink, bg[0], 0.45), line: rgba(ink, 0.12),
    panel: rgba(dark ? mix(bg[0], '#000000', 0.1) : mix(bg[0], '#ffffff', 0.4), 0.92),
    card: card || (dark ? mix(bg[0], '#ffffff', 0.05) : '#FFFFFF'),
    coast: coast || mix(land, ink, dark ? 0.22 : 0.28), grat: rgba(ink, dark ? 0.06 : 0.07),
  };
}

// [key, palette, display font, body font, defaults, tier]
const S = (key, pal, display, body, d = {}, pro = true) => ({ key, ...palette(pal), display: F[display], body: F[body], defaults: d, pro });

export const STYLES = [
  S('terrafold', { name: 'Terrafold', bg: ['#F4EFE6', '#E4DACA'], ink: '#1F2420', accent: '#A9573A', land: '#F1E9DC', sea: '#CFC3B0', coast: '#B3A58F' }, 'fraunces', 'inter', { globe: 'satellite', markerStyle: 'tether', finish: 'paper' }, false),
  S('ivory', { name: 'Ivory & Ink', bg: ['#F7F4EE', '#E7E1D6'], ink: '#16181B', accent: '#A8854F', land: '#F1ECE2', sea: '#D2CBBE', coast: '#B9B1A3' }, 'instrument', 'inter', { globe: 'satellite', markerStyle: 'tether', finish: 'paper' }, false),
  S('graphite', { name: 'Graphite', bg: ['#26272A', '#121315'], ink: '#F2EFE9', accent: '#C9A46A', land: '#3B3C40', sea: '#232427', dark: true, card: '#1E1F22', coast: '#5A5A5E' }, 'instrument', 'inter', { globe: 'satellite', markerStyle: 'tether', finish: 'paper' }, false),
  S('slate', { name: 'Coastal Slate', bg: ['#EEF2F3', '#D2DCDF'], ink: '#1E2A30', accent: '#3E7C8C', land: '#F5F2EB', sea: '#A9C0C6', coast: '#7F9AA2' }, 'instrument', 'inter', { globe: 'relief', markerStyle: 'sticker', finish: 'paper' }, false),
  S('noir', { name: 'Noir Gold', bg: ['#151517', '#0A0A0B'], ink: '#F4EFE6', accent: '#D4AF37', land: '#2A2A2D', sea: '#121214', dark: true }, 'bodoni', 'manrope', { globe: 'atlas', markerStyle: 'tether', finish: 'frosted' }),
  S('swiss', { name: 'Swiss Grid', bg: ['#FFFFFF', '#EDEDED'], ink: '#111111', accent: '#E2231A', land: '#FFFFFF', sea: '#E6E6E6' }, 'archivo', 'archivo', { globe: 'atlas', markerStyle: 'glyph', finish: 'paper', route: 'solid' }),
  S('riviera', { name: 'Riviera', bg: ['#F8EFE3', '#EAD9C3'], ink: '#2B2118', accent: '#C65D3B', land: '#F6E9D6', sea: '#9EC3C9' }, 'fraunces', 'dmsans', { globe: 'relief', markerStyle: 'sticker', finish: 'paper' }),
  S('nordic', { name: 'Nordic Frost', bg: ['#F4F6F7', '#DCE3E7'], ink: '#1B2730', accent: '#5B86A3', land: '#FFFFFF', sea: '#C9D7DF' }, 'manrope', 'manrope', { globe: 'relief', markerStyle: 'tether', finish: 'paper' }),
  S('sakura', { name: 'Sakura', bg: ['#FBF3F2', '#EEDCDB'], ink: '#2E1F24', accent: '#C9677E', land: '#FFF8F6', sea: '#E3CACD' }, 'cormorant', 'dmsans', { globe: 'atlas', markerStyle: 'tether', finish: 'paper' }),
  S('botanical', { name: 'Botanical', bg: ['#EEF1EA', '#D6DDCF'], ink: '#18261E', accent: '#2F6B4F', land: '#F3F1E6', sea: '#B4C7BA' }, 'playfair', 'inter', { globe: 'relief', markerStyle: 'sticker', finish: 'paper' }),
  S('desert', { name: 'Desert Modern', bg: ['#F3E8DA', '#E3CFB6'], ink: '#2A1D14', accent: '#B5652E', land: '#F2E3CF', sea: '#C9B49A' }, 'syne', 'dmsans', { globe: 'relief', markerStyle: 'model', finish: 'paper' }),
  S('midnight', { name: 'Midnight Navy', bg: ['#15253B', '#0A1422'], ink: '#EEF1F5', accent: '#E6B85C', land: '#22385A', sea: '#0F1D31', dark: true }, 'playfair', 'inter', { globe: 'satellite', markerStyle: 'live', finish: 'frosted' }),
  S('vintage', { name: 'Vintage Atlas', bg: ['#F1E6CD', '#E0D0AE'], ink: '#2E2318', accent: '#7A2E2A', land: '#F3E8CF', sea: '#CDBF9C', coast: '#8F7A58' }, 'caslon', 'caslon', { globe: 'atlas', markerStyle: 'tether', finish: 'paper', route: 'dashed' }),
  S('blueprint', { name: 'Blueprint', bg: ['#1F3E66', '#132A48'], ink: '#EAF2FF', accent: '#9FD3FF', land: '#2B5283', sea: '#1A365B', dark: true, coast: '#A9C9EE' }, 'plex', 'plex', { globe: 'atlas', markerStyle: 'glyph', finish: 'frosted', route: 'dashed' }),
  S('mono', { name: 'Monochrome', bg: ['#FFFFFF', '#F0F0F0'], ink: '#111111', accent: '#111111', land: '#FAFAFA', sea: '#DADADA' }, 'inter', 'inter', { globe: 'atlas', markerStyle: 'tether', finish: 'paper' }),
  S('terracotta', { name: 'Terracotta', bg: ['#F6EBE3', '#E8D3C4'], ink: '#2D1B14', accent: '#B4532A', land: '#F5E6DA', sea: '#D9BCA9' }, 'dmserif', 'dmsans', { globe: 'relief', markerStyle: 'sticker', finish: 'paper' }),
  S('ocean', { name: 'Deep Ocean', bg: ['#0F3446', '#071E2A'], ink: '#E8F4F5', accent: '#4FC3C7', land: '#1D4A5E', sea: '#0A2836', dark: true }, 'grotesk', 'grotesk', { globe: 'satellite', markerStyle: 'model', finish: 'frosted' }),
  S('lavender', { name: 'Lavender Haze', bg: ['#F3F0F8', '#DFD8EB'], ink: '#231C30', accent: '#7A5FA8', land: '#FBF9FE', sea: '#CFC6E0' }, 'fraunces', 'manrope', { globe: 'atlas', markerStyle: 'tether', finish: 'paper' }),
  S('olive', { name: 'Olive Grove', bg: ['#F0EEE3', '#DEDAC6'], ink: '#23251A', accent: '#6B7A3A', land: '#F4F1E4', sea: '#C4C6AE' }, 'cormorant', 'inter', { globe: 'relief', markerStyle: 'tether', finish: 'paper' }),
  S('champagne', { name: 'Champagne', bg: ['#F8F3EA', '#EADFCC'], ink: '#221D16', accent: '#B89B5E', land: '#FAF5EC', sea: '#DCCFB6' }, 'bodoni', 'manrope', { globe: 'relief', markerStyle: 'live', finish: 'paper' }),
  S('citrus', { name: 'Citrus Editorial', bg: ['#FCF8EC', '#F1E7C9'], ink: '#1E1A12', accent: '#E08A1E', land: '#FFFBF0', sea: '#E9DDB8' }, 'syne', 'dmsans', { globe: 'atlas', markerStyle: 'sticker', finish: 'paper' }),
];

export const STYLE_MAP = Object.fromEntries(STYLES.map((s) => [s.key, s]));

// Every font a customer can pick for headings or body text.
const FONT_NAMES = { instrument: 'Instrument Serif', fraunces: 'Fraunces', bodoni: 'Bodoni Moda', playfair: 'Playfair Display', cormorant: 'Cormorant Garamond', caslon: 'Libre Caslon', dmserif: 'DM Serif Display', inter: 'Inter', dmsans: 'DM Sans', manrope: 'Manrope', archivo: 'Archivo', grotesk: 'Space Grotesk', syne: 'Syne', plex: 'IBM Plex Mono' };
export const FONTS = Object.entries(FONT_NAMES).map(([key, name]) => ({ key, name, css: F[key] }));
export const FONT_CSS = Object.fromEntries(FONTS.map((f) => [f.key, f.css]));

/** A style with the customer's own colours and fonts laid over it. */
export function customise(base, c = {}) {
  if (!c || !Object.keys(c).length) return base;
  const p = palette({
    name: base.name, dark: c.ink ? lum(c.bg || base.bg[0]) < 0.4 : base.dark,
    bg: [c.bg || base.bg[0], c.bg2 || base.bg[1]], ink: c.ink || base.ink, accent: c.accent || base.accent,
    land: c.land || base.land, sea: c.sea || base.sea,
    coast: c.land || c.ink ? undefined : base.coast, card: c.card || (c.bg || c.ink ? undefined : base.card),
  });
  return { ...base, ...p, display: FONT_CSS[c.display] || base.display, body: FONT_CSS[c.body] || base.body,
    // Land and sea are left out of the key: the globe recolours them live without a repaint.
    key: base.key + ':' + ['bg', 'bg2', 'ink', 'accent', 'card'].map((k) => c[k] || '').join(',') };
}
function lum(h) { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
