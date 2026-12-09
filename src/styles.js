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
// The wider font library (only downloads when a font is actually shown).
import '@fontsource/eb-garamond/latin-400';
import '@fontsource/eb-garamond/latin-500';
import '@fontsource/libre-baskerville/latin-400';
import '@fontsource/lora/latin-400';
import '@fontsource/lora/latin-500';
import '@fontsource/crimson-pro/latin-400';
import '@fontsource/crimson-pro/latin-500';
import '@fontsource/spectral/latin-400';
import '@fontsource/spectral/latin-500';
import '@fontsource/newsreader/latin-400';
import '@fontsource/newsreader/latin-500';
import '@fontsource/literata/latin-400';
import '@fontsource/literata/latin-500';
import '@fontsource/gloock/latin-400';
import '@fontsource/young-serif/latin-400';
import '@fontsource/prata/latin-400';
import '@fontsource/gilda-display/latin-400';
import '@fontsource/italiana/latin-400';
import '@fontsource/marcellus/latin-400';
import '@fontsource/cinzel/latin-400';
import '@fontsource/cinzel/latin-500';
import '@fontsource/abril-fatface/latin-400';
import '@fontsource/plus-jakarta-sans/latin-400';
import '@fontsource/plus-jakarta-sans/latin-500';
import '@fontsource/plus-jakarta-sans/latin-600';
import '@fontsource/outfit/latin-400';
import '@fontsource/outfit/latin-500';
import '@fontsource/outfit/latin-600';
import '@fontsource/sora/latin-400';
import '@fontsource/sora/latin-500';
import '@fontsource/sora/latin-600';
import '@fontsource/urbanist/latin-400';
import '@fontsource/urbanist/latin-500';
import '@fontsource/urbanist/latin-600';
import '@fontsource/work-sans/latin-400';
import '@fontsource/work-sans/latin-500';
import '@fontsource/work-sans/latin-600';
import '@fontsource/figtree/latin-400';
import '@fontsource/figtree/latin-500';
import '@fontsource/figtree/latin-600';
import '@fontsource/poppins/latin-400';
import '@fontsource/poppins/latin-500';
import '@fontsource/poppins/latin-600';
import '@fontsource/montserrat/latin-400';
import '@fontsource/montserrat/latin-500';
import '@fontsource/montserrat/latin-600';
import '@fontsource/raleway/latin-400';
import '@fontsource/raleway/latin-500';
import '@fontsource/raleway/latin-600';
import '@fontsource/jost/latin-400';
import '@fontsource/jost/latin-500';
import '@fontsource/jost/latin-600';
import '@fontsource/lexend/latin-400';
import '@fontsource/lexend/latin-500';
import '@fontsource/lexend/latin-600';
import '@fontsource/albert-sans/latin-400';
import '@fontsource/albert-sans/latin-500';
import '@fontsource/albert-sans/latin-600';
import '@fontsource/red-hat-display/latin-400';
import '@fontsource/red-hat-display/latin-500';
import '@fontsource/red-hat-display/latin-600';
import '@fontsource/bricolage-grotesque/latin-400';
import '@fontsource/bricolage-grotesque/latin-500';
import '@fontsource/bricolage-grotesque/latin-600';
import '@fontsource/familjen-grotesk/latin-400';
import '@fontsource/familjen-grotesk/latin-500';
import '@fontsource/familjen-grotesk/latin-600';
import '@fontsource/unbounded/latin-400';
import '@fontsource/unbounded/latin-500';
import '@fontsource/bebas-neue/latin-400';
import '@fontsource/anton/latin-400';
import '@fontsource/oswald/latin-400';
import '@fontsource/oswald/latin-500';
import '@fontsource/big-shoulders-display/latin-500';
import '@fontsource/big-shoulders-display/latin-600';
import '@fontsource/archivo-black/latin-400';
import '@fontsource/righteous/latin-400';
import '@fontsource/great-vibes/latin-400';
import '@fontsource/parisienne/latin-400';
import '@fontsource/dancing-script/latin-400';
import '@fontsource/dancing-script/latin-500';
import '@fontsource/caveat/latin-400';
import '@fontsource/caveat/latin-500';
import '@fontsource/pacifico/latin-400';
import '@fontsource/satisfy/latin-400';
import '@fontsource/yellowtail/latin-400';
import '@fontsource/jetbrains-mono/latin-400';
import '@fontsource/jetbrains-mono/latin-500';
import '@fontsource/space-mono/latin-400';
import '@fontsource/dm-mono/latin-400';
import '@fontsource/dm-mono/latin-500';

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
  garamond: "'EB Garamond', Garamond, serif",
  baskerville: "'Libre Baskerville', Baskerville, serif",
  lora: "Lora, Georgia, serif",
  crimson: "'Crimson Pro', Georgia, serif",
  spectral: "Spectral, Georgia, serif",
  newsreader: "Newsreader, Georgia, serif",
  literata: "Literata, Georgia, serif",
  gloock: "Gloock, Georgia, serif",
  youngserif: "'Young Serif', Georgia, serif",
  prata: "Prata, Georgia, serif",
  gilda: "'Gilda Display', Didot, serif",
  italiana: "Italiana, Didot, serif",
  marcellus: "Marcellus, Georgia, serif",
  cinzel: "Cinzel, 'Trajan Pro', serif",
  abril: "'Abril Fatface', Didot, serif",
  jakarta: "'Plus Jakarta Sans', system-ui, sans-serif",
  outfit: "Outfit, system-ui, sans-serif",
  sora: "Sora, system-ui, sans-serif",
  urbanist: "Urbanist, system-ui, sans-serif",
  worksans: "'Work Sans', system-ui, sans-serif",
  figtree: "Figtree, system-ui, sans-serif",
  poppins: "Poppins, system-ui, sans-serif",
  montserrat: "Montserrat, system-ui, sans-serif",
  raleway: "Raleway, system-ui, sans-serif",
  jost: "Jost, Futura, system-ui, sans-serif",
  lexend: "Lexend, system-ui, sans-serif",
  albert: "'Albert Sans', system-ui, sans-serif",
  redhat: "'Red Hat Display', system-ui, sans-serif",
  bricolage: "'Bricolage Grotesque', system-ui, sans-serif",
  familjen: "'Familjen Grotesk', system-ui, sans-serif",
  unbounded: "Unbounded, system-ui, sans-serif",
  bebas: "'Bebas Neue', Impact, sans-serif",
  anton: "Anton, Impact, sans-serif",
  oswald: "Oswald, 'Arial Narrow', sans-serif",
  bigshoulders: "'Big Shoulders Display', Impact, sans-serif",
  archivoblack: "'Archivo Black', Impact, sans-serif",
  righteous: "Righteous, system-ui, sans-serif",
  greatvibes: "'Great Vibes', cursive",
  parisienne: "Parisienne, cursive",
  dancing: "'Dancing Script', cursive",
  caveat: "Caveat, cursive",
  pacifico: "Pacifico, cursive",
  satisfy: "Satisfy, cursive",
  yellowtail: "Yellowtail, cursive",
  jetbrains: "'JetBrains Mono', ui-monospace, monospace",
  spacemono: "'Space Mono', ui-monospace, monospace",
  dmmono: "'DM Mono', ui-monospace, monospace",
};

// Colour helpers to derive the full palette from a few key colours.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;

function palette({ name, bg, ink, accent, land, sea, dark = false, coast, card, glow, land2, sea2 }) {
  return {
    name, bg, ink, accent, land, sea, dark, glow: glow || null, land2: land2 || land, sea2: sea2 || sea,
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
  // Pro showpieces: neon coasts, gradients and textures.
  S('neonpulse', { name: 'Neon Pulse', bg: ['#140B2E', '#05040C'], ink: '#F3F0FF', accent: '#FF3DCB', land: '#141634', sea: '#070818', coast: '#3DF5FF', dark: true, card: '#15132A', glow: 'rgba(61,245,255,.22)' }, 'unbounded', 'outfit', { globe: 'neon', markerStyle: 'text', finish: 'frosted' }),
  S('synthwave', { name: 'Synthwave', bg: ['#3A0F52', '#0E0420'], ink: '#FFF1FA', accent: '#FFB86B', land: '#24123F', sea: '#0E0624', coast: '#FF5FD2', dark: true, card: '#1C0D33', glow: 'rgba(255,95,210,.26)' }, 'bebas', 'jakarta', { globe: 'neon', markerStyle: 'tether', finish: 'frosted' }),
  S('aurora', { name: 'Aurora', bg: ['#0C3A46', '#030F15'], ink: '#EFFFFB', accent: '#6BFFD8', land: '#2EE6A8', land2: '#7A5CFF', sea: '#04161E', sea2: '#0A2C3A', coast: '#B8FFF0', dark: true, card: '#0A2129', glow: 'rgba(107,255,216,.2)' }, 'sora', 'figtree', { globe: 'gradient', markerStyle: 'text', finish: 'frosted' }),
  S('sunset', { name: 'Sunset', bg: ['#FFE9DA', '#F3B7A2'], ink: '#3A1724', accent: '#E2475B', land: '#FF7E5F', land2: '#FEC46B', sea: '#F7D4CC', sea2: '#EFA9A8', coast: '#FFFFFF', card: '#FFF8F3', glow: 'rgba(255,170,120,.35)' }, 'youngserif', 'jakarta', { globe: 'gradient', markerStyle: 'tether', finish: 'paper' }),
  S('aquarelle', { name: 'Aquarelle', bg: ['#FAF6EE', '#ECE2CF'], ink: '#2F2A24', accent: '#C2694F', land: '#9DB89A', land2: '#D9C27E', sea: '#AFCADA', coast: '#6E8C86' }, 'cormorant', 'lora', { globe: 'watercolour', markerStyle: 'sticker', finish: 'paper' }),
  S('gilded', { name: 'Gilded', bg: ['#1E2A47', '#070B16'], ink: '#F6EBD2', accent: '#E8C773', land: '#C9A24E', land2: '#F3DC93', sea: '#0D1730', sea2: '#16244A', coast: '#FFE9A8', dark: true, card: '#121B33', glow: 'rgba(232,199,115,.18)' }, 'italiana', 'jost', { globe: 'foil', markerStyle: 'text', finish: 'ink' }),
];

export const STYLE_MAP = Object.fromEntries(STYLES.map((s) => [s.key, s]));

// Every font a customer can pick for headings or body text.
const FONT_NAMES = { instrument: 'Instrument Serif', fraunces: 'Fraunces', bodoni: 'Bodoni Moda', playfair: 'Playfair Display', cormorant: 'Cormorant Garamond', caslon: 'Libre Caslon', dmserif: 'DM Serif Display', inter: 'Inter', dmsans: 'DM Sans', manrope: 'Manrope', archivo: 'Archivo', grotesk: 'Space Grotesk', syne: 'Syne', plex: 'IBM Plex Mono', garamond: 'EB Garamond', baskerville: 'Libre Baskerville', lora: 'Lora', crimson: 'Crimson Pro', spectral: 'Spectral', newsreader: 'Newsreader', literata: 'Literata', gloock: 'Gloock', youngserif: 'Young Serif', prata: 'Prata', gilda: 'Gilda Display', italiana: 'Italiana', marcellus: 'Marcellus', cinzel: 'Cinzel', abril: 'Abril Fatface', jakarta: 'Plus Jakarta Sans', outfit: 'Outfit', sora: 'Sora', urbanist: 'Urbanist', worksans: 'Work Sans', figtree: 'Figtree', poppins: 'Poppins', montserrat: 'Montserrat', raleway: 'Raleway', jost: 'Jost', lexend: 'Lexend', albert: 'Albert Sans', redhat: 'Red Hat Display', bricolage: 'Bricolage Grotesque', familjen: 'Familjen Grotesk', unbounded: 'Unbounded', bebas: 'Bebas Neue', anton: 'Anton', oswald: 'Oswald', bigshoulders: 'Big Shoulders', archivoblack: 'Archivo Black', righteous: 'Righteous', greatvibes: 'Great Vibes', parisienne: 'Parisienne', dancing: 'Dancing Script', caveat: 'Caveat', pacifico: 'Pacifico', satisfy: 'Satisfy', yellowtail: 'Yellowtail', jetbrains: 'JetBrains Mono', spacemono: 'Space Mono', dmmono: 'DM Mono' };
const FONT_CATS = { instrument: 'serif', fraunces: 'serif', bodoni: 'serif', playfair: 'serif', cormorant: 'serif', caslon: 'serif', dmserif: 'serif', inter: 'sans', dmsans: 'sans', manrope: 'sans', archivo: 'sans', grotesk: 'sans', syne: 'display', plex: 'mono', garamond: 'serif', baskerville: 'serif', lora: 'serif', crimson: 'serif', spectral: 'serif', newsreader: 'serif', literata: 'serif', gloock: 'serif', youngserif: 'serif', prata: 'serif', gilda: 'serif', italiana: 'serif', marcellus: 'serif', cinzel: 'serif', abril: 'display', jakarta: 'sans', outfit: 'sans', sora: 'sans', urbanist: 'sans', worksans: 'sans', figtree: 'sans', poppins: 'sans', montserrat: 'sans', raleway: 'sans', jost: 'sans', lexend: 'sans', albert: 'sans', redhat: 'sans', bricolage: 'sans', familjen: 'sans', unbounded: 'display', bebas: 'display', anton: 'display', oswald: 'display', bigshoulders: 'display', archivoblack: 'display', righteous: 'display', greatvibes: 'script', parisienne: 'script', dancing: 'script', caveat: 'script', pacifico: 'script', satisfy: 'script', yellowtail: 'script', jetbrains: 'mono', spacemono: 'mono', dmmono: 'mono' };
export const FONTS = Object.entries(FONT_NAMES).map(([key, name]) => ({ key, name, css: F[key], cat: FONT_CATS[key] || 'sans' }));
export const FONT_CAT_NAMES = { serif: 'Serif', sans: 'Sans', display: 'Display', script: 'Script', mono: 'Mono' };
export const FONT_CSS = Object.fromEntries(FONTS.map((f) => [f.key, f.css]));

/** A style with the customer's own colours and fonts laid over it. */
export function customise(base, c = {}) {
  if (!c || !Object.keys(c).length) return base;
  const p = palette({
    name: base.name, dark: c.ink ? lum(c.bg || base.bg[0]) < 0.4 : base.dark,
    bg: [c.bg || base.bg[0], c.bg2 || base.bg[1]], ink: c.ink || base.ink, accent: c.accent || base.accent,
    land: c.land || base.land, sea: c.sea || base.sea,
    coast: c.land || c.ink ? undefined : base.coast, card: c.card || (c.bg || c.ink ? undefined : base.card),
    glow: base.glow, land2: c.land || base.land2, sea2: c.sea || base.sea2,
  });
  return { ...base, ...p, display: FONT_CSS[c.display] || base.display, body: FONT_CSS[c.body] || base.body,
    // Land and sea are left out of the key: the globe recolours them live without a repaint.
    key: base.key + ':' + ['bg', 'bg2', 'ink', 'accent', 'card'].map((k) => c[k] || '').join(',') };
}
function lum(h) { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
