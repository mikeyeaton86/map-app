import { Globe, llToVec } from './globe.js';
import { MarkerLayer, mediaFor } from './markers.js';
import { MARKER_STYLES, LABEL_LINES, GLOBES, FINISHES, PRESETS, CITIES } from './data.js';
import { catalogue, info, suggestFor, parseKey, CATEGORIES, CITY_LANDMARKS, PALETTE, VARIANTS, setTint, tinted } from './library/index.js';
import { LOOKS, LOOK_MAP, lookSwatch, lookFor } from './looks.js';
import { thumb, bigThumb, forget } from './studio.js';
import { onModelReady } from './library/index.js';
import { addFile, addUrl, ensure } from './library/custom.js';
import { DAYS, status, weekRows, hasHours, telHref } from './hours.js';
import { STYLES, STYLE_MAP, FONTS, FONT_CAT_NAMES, customise } from './styles.js';
import { ColorPicker } from './colorpicker.js';
import { parseLinks, siteOf } from './links.js';
import * as pro from './pro.js';
import { Streets } from './streets.js';
import { Focus, countryNames } from './focus.js';

const BASE = './';
const KEY = 'map-studio:v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);

// ---------- State ----------
const DEFAULTS = { plan: 'pro', landmarks: false, projection: 'globe', models: {}, accent: null, custom: {}, markerSize: 1, water: 'light', mode: null, terrain: 'relief', bgImage: '', logo: { src: '', pos: 'title', size: 'm' }, outline: { gradient: false, a: null, b: null }, look: null, buildingTint: null, opacity: {}, label: { lines: ['name', 'city'], look: 'card' }, showTitle: true, showRail: true, autoRotate: true, focus: null, view: { kind: null, zoom: 1 } };
function fromPreset(name) {
  const p = name === 'blank'
    ? { title: 'Untitled map', subtitle: 'Add a location to begin', palette: 'nordic', globe: 'relief', markerStyle: 'tether', finish: 'paper', routes: { show: true, style: 'solid', animate: true, arc: 0.5 }, background: 'studio', locations: [] }
    : structuredClone(PRESETS[name]);
  return { ...DEFAULTS, preset: name, ...p, locations: p.locations.map((l) => ({ id: uid(), style: null, glyph: '★', ...l })) };
}
function load() {
  try {
    const q = new URLSearchParams(location.search).get('config');
    if (q) return { ...DEFAULTS, ...JSON.parse(decodeURIComponent(escape(atob(q.replace(/-/g, '+').replace(/_/g, '/'))))) };
  } catch (e) { console.warn('Bad config param', e); }
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.locations) {
      // Plaster is now the default look: move maps still on the old untouched default over to it once.
      if (!s.v && s.globe === 'satellite' && s.palette === 'terrafold') { s.globe = 'relief'; s.palette = 'nordic'; }
      return { ...DEFAULTS, ...s, v: 2 };
    }
  } catch {}
  // First visit: the tour sample in the house Plaster look (its concert colour scheme comes when picked from the menu).
  return { ...fromPreset('tour'), custom: {}, mode: null, finish: 'paper', cardColour: null };
}
let S = load();
let bgUpload = ''; // uploaded background photo: preview only, never saved into the config
let selected = null;
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} try { pro.onSave(); } catch {} }, 250); };

// ---------- Stage ----------
const app = $('#app'), stage = $('#stage');
const globe = new Globe($('#gl'), BASE);
if (import.meta.env.DEV) { window.__globe = globe; window.__basePal = () => customise(STYLE_MAP.nordic, {}); }
globe.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const streets = new Streets(globe, $('#stLabels'), BASE);
const focus = new Focus(globe);
globe.onFrame((now) => focus.update(now));
const layer = new MarkerLayer(globe, $('#markers'), { base: BASE, onSelect: (id) => select(id, true) });
if (import.meta.env.DEV) { window.__layer = layer; window.__streets = streets; window.__focus = focus; }
// ---------- Plans: Lite and Pro ----------
// Pro unlocks the premium markers, surfaces, styles, flat map, landmarks, your own 3D models,
// business details (hours, phone, hotels, booking and review links) and unbranded embeds.
const PRO_MARKERS = new Set(['sticker', 'model', 'live']);
const LITE_MAX = 10;
// Lite users can try any Pro feature: it shows in the editor, but the embed stays Lite until they upgrade.
let trying = false;
const isPro = () => S.plan !== 'lite' || trying;
const styleFor = (l) => { const m = l.style || S.markerStyle; return !isPro() && PRO_MARKERS.has(m) ? 'tether' : m; };
// Map-wide option: show each city's landmark instead of the location's own building.
// A style look's building tint (Pro) recolours every model, and its photos, to match the map.
const shown = (l) => { setTint(isPro() ? S.buildingTint : null); const lm = S.landmarks && isPro() && !l.photo && CITY_LANDMARKS[l.city]; const out = { ...l, building: tinted(lm ? `lm:${lm[0]}` : l.building || 'g:storefront:0') }; return isPro() ? out : { ...out, stars: '', price: '' }; };
// Your own 3D models arrive asynchronously; redraw whatever shows them.
let readyT;
onModelReady((key) => {
  forget(key);
  clearTimeout(readyT);
  readyT = setTimeout(() => { renderScene(); renderList($('.loc.is-open')?.dataset.id); if ($('#picker').open) drawPicker(); }, 30);
});
// The title steps back when you zoom into the imagery.
globe.onFrame(() => { const d = globe.dist(); $('#titleBox').style.opacity = Math.min(1, Math.max(0, (d - 2.0) / 0.6)).toFixed(2); });
// Colours and fonts are open on every plan: any design style, plus the customer's own overrides.
// Fonts are open on every plan; the colour engine (earth, water, backdrop, accent) is Pro.
const MODE = {
  dark: { bg: '#1D1F24', bg2: '#0B0C0F', ink: '#F2EFE9', card: '#202329', land: '#565B64', sea: '#1A1D23' },
  light: { bg: '#F6F2EA', bg2: '#E3DBCD', ink: '#1F2420', card: '#FFFFFF' },
};
const pal = () => {
  const c = S.custom || {}, own = isPro() ? { ...(S.accent ? { accent: S.accent } : {}), ...c } : { display: c.display, body: c.body };
  for (const k of Object.keys(own)) if (own[k] === undefined) delete own[k];
  const base = STYLE_MAP.nordic;
  // Light / Dark mode (free on every plan): only steps in when the look is the other way round,
  // and the customer's own backdrop colours still win.
  const m = S.mode && (S.mode === 'dark') !== !!base.dark ? MODE[S.mode] : null;
  return customise(base, m ? { ...m, ...own } : own);
};
// One globe for everyone (Mikey, 2026-12-09): the sculpted Plaster globe. Lite styles it with Light/Dark,
// Pro with the full colour sliders.
const surface = () => (['flat', 'relief', 'outline'].includes(S.terrain) ? S.terrain : 'relief');

function applyTheme() {
  const p = pal(), r = app.style;
  r.setProperty('--bg1', p.bg[0]); r.setProperty('--bg2', p.bg[1]); r.setProperty('--ink', p.ink);
  r.setProperty('--muted', p.muted); r.setProperty('--line', p.line); r.setProperty('--panel', p.panel);
  r.setProperty('--card', p.card); r.setProperty('--accent', p.accent);
  r.setProperty('--glow', p.glow || 'transparent');
  // Type pairing for everything on the map; the editor keeps its own fonts.
  stage.style.setProperty('--serif', p.display); stage.style.setProperty('--sans', p.body);
  const cc = S.custom?.card;
  app.toggleAttribute('data-card-custom', !!cc);
  if (cc) { const [R, G, B] = [1, 3, 5].map((i) => parseInt(cc.slice(i, i + 2), 16)); r.setProperty('--card-ink', (0.299 * R + 0.587 * G + 0.114 * B) / 255 < 0.55 ? '#F4EFE6' : '#16181B'); }
  applyCardColour();
  app.dataset.plan = isPro() ? 'pro' : 'lite';
  $('#madeWith').hidden = S.plan !== 'lite';
  applyLogo();
  $('#trialBar').hidden = $('#trialPill').hidden = !trying;
  document.body.style.background = p.bg[1];
  app.dataset.finish = S.finish;
  stage.dataset.bg = S.background;
  // Own background image (a link travels with the embed; an upload previews in this browser only).
  const img = S.background === 'image' ? bgUpload || S.bgImage : '';
  stage.style.setProperty('--bgimg', img ? `url("${img.replace(/"/g, '%22')}")` : 'none');
  // Transparent in an embed: let the host page show through the whole iframe.
  const see = app.dataset.mode === 'embed' && S.background === 'clear';
  document.documentElement.style.background = see ? 'transparent' : '';
  if (see) document.body.style.background = 'transparent';
  $('#bgImageRow').hidden = S.background !== 'image'; $('#bgClearHint').hidden = S.background !== 'clear';
  $('meta[name=theme-color]')?.setAttribute('content', p.bg[1]);
}

let surfaceKey = '';
async function renderGlobe() {
  // The Plaster globe is painted once; mode and colour changes recolour it live in the shader (no repaint).
  const sf = surface(), key = sf;
  if (key !== surfaceKey) { surfaceKey = key; await globe.setSurface(sf, pal()); }
  applyColours();
  $('#credit').hidden = sf !== 'satellite';
}
function renderScene() {
  applyTheme();
  renderGlobe();
  const wasFlat = globe.flat;
  const proj = isPro() ? S.projection : 'globe';
  globe.setProjection(proj === 'flat');
  app.dataset.projection = proj;
  const V = pro.visible(S.locations);
  globe.setRoutes(V, S.routes, pal().accent);
  globe.setModels(V.filter((l) => styleFor(l) === 'model').map(shown), S.markerSize);
  layer.label = S.label || DEFAULTS.label;
  layer.set(V.map(shown), styleFor, selected);
  streets.setPlaces(V);
  focus.set(S.focus || null);
  layer.size = S.markerSize;
  globe.autoRotate = S.autoRotate;
  if (wasFlat !== globe.flat && S.locations.length) setTimeout(frameAll, 30);
  $('#spin').textContent = S.autoRotate ? '❚❚' : '▶';
  $('#spin').setAttribute('aria-label', S.autoRotate ? 'Pause spin' : 'Resume spin');
  $('#titleBox').hidden = !S.showTitle;
  $('#tTitle').textContent = S.title; $('#tSub').textContent = S.subtitle;
  renderRail();
  pro.afterRender();
  if (selected) renderSheet();
}

function renderRail() {
  const rail = $('#rail');
  const V = pro.visible(S.locations);
  rail.hidden = !S.showRail || !V.length;
  rail.innerHTML = V.map((l, i) => `<button data-id="${l.id}" class="${l.id === selected ? 'is-on' : ''}"><i>${i + 1}</i><span>${esc(l.city || l.name)}</span></button>`).join('');
}
$('#rail').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) select(b.dataset.id, true); });

function renderSheet() {
  const sh = $('#sheet');
  const i = S.locations.findIndex((l) => l.id === selected), l = S.locations[i];
  if (!l) { sh.hidden = true; globe.setInset(0, 0); return; }
  const m = mediaFor(shown(l));
  const media = styleFor(l) === 'live' && m.video ? `<video src="${esc(m.video)}" autoplay muted loop playsinline></video>`
    : styleFor(l) === 'live' && m.live ? '<canvas width="720" height="540"></canvas>'
    : `<img src="${esc(m.photo)}" alt="">`;
  const isTour = /tickets/i.test(l.cta || '');
  const biz = isPro();
  const books = biz ? parseLinks(l.bookings) : [], reviews = biz ? parseLinks(l.reviews_links) : [];
  const linkRow = (title, items, rev) => items.length ? `<div class="links"><span>${title}</span>${items.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.site)}${rev && x.rating ? ` <b>${esc(x.rating)}★</b>` : ''}${rev && x.count ? ` <small>(${esc(x.count)})</small>` : ''}<i aria-hidden="true">↗</i></a>`).join('')}</div>` : '';
  const isHotel = biz && !!(l.stars || l.price || l.checkin || l.rating);
  const word = (r) => (r >= 9 ? 'Exceptional' : r >= 8.5 ? 'Excellent' : r >= 8 ? 'Very good' : r >= 7 ? 'Good' : 'Rated');
  const hotelMeta = isHotel && (l.stars || l.rating) ? `<div class="hotel-meta">${l.stars ? `<span class="stars" aria-label="${+l.stars} star hotel">${'★'.repeat(+l.stars)}</span>` : ''}${l.rating ? `<span class="score"><b>${esc(String(l.rating))}</b>${word(+l.rating)}${l.reviews ? ` · ${esc(Number(l.reviews).toLocaleString())} reviews` : ''}</span>` : ''}</div>` : '';
  const amen = (biz ? l.amenities || '' : '').split(',').map((a) => a.trim()).filter(Boolean);
  const amenities = amen.length ? `<ul class="amenities">${amen.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
  const price = biz && l.price ? `<div class="price"><small>${pro.t('from')}</small><b>${esc(l.price)}</b><small>${pro.t('perNight')}</small></div>` : '';
  const st = biz ? status(l.hours, l.lat, l.lon) : null;
  const week = st ? `<details class="hours"><summary><span class="dot${st.open ? ' is-open' : ''}${st.soon ? ' is-soon' : ''}"></span>${esc(pro.tStatus(st.text))}</summary>
      <table>${weekRows(l.hours).map((r, d) => `<tr${d === st.today ? ' class="today"' : ''}><th>${r.day}</th><td>${esc(r.text)}</td></tr>`).join('')}</table></details>` : '';
  const actions = [
    l.url ? `<a class="btn cta" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.cta || pro.t('learn'))}</a>` : '',
    biz && l.phone ? `<a class="btn ${l.url ? 'ghost' : 'cta'} call" href="${esc(telHref(l.phone))}" aria-label="Call ${esc(l.name)} on ${esc(l.phone)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>${pro.t('call')}</a>` : '',
  ].filter(Boolean).join('') + pro.cardActions(l);
  sh.innerHTML = `<div class="sheet-media">${media}<button class="icon-btn close" aria-label="Close">✕</button></div>
    <div class="sheet-body">
      <div class="kicker"><span>${esc(l.city || '')}</span><span>${i + 1} ${pro.t('of')} ${S.locations.length}</span></div>
      <h2>${esc(l.name)}</h2>
      ${hotelMeta}
      ${week}
      <dl class="facts">${l.date && !st ? `<div><dt>${pro.t(isTour ? 'date' : 'hours')}</dt><dd>${esc(l.date)}</dd></div>` : ''}${l.info ? `<div><dt>${pro.t(isTour ? 'times' : 'address')}</dt><dd>${esc(l.info)}</dd></div>` : ''}${isHotel && (l.checkin || l.checkout) ? `<div><dt>${pro.t('checkin')}</dt><dd>${l.checkin ? `From ${esc(l.checkin)}` : ''}${l.checkin && l.checkout ? ' · ' : ''}${l.checkout ? `check-out by ${esc(l.checkout)}` : ''}</dd></div>` : ''}${biz && l.phone ? `<div><dt>${pro.t('phone')}</dt><dd><a href="${esc(telHref(l.phone))}">${esc(l.phone)}</a></dd></div>` : ''}</dl>
      ${l.desc ? `<p>${esc(l.desc)}</p>` : ''}
      ${amenities}
      ${linkRow(pro.t('reviews'), reviews, true)}
      ${price}
      ${actions ? `<div class="actions">${actions}</div>` : ''}
      ${linkRow(pro.t(isHotel ? 'alsoBook' : 'bookOn'), books)}
      <div class="step"><button class="link" data-step="-1">${pro.t('prev')}</button><button class="link" data-step="1">${pro.t('next')}</button></div>
    </div>`;
  sh.hidden = false;
  const cv = $('.sheet-media canvas', sh);
  layer.extra = cv ? [{ key: m.live, ctx: cv.getContext('2d') }] : [];
  requestAnimationFrame(() => {
    const narrow = stage.clientWidth <= 640;
    globe.setInset(narrow ? 0 : sh.offsetWidth + 20, narrow ? Math.min(sh.offsetHeight, stage.clientHeight * 0.6) : 0);
  });
}
const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`);
$('#sheet').addEventListener('click', (e) => {
  if (e.target.closest('.close')) return select(null);
  const st = e.target.closest('[data-step]');
  if (st) {
    const i = S.locations.findIndex((l) => l.id === selected);
    const n = S.locations[(i + +st.dataset.step + S.locations.length) % S.locations.length];
    select(n.id, true);
  }
});

function select(id, fly) {
  if (id !== selected) pro.onSelect(id);
  selected = id;
  layer.select(id);
  const l = S.locations.find((x) => x.id === id);
  if (l && fly) globe.flyTo(l.lat, l.lon);
  renderSheet(); renderRail();
  $$('.loc').forEach((n) => n.classList.toggle('is-sel', n.dataset.id === id));
  const chip = $(`#rail [data-id="${id}"]`); chip?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
}
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  if (e.key === 'Escape') { if (placing) setPlacing(false); else select(null); }
  if (selected && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) $(`#sheet [data-step="${e.key === 'ArrowRight' ? 1 : -1}"]`)?.click();
});

// Clicks on the canvas: pick 3D models, or drop a new location while placing.
let down = null, placing = false;
const canvas = globe.renderer.domElement;
canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const hit = globe.pick(e.clientX, e.clientY);
  if (placing && hit?.ll) { addLocation({ name: 'New location', city: nearestCity(hit.ll), ...hit.ll }); setPlacing(false); return; }
  if (hit?.locId) select(hit.locId, true);
});
function setPlacing(on) {
  placing = on; stage.classList.toggle('placing', on); $('#placeHint').hidden = !on;
  if (on) app.classList.remove('ed-open');
}
$('#placeBtn').onclick = () => setPlacing(true);
$('#placeCancel').onclick = () => setPlacing(false);
function nearestCity({ lat, lon }) {
  let best = null, bd = 1e9;
  for (const c of CITIES) { const d = (c.lat - lat) ** 2 + ((c.lon - lon) * Math.cos(lat * Math.PI / 180)) ** 2; if (d < bd) { bd = d; best = c; } }
  return bd < 9 ? best.name : `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
}

$('#zIn').onclick = () => zoom(0.8); $('#zOut').onclick = () => zoom(1.25);
function zoom(k) {
  const c = globe.centerLL();
  if (globe.flat) { globe.flyTo(c.lat, c.lon, 1 + Math.min(5.4, Math.max(0.25, (globe.dist() - 1) * k))); return; }
  globe.spin.zoomBy(k < 1 ? 0.35 : 2.85);
}
$('#spin').onclick = () => { S.autoRotate = !S.autoRotate; $('#autoRotate').checked = S.autoRotate; save(); renderScene(); };

// ---------- Editor: locations ----------
function addLocation(p) {
  if (S.plan === 'lite' && S.locations.length >= LITE_MAX) { toast(`Lite maps hold up to ${LITE_MAX} locations. Switch to Pro for unlimited.`); return; }
  const l = { id: uid(), name: p.name, city: p.city || '', lat: p.lat, lon: p.lon, building: suggestFor(p.city), date: '', info: '', desc: '', cta: 'Learn more', url: '', style: null, glyph: '★' };
  S.locations.push(l); save(); renderScene(); renderList(l.id); select(l.id, true);
  updateEmbed();
}
function renderList(openId) {
  $('#count').textContent = S.locations.length ? `${S.locations.length} location${S.locations.length > 1 ? 's' : ''}. Add as many as you like, anywhere.` : 'No locations yet. Search for a city or place one on the globe.';
  const sOpts = `<option value="">Map default</option>` + Object.entries(MARKER_STYLES).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
  $('#locList').innerHTML = S.locations.map((l) => `
    <li class="loc${l.id === openId ? ' is-open' : ''}${l.id === selected ? ' is-sel' : ''}" data-id="${l.id}">
      <div class="loc-row"><img src="${esc(mediaFor(shown(l)).photo)}" alt="">
        <button class="loc-name" data-act="toggle" aria-expanded="${l.id === openId}"><b>${esc(l.name)}</b><small>${esc([l.city, l.date].filter(Boolean).join(' · '))}${pro.scheduleNote(l) ? ` · <span class="loc-sched">${esc(pro.scheduleNote(l))}</span>` : ''}</small></button>
        <span class="loc-actions"><button data-act="up" aria-label="Move up">↑</button><button data-act="down" aria-label="Move down">↓</button><button data-act="del" aria-label="Delete">✕</button></span></div>
      <div class="loc-form">
        <div class="row2"><label class="field"><span>Name</span><input data-k="name" value="${esc(l.name)}"></label><label class="field"><span>City</span><input data-k="city" value="${esc(l.city)}"></label></div>
        <div class="row2"><label class="field"><span>Date or hours</span><input data-k="date" value="${esc(l.date)}"></label><label class="field"><span>Details line</span><input data-k="info" value="${esc(l.info)}"></label></div>
        <label class="field"><span>Description</span><input data-k="desc" value="${esc(l.desc)}"></label>
        <div class="row2"><label class="field"><span>Button label</span><input data-k="cta" value="${esc(l.cta)}"></label><label class="field"><span>Link</span><input type="url" data-k="url" value="${esc(l.url)}" placeholder="https://"></label></div>
        <details class="hotel-ed pro-only"${l.stars || l.price || l.checkin ? ' open' : ''}><summary>Hotel details <em class="pro-tag">Pro</em></summary>
          <div class="row2"><label class="field"><span>Stars</span><select data-k="stars"><option value="">None</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}"${+l.stars === n ? ' selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select></label>
            <label class="field"><span>Price from (per night)</span><input data-k="price" value="${esc(l.price || '')}" placeholder="CA$420"></label></div>
          <div class="row2"><label class="field"><span>Guest rating (out of 10)</span><input data-k="rating" inputmode="decimal" value="${esc(l.rating || '')}" placeholder="9.2"></label>
            <label class="field"><span>Reviews</span><input data-k="reviews" inputmode="numeric" value="${esc(l.reviews || '')}" placeholder="1280"></label></div>
          <div class="row2"><label class="field"><span>Check-in from</span><input data-k="checkin" value="${esc(l.checkin || '')}" placeholder="15:00"></label>
            <label class="field"><span>Check-out by</span><input data-k="checkout" value="${esc(l.checkout || '')}" placeholder="11:00"></label></div>
          <label class="field"><span>Amenities (comma separated)</span><input data-k="amenities" value="${esc(l.amenities || '')}" placeholder="Spa, Pool, Restaurant, Free Wi-Fi"></label>
        </details>
        <label class="field pro-only"><span>Booking links <em class="pro-tag">Pro</em></span><textarea data-k="bookings" rows="2" placeholder="https://www.expedia.com/…&#10;https://www.booking.com/…">${esc(l.bookings || '')}</textarea><small class="hint">One link per line: Expedia, Booking.com, Hotels.com, Airbnb, OpenTable and more are named automatically.</small></label>
        <label class="field pro-only"><span>Review links <em class="pro-tag">Pro</em></span><textarea data-k="reviews_links" rows="2" placeholder="https://www.yelp.com/biz/… 4.5 1203&#10;https://www.tripadvisor.com/… 4.8 860">${esc(l.reviews_links || '')}</textarea><small class="hint">One per line, optionally followed by the rating and review count. Yelp, Google, Tripadvisor and more.</small></label>
        <label class="field pro-only"><span>Phone <em class="pro-tag">Pro</em></span><input type="tel" data-k="phone" value="${esc(l.phone || '')}" placeholder="+1 416 555 0134"></label>
        <div class="field hours-ed pro-only"><span>Opening hours <em class="pro-tag">Pro</em> <button class="link" data-act="hoursCopy" type="button">Copy Monday to weekdays</button></span>
          ${DAYS.map((d, n) => `<label><b>${d}</b><input data-k="hours" data-d="${n}" value="${esc((l.hours || [])[n] || '')}" placeholder="–"></label>`).join('')}
          <small class="hint">For example 8:00-19:00, or 8:00-12:00, 13:00-18:00. Leave a day empty when closed, or all days empty to hide hours. Shown in local time.</small></div>
        <label class="field pro-only"><span>Tags <em class="pro-tag">Pro</em></span><input data-k="tags" value="${esc(l.tags || '')}" placeholder="Drive-thru, Patio, Pet friendly"><small class="hint">Comma separated. Visitors can filter by these when filters are on.</small></label>
        <div class="row2 pro-only"><label class="field"><span>Show from <em class="pro-tag">Pro</em></span><input type="date" data-k="from" value="${esc(l.from || '')}"></label><label class="field"><span>Hide after</span><input type="date" data-k="until" value="${esc(l.until || '')}"></label></div>
        <div class="field"><span>Building</span>${buildingButton(l)}</div>
        <label class="field"><span>Marker</span><select data-k="style">${sOpts}</select></label>
        <label class="field"><span>Label text <small class="hint">(text markers; one line per row, blank uses the map's lines)</small></span><textarea data-k="label" rows="2" placeholder="${esc(l.name)}&#10;${esc(l.city || '')}">${esc(l.label || '')}</textarea></label>
        <div class="row2"><label class="field"><span>Glyph or emoji</span><input data-k="glyph" value="${esc(l.glyph)}" maxlength="4"></label>
          <label class="field"><span>Position</span><input data-k="pos" value="${l.lat.toFixed(4)}, ${l.lon.toFixed(4)}"></label></div>
        <div class="files">
          <span class="btn ghost file">Upload photo<input type="file" accept="image/*" data-up="photo"></span>
          <span class="btn ghost file">Upload clip<input type="file" accept="video/mp4,video/webm,video/quicktime" data-up="video"></span>
          <span class="btn ghost file">Upload cut-out PNG<input type="file" accept="image/png,image/webp" data-up="cutout"></span>
          <span class="btn ghost file pro-only">Upload 3D model <em class="pro-tag">Pro</em><input type="file" accept=".glb,.gltf,model/gltf-binary" data-up="model"></span>
        </div>
        <p class="hint">Uploaded clips play in this browser session only in the prototype.</p>
      </div></li>`).join('');
  for (const li of $$('.loc')) {
    const l = S.locations.find((x) => x.id === li.dataset.id);
    $('[data-k=style]', li).value = l.style || '';
  }
}
$('#locList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const li = b.closest('.loc'), id = li.dataset.id, i = S.locations.findIndex((l) => l.id === id);
  const act = b.dataset.act;
  if (act === 'pick') { openPicker(id); return; }
  if (act === 'hoursCopy') { const l = S.locations[i]; l.hours = [...(l.hours || Array(7).fill(''))]; for (let d = 1; d < 5; d++) l.hours[d] = l.hours[0]; save(); renderList(id); renderSheet(); return; }
  if (act === 'landmark') { const l = S.locations[i]; l.building = suggestFor(l.city); save(); renderList(id); renderScene(); return; }
  if (act === 'toggle') { const open = !li.classList.contains('is-open'); $$('.loc').forEach((n) => n.classList.remove('is-open')); li.classList.toggle('is-open', open); b.setAttribute('aria-expanded', open); select(id, true); return; }
  if (act === 'del') { S.locations.splice(i, 1); if (selected === id) selected = null; }
  if (act === 'up' && i > 0) [S.locations[i - 1], S.locations[i]] = [S.locations[i], S.locations[i - 1]];
  if (act === 'down' && i < S.locations.length - 1) [S.locations[i + 1], S.locations[i]] = [S.locations[i], S.locations[i + 1]];
  save(); renderList($('.loc.is-open')?.dataset.id); renderScene(); updateEmbed();
});
const onLocEdit = (e) => {
  const k = e.target.dataset.k; if (!k) return;
  const l = S.locations.find((x) => x.id === e.target.closest('.loc').dataset.id);
  if (k === 'pos') { const m = e.target.value.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/); if (!m || Math.abs(+m[1]) > 90 || Math.abs(+m[2]) > 180) return; l.lat = +m[1]; l.lon = +m[2]; }
  else if (k === 'hours') { l.hours = [...(l.hours || Array(7).fill(''))]; l.hours[+e.target.dataset.d] = e.target.value; }
  else l[k] = k === 'style' ? (e.target.value || null) : e.target.value;
  save();
  clearTimeout(e.target._t);
  e.target._t = setTimeout(() => { renderScene(); const li = e.target.closest('.loc'); $('.loc-name b', li).textContent = l.name; $('.loc-name small', li).textContent = [l.city, l.date].filter(Boolean).join(' · '); $('.loc-row img', li).src = mediaFor(shown(l)).photo; updateEmbed(); }, e.target.tagName === 'SELECT' ? 0 : 350);
};
$('#locList').addEventListener('input', onLocEdit);
// iPad Safari sends only `change` for some selects.
$('#locList').addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') onLocEdit(e); });
$('#locList').addEventListener('change', async (e) => {
  const kind = e.target.dataset.up; if (!kind || !e.target.files[0]) return;
  const f = e.target.files[0], l = S.locations.find((x) => x.id === e.target.closest('.loc').dataset.id);
  if (kind === 'model') { await useModel(() => addFile(f), l); return; }
  if (kind === 'video') l.video = URL.createObjectURL(f);
  else l[kind] = await shrink(f, kind === 'cutout' ? 'image/png' : 'image/jpeg', kind === 'cutout' ? 480 : 900);
  if (kind === 'photo' && !l.cutout) l.cutout = null;
  save(); renderScene(); renderList(l.id);
});
function buildingButton(l) {
  const b = info(l.building || 'g:storefront:0');
  const lm = CITY_LANDMARKS[l.city];
  const offer = lm && b.key !== `lm:${lm[0]}` ? `<button class="link" data-act="landmark">Use ${esc(info(`lm:${lm[0]}`).name)}</button>` : '';
  return `<div class="bld-row"><button class="bld" data-act="pick"><img src="${thumb(b.key)}" alt=""><span><b>${esc(b.name)}</b><small>${esc(b.sub)}</small></span><em>Change</em></button>${offer}</div>`;
}

/** Add a 3D model (upload or URL) and put it on location `l`. */
async function useModel(make, l, status) {
  try {
    if (status) status.textContent = 'Loading model…';
    const { id, entry, key } = await make();
    S.models = { ...S.models, [id]: entry };
    l.building = key; save(); renderScene(); renderList(l.id);
    if (status) status.textContent = 'Added. It is now on this location.';
    if (picker.open) { pickCat = 'Your models'; drawPicker(); }
    return key;
  } catch (err) {
    console.warn(err);
    const msg = `Couldn't load that model (${err.message || 'unknown error'}). Use a .glb file or a public https link.`;
    if (status) status.textContent = msg; else alert(msg);
  }
}

// ---------- Building library picker ----------
const picker = $('#picker');
let pickFor = null, pickCat = 'All';
const CATS = ['All', 'Landmarks', ...CATEGORIES, 'Your models'];
$('#pkCats').innerHTML = CATS.map((c) => `<button data-c="${esc(c)}">${esc(c)}</button>`).join('');
const thumbQueue = [];
const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); thumbQueue.push(e.target); } }, { root: $('#pkGrid') });
(function pump() { for (let n = 0; n < 3 && thumbQueue.length; n++) { const img = thumbQueue.shift(); img.src = thumb(img.dataset.key); } requestAnimationFrame(pump); })();
function openPicker(id) {
  pickFor = S.locations.find((l) => l.id === id);
  $('#pkSearch').value = '';
  pickCat = 'All'; drawPicker(); picker.showModal?.() ?? picker.setAttribute('open', '');
  $('#pkSearch').focus();
}
function drawPicker() {
  const q = $('#pkSearch').value.trim().toLowerCase();
  const cur = parseKey(pickFor.building);
  $$('#pkCats button').forEach((b) => b.classList.toggle('is-on', b.dataset.c === pickCat));
  const items = catalogue().filter((it) => (pickCat === 'All' || it.category === pickCat) && (!q || `${it.name} ${it.sub}`.toLowerCase().includes(q)));
  $('#pkCount').textContent = `${items.length} building${items.length === 1 ? '' : 's'}`;
  $('#pkGrid').innerHTML = items.map((it) => {
    const on = it.key.startsWith('g:') ? cur.type === 'g' && cur.id === it.id : cur.key === it.key;
    return `<button class="pk${on ? ' is-on' : ''}" data-key="${it.key}"><img data-key="${it.key}" alt=""><b>${esc(it.name)}</b><small>${esc(it.sub)}</small></button>`;
  }).join('') || (pickCat === 'Your models' ? '<p class="hint">No models yet. Upload a .glb file or paste a link above: a photoreal scan or a licensed landmark model.</p>' : '<p class="hint">Nothing matches. Try a city or a type such as tower, church or stadium.</p>');
  $('#pkAdd').hidden = pickCat !== 'Your models';
  $$('#pkGrid img').forEach((img) => io.observe(img));
  drawRefine();
}
function drawRefine() {
  const cur = parseKey(pickFor.building), box = $('#pkRefine');
  const i = info(cur.key);
  if (cur.type !== 'g') { box.innerHTML = `<div class="pk-cur"><img class="pk-big" src="${bigThumb(cur.key)}" alt=""><span><b>${esc(i.name)}</b><small>${cur.type === 'm' ? 'Your 3D model' : 'Landmark · ' + esc(i.sub)}</small></span></div>`; return; }
  const v = [...Array(VARIANTS).keys()].map((n) => { const k = `g:${cur.id}:${n}${cur.color ? ':' + cur.color : ''}`; return `<button class="pk-v${n === cur.variant ? ' is-on' : ''}" data-set="${k}" aria-label="Style ${n + 1}"><img src="${thumb(k)}" alt=""></button>`; }).join('');
  const accent = pal().accent;
  const c = ['', ...new Set([accent.toLowerCase(), ...PALETTE])].map((col) => { const k = `g:${cur.id}:${cur.variant}${col ? ':' + col : ''}`; return `<button class="pk-c${(cur.color || '') === col ? ' is-on' : ''}" data-set="${k}" style="--c:${col || 'transparent'}" aria-label="${col ? 'Colour ' + col : 'Original colours'}"></button>`; }).join('');
  box.innerHTML = `<div class="pk-cur"><img class="pk-big" src="${bigThumb(cur.key)}" alt=""><span><b>${esc(i.name)}</b><small>${esc(i.sub)}</small></span></div><div class="pk-opts"><div class="pk-vs">${v}</div><div class="pk-cs">${c}</div></div>`;
}
function applyBuilding(key) {
  pickFor.building = key; save(); renderScene(); drawRefine();
  $$('#pkGrid .pk').forEach((b) => { const p = parseKey(b.dataset.key), cur = parseKey(key); b.classList.toggle('is-on', p.type !== 'g' ? p.key === cur.key : cur.type === 'g' && p.id === cur.id); });
}
$('#pkGrid').addEventListener('click', (e) => { const b = e.target.closest('.pk'); if (!b) return; const p = parseKey(b.dataset.key), cur = parseKey(pickFor.building); applyBuilding(p.type === 'g' && cur.type === 'g' && cur.color ? `${b.dataset.key}:${cur.color}` : b.dataset.key); });
$('#pkRefine').addEventListener('click', (e) => { const b = e.target.closest('[data-set]'); if (b) applyBuilding(b.dataset.set); });
// Hovering a style or colour previews it in the large image before you pick it.
$('#pkRefine').addEventListener('pointerover', (e) => { const b = e.target.closest('[data-set]'), img = $('#pkRefine .pk-big'); if (b && img) img.src = bigThumb(b.dataset.set); });
$('#pkRefine').addEventListener('pointerout', (e) => { const b = e.target.closest('[data-set]'), img = $('#pkRefine .pk-big'); if (b && img && !b.contains(e.relatedTarget)) img.src = bigThumb(pickFor.building); });
$('#pkCats').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { pickCat = b.dataset.c; drawPicker(); } });
$('#pkSearch').addEventListener('input', drawPicker);
$('#pkFile').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) useModel(() => addFile(f), pickFor, $('#pkStatus')); e.target.value = ''; });
$('#pkUrlForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const url = $('#pkUrl').value.trim();
  if (!url.startsWith('https://')) { $('#pkStatus').textContent = 'Paste a public https link to a .glb file.'; return; }
  useModel(() => addUrl(url), pickFor, $('#pkStatus')).then((k) => { if (k) $('#pkUrl').value = ''; });
});
const closePicker = () => { picker.close?.() ?? picker.removeAttribute('open'); renderList(pickFor?.id); };
$('#pkDone').onclick = closePicker; $('#pkClose').onclick = closePicker;
picker.addEventListener('cancel', (e) => { e.preventDefault(); closePicker(); });

// Keep stored photos small enough for local storage.
function shrink(file, type, max) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL(type, 0.85)); URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  });
}

// City search
let hits = [], active = 0;
const results = $('#results'), search = $('#search');
search.addEventListener('input', () => {
  const q = search.value.trim().toLowerCase();
  const m = q.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  hits = m ? [{ name: 'Coordinates', country: `${m[1]}, ${m[2]}`, lat: +m[1], lon: +m[2] }]
    : q ? CITIES.filter((c) => c.name.toLowerCase().startsWith(q) || c.country.toLowerCase().startsWith(q)).concat(CITIES.filter((c) => c.name.toLowerCase().includes(q) && !c.name.toLowerCase().startsWith(q))).slice(0, 8) : [];
  active = 0; drawHits();
});
function drawHits() {
  results.hidden = !hits.length; search.setAttribute('aria-expanded', !!hits.length);
  results.innerHTML = hits.map((c, i) => `<li role="option" data-i="${i}" aria-selected="${i === active}">${esc(c.name)}<small>${esc(c.country)}</small></li>`).join('');
}
function pickHit(i) {
  const c = hits[i]; if (!c) return;
  addLocation({ name: c.name === 'Coordinates' ? 'New location' : c.name, city: c.name === 'Coordinates' ? nearestCity(c) : c.name, lat: c.lat, lon: c.lon });
  search.value = ''; hits = []; drawHits();
}
search.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { active = Math.min(hits.length - 1, active + 1); drawHits(); e.preventDefault(); }
  if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); drawHits(); e.preventDefault(); }
  if (e.key === 'Enter') { pickHit(active); e.preventDefault(); }
  if (e.key === 'Escape') { hits = []; drawHits(); }
});
results.addEventListener('pointerdown', (e) => { const li = e.target.closest('li'); if (li) { e.preventDefault(); pickHit(+li.dataset.i); } });
search.addEventListener('blur', () => setTimeout(() => { hits = []; drawHits(); }, 150));

// Style looks: globe, backdrop, cards, routes, type and buildings in one matching scheme (Pro colours).
const drawLooks = () => { const m = S.mode || 'light'; $('#looks').innerHTML = LOOKS.map((l) => `<button type="button" data-v="${l.key}" title="${l.note}">${lookSwatch(l, m)}<b>${l.name}</b></button>`).join(''); };
drawLooks();
/** Put on a look in the given mode (its light or dark version), with a colour glide. */
function applyLook(key, mode) {
  const L = LOOK_MAP[key]; if (!L) return;
  const v = lookFor(L, mode);
  Object.assign(S, { look: L.key, mode: v.mode, terrain: v.terrain, finish: v.finish, cardColour: v.cardColour && { ...v.cardColour }, outline: { ...v.outline }, custom: { ...v.custom }, buildingTint: v.tint && { ...v.tint } });
  globe.glideUntil = performance.now() + 1600; app.classList.add('is-gliding'); clearTimeout(glideT); glideT = setTimeout(() => app.classList.remove('is-gliding'), 1700);
  drawLooks(); save(); syncControls(); renderList($('.loc.is-open')?.dataset.id); renderScene(); syncCustom(true); updateEmbed();
}
$('#looks').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]'); if (!b || !LOOK_MAP[b.dataset.v]) return;
  // Picking a look keeps the Light / Dark choice that is on.
  applyLook(b.dataset.v, S.mode || 'light');
  if (!globe.reduced) globe.regrow(performance.now() + 200, 70);
});

// Switching sample: colours glide across (globe and backdrop), terrain washes over, markers bloom back in turn.
let glideT;
$('#preset').addEventListener('change', (e) => {
  S = { ...fromPreset(e.target.value), plan: S.plan, mapId: S.mapId }; selected = null;
  globe.glideUntil = performance.now() + 1600; app.classList.add('is-gliding'); clearTimeout(glideT); glideT = setTimeout(() => app.classList.remove('is-gliding'), 1700);
  save(); syncControls(); renderList(); renderScene(); frameAll(); updateEmbed();
  if (!globe.reduced) { layer.rebirth(performance.now() + 500, 110); globe.regrow(performance.now() + 500, 110); }
});
for (const k of ['title', 'subtitle']) $(`#${k}`).addEventListener('input', (e) => { S[k] = e.target.value; save(); $('#tTitle').textContent = S.title; $('#tSub').textContent = S.subtitle; updateEmbed(); });

// ---------- Editor: style ----------
function choiceGroup(el, entries, key, render) {
  el.innerHTML = entries.map(([k, v]) => render(k, v)).join('');
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; set(key, b.dataset.v); });
}
// Each globe style brings a matching set of colours and type; everything stays editable after.
const GLOBE_LOOK = { satellite: 'terrafold', relief: 'nordic', atlas: 'vintage', engraved: 'terrafold', dots: 'noir', gradient: 'aurora', watercolour: 'aquarelle', foil: 'gilded' };
function set(path, v) {
  const [a, b] = path.split('.');
  if (b) S[a][b] = v; else S[a] = v;
  if (path === 'globe' && GLOBE_LOOK[v] && STYLE_MAP[GLOBE_LOOK[v]]) { S.palette = GLOBE_LOOK[v]; }
  // Picking a map-wide marker style restyles every location, including ones given their own style.
  if (path === 'markerStyle') S.locations.forEach((l) => { l.style = null; });
  save(); syncControls(); renderScene(); updateEmbed();
}
// A few classy templates. Each sets the whole look; every part can still be changed afterwards.
const TEMPLATES = [
  { key: 'terrafold', name: 'Terrafold', note: 'Ivory paper, true-colour Earth', globe: 'satellite', markerStyle: 'tether', finish: 'paper' },
  { key: 'graphite', name: 'Graphite', note: 'Dark studio, champagne details', globe: 'satellite', markerStyle: 'tether', finish: 'paper' },
  { key: 'nordic', name: 'Plaster', note: 'White sculpted relief', globe: 'relief', markerStyle: 'sticker', finish: 'paper' },
  { key: 'vintage', name: 'Atlas', note: 'Old-world chart, dashed routes', globe: 'atlas', markerStyle: 'tether', finish: 'paper', route: 'dashed' },
  { key: 'noir', name: 'Noir', note: 'Gold dots on black', globe: 'dots', markerStyle: 'tether', finish: 'frosted' },
  { key: 'midnight', name: 'Midnight', note: 'Navy night, moving photos', globe: 'satellite', markerStyle: 'live', finish: 'frosted' },
  { key: 'aurora', name: 'Aurora', note: 'Northern-lights gradient land', globe: 'gradient', markerStyle: 'text', finish: 'frosted', pro: true },
  { key: 'sunset', name: 'Sunset', note: 'Peach to gold, glowing coasts', globe: 'gradient', markerStyle: 'tether', finish: 'paper', pro: true },
  { key: 'aquarelle', name: 'Aquarelle', note: 'Hand-washed watercolour Earth', globe: 'watercolour', markerStyle: 'sticker', finish: 'paper', pro: true },
  { key: 'gilded', name: 'Gilded', note: 'Gold foil continents, lacquer sea', globe: 'foil', markerStyle: 'text', finish: 'ink', pro: true },
];
$('#palettes').innerHTML = TEMPLATES.map((tp) => {
  const st = STYLE_MAP[tp.key], pro = !!tp.pro;
  return `<button class="tpl" data-v="${tp.key}"${pro ? ' data-pro' : ''} style="--tbg:${st.bg[0]};--tbg2:${st.bg[1]}">
    <span class="tpl-art"><img src="./tpl/${tp.key}.jpg" alt="" loading="lazy" onerror="this.remove()"></span><span class="tpl-txt"><b style="font-family:${st.display}">${tp.name}${pro ? ' <em class="pro-tag">Pro</em>' : ''}</b><small>${tp.note}</small></span></button>`;
}).join('');
$('#palettes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  const tp = TEMPLATES.find((x) => x.key === b.dataset.v), st = STYLE_MAP[tp.key];
  S.palette = st.key; S.accent = null; S.custom = {};
  S.globe = tp.globe; S.markerStyle = tp.markerStyle; S.finish = tp.finish; S.routes.style = tp.route || 'solid';
  S.water = tp.globe === 'satellite' ? (S.water || 'light') : 'light';
  save(); syncControls(); renderScene(); updateEmbed();
});
choiceGroup($('#globes'), Object.entries(GLOBES), 'globe', (k, g) => `<button class="choice" data-v="${k}"${g.pro ? ' data-pro' : ''}><span class="globe-thumb g-${k}"><img src="./tpl/surface-${k}.png" alt="" loading="lazy" onerror="this.remove()"></span><b>${g.name}${g.pro ? ' <em class="pro-tag">Pro</em>' : ''}</b><small>${g.note}</small></button>`);
choiceGroup($('#markerStyles'), Object.entries(MARKER_STYLES), 'markerStyle', (k, m) => `<button class="choice" data-v="${k}"${PRO_MARKERS.has(k) ? ' data-pro' : ''}><b>${m.name}${PRO_MARKERS.has(k) ? ' <em class="pro-tag">Pro</em>' : ''}</b><small>${m.note}</small></button>`);
// Text label options: which lines show, and the look.
$('#labelLines').innerHTML = Object.entries(LABEL_LINES).map(([k, n]) => `<button type="button" data-v="${k}">${n}</button>`).join('');
$('#labelLines').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  const cur = [...(S.label?.lines || DEFAULTS.label.lines)], k = b.dataset.v, i = cur.indexOf(k);
  const next = i >= 0 ? (cur.length > 1 ? cur.filter((x) => x !== k) : cur) : Object.keys(LABEL_LINES).filter((x) => x === k || cur.includes(x));
  S.label = { ...(S.label || DEFAULTS.label), lines: next }; save(); syncControls(); renderScene(); updateEmbed();
});
$('#labelLook').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  S.label = { ...(S.label || DEFAULTS.label), look: b.dataset.v }; save(); syncControls(); renderScene(); updateEmbed();
});
choiceGroup($('#finishes'), Object.entries(FINISHES), 'finish', (k, n) => `<button data-v="${k}">${n}</button>`);
// Plan switch, and a guard that stops Lite maps from picking Pro options.
$('#plan').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; S.plan = b.dataset.v; trying = false; save(); syncControls(); renderScene(); renderList($('.loc.is-open')?.dataset.id); renderSheet(); updateEmbed(); });
document.addEventListener('click', (e) => {
  if (isPro()) return;
  const t = e.target.closest('[data-pro], .pro-only');
  if (!t || !t.closest('#editor, #picker')) return;
  // Start a Pro preview and let the click go through, so the feature appears straight away.
  startTrial();
}, true);
function startTrial() {
  trying = true;
  applyTheme(); renderList($('.loc.is-open')?.dataset.id);
  toast('Previewing Pro. Try anything; your embed stays on Lite until you upgrade.');
}
$('#trialUpgrade').onclick = () => { trying = false; S.plan = 'pro'; save(); syncControls(); renderScene(); renderList($('.loc.is-open')?.dataset.id); renderSheet(); updateEmbed(); toast('Welcome to Pro. Everything you tried is now in your embed.'); };
$('#trialEnd').onclick = () => { trying = false; syncControls(); renderScene(); syncCustom(); renderList($('.loc.is-open')?.dataset.id); renderSheet(); toast('Back to Lite. Your Pro choices are kept for when you upgrade.'); };
function toast(msg) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('is-on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('is-on'), 3200);
}
$('#bldMode').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) set('landmarks', b.dataset.v === 'landmarks'); });
$('#projection').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) set('projection', b.dataset.v); });
$('#routeStyle').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) set('routes.style', b.dataset.v); });
$('#terrain').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) set('terrain', b.dataset.v); });
$('#bgUrlForm').addEventListener('submit', (e) => { e.preventDefault(); const u = $('#bgUrl').value.trim(); if (!/^https:\/\//.test(u)) { toast('Use an https:// image link.'); return; } bgUpload = ''; S.bgImage = u; set('background', 'image'); });
$('#bgFile').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  // Downscale so a big photo stays light in memory.
  const bmp = await createImageBitmap(f), k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bgUpload = c.toDataURL('image/jpeg', 0.85);
  set('background', 'image');
});
// Own logo (Pro). A link travels with the embed; an upload is kept in this browser and left out of the embed link.
function logoOf() { return { src: '', pos: 'title', size: 'm', ...(S.logo || {}) }; }
function applyLogo() {
  const L = logoOf(), el = $('#logo'), tb = $('#titleBox'), on = isPro() && !!L.src;
  el.hidden = !on;
  if (on && el.getAttribute('src') !== L.src) el.src = L.src;
  const inTitle = L.pos === 'title' && S.showTitle;
  if (inTitle && el.parentElement !== tb) tb.prepend(el);
  if (!inTitle && el.parentElement !== stage) stage.insertBefore(el, tb);
  el.dataset.pos = L.pos === 'title' ? (inTitle ? 'title' : 'tl') : L.pos;
  el.dataset.size = L.size;
  const prev = $('#logoPrev');
  prev.innerHTML = L.src ? `<img src="${L.src.replace(/"/g, '%22')}" alt="">` : '<span>No logo</span>';
  $('#logoClear').hidden = !L.src; $('#logoOpts').hidden = !L.src;
  $$('#logoPos [data-v]').forEach((b) => b.classList.toggle('is-on', b.dataset.v === L.pos));
  $$('#logoSize [data-v]').forEach((b) => b.classList.toggle('is-on', b.dataset.v === L.size));
  $('#logoHint').textContent = L.src.startsWith('data:')
    ? 'Uploaded logos are saved in this browser. For your embed, paste a link to your logo instead.'
    : 'A transparent PNG or SVG works best. On Pro your logo replaces the Made with Terrafold badge.';
}
const setLogo = (patch) => { if (!isPro()) startTrial(); S.logo = { ...logoOf(), ...patch }; save(); syncControls(); renderScene(); updateEmbed(); };
$('#logoUrlForm').addEventListener('submit', (e) => { e.preventDefault(); const u = $('#logoUrl').value.trim(); if (!/^https:\/\//.test(u)) { toast('Use an https:// image link.'); return; } setLogo({ src: u }); });
$('#logoFile').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.type === 'image/svg+xml') {
    if (f.size > 200000) { toast('That SVG is over 200 KB. Try a smaller file.'); return; }
    const r = new FileReader(); r.onload = () => setLogo({ src: r.result }); r.readAsDataURL(f); return;
  }
  // Downscale to keep it light, and keep transparency (PNG).
  const bmp = await createImageBitmap(f), k = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  setLogo({ src: c.toDataURL('image/png') });
});
$('#logoClear').onclick = () => { $('#logoUrl').value = ''; setLogo({ src: '' }); };
$('#logoPos').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) setLogo({ pos: b.dataset.v }); });
$('#logoSize').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) setLogo({ size: b.dataset.v }); });
$('#background').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) set('background', b.dataset.v); });
// Colour engine: pick what to colour (earth, water, backdrop, accent), then swipe across the
// spectrum. The globe recolours live under your finger (shader uniforms, no repaint).
let customT, ceTarget = 'land';
function setCustom(patch, live = false) {
  S.custom = { ...(S.custom || {}), ...patch };
  if (patch.accent) S.accent = null;
  // Own colours make it a custom scheme: Light / Dark stops swapping look versions over the customer's edits.
  if (S.look && Object.keys(patch).some((k) => k !== 'display' && k !== 'body')) { S.look = null; syncControls(); }
  applyTheme(); applyColours(); syncCustom();
  clearTimeout(customT); customT = setTimeout(() => { save(); renderScene(); updateEmbed(); }, live ? 260 : 60);
}
const mixHex = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function applyColours() {
  const p = pal(), c = S.custom || {};
  const on = isPro(), w = S.water || 'light';
  // Water depth: satellite lifts its ocean less as it gets deeper; painted globes darken the sea live.
  globe.rc.uLift.value = { light: 1, natural: 0.5, deep: 0 }[w] ?? 1;
  const sea = w === 'light' ? p.sea : mixHex(p.sea, p.dark ? '#000000' : '#0E2235', w === 'deep' ? 0.55 : 0.25);
  globe.setColours({ land: p.land, sea, tintLand: on && c.land ? 0.62 : 0, tintSea: on && c.sea ? 0.85 : 0 });
  streets.setColours({ land: p.land, sea, ink: p.ink });
  focus.setColour(sea);
  applyOutline();
  applyOpacity();
}
/** Fill opacity per element (0..1). Earth and Water are kept per terrain, so Outline starts as lines
 *  only (both at 0) while Flat and Landscape stay solid; Backdrop is one value for the map. */
const OP_DEFAULT = { outline: { land: 0, sea: 0 } };
function opacity() {
  const t = surface(), o = (isPro() && S.opacity) || {};
  return { land: 1, sea: 1, ...OP_DEFAULT[t], ...(o[t] || {}), bg: o.bg ?? 1 };
}
function setOpacity(k, v) {
  const o = (S.opacity ||= {});
  if (k === 'bg') o.bg = v; else o[surface()] = { ...(o[surface()] || {}), [k]: v };
  applyOpacity();
}
function applyOpacity() {
  const op = opacity();
  globe.setFillOpacity(op.land, op.sea);
  app.style.setProperty('--bgA', String(op.bg));
  stage.classList.toggle('is-see', op.bg < 1);
  // In an embed, a see-through backdrop lets the host page show through.
  if (app.dataset.mode === 'embed' && op.bg < 1) { document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent'; }
  syncOpSlider();
}
function syncOpSlider() {
  const row = $('#csOp'), k = ceTarget; if (!row) return;
  row.hidden = k === 'accent';
  if (k === 'accent') return;
  const v = Math.round(opacity()[k] * 100);
  if (document.activeElement !== $('input', row)) $('input', row).value = v;
  $('#csOpVal').textContent = `${v}%`;
  row.style.setProperty('--op', `${v}%`);
}
$('#csOp input').addEventListener('pointerdown', () => { if (!isPro()) startTrial(); });
$('#csOp input').addEventListener('input', (e) => setOpacity(ceTarget, +e.target.value / 100));
$('#csOp input').addEventListener('change', () => { save(); updateEmbed(); });

/** Card finish colour (Pro): tints whichever finish is picked; Gradient uses a second colour. */
const FINISH_BASE = { paper: '#FBF6EC', card: '#FFFFFF', frosted: '#FFFFFF', ink: '#16181B', tint: '#FFFFFF' };
function cardCols() {
  const on = isPro() && S.cardColour, a = on ? S.cardColour.a : null, b = on ? S.cardColour.b : null;
  return { a: a || FINISH_BASE[S.finish] || '#FFFFFF', b: b || '#F1D2BE', set: !!(a || b) };
}
function applyCardColour() {
  const c = cardCols(), r = app.style;
  app.toggleAttribute('data-fc', c.set);
  r.setProperty('--fc', c.a); r.setProperty('--fc2', c.b);
  r.setProperty('--fc-ink', lum(S.finish === 'tint' ? mixHex(c.a, c.b, 0.75) : c.a) < 0.55 && S.finish !== 'frosted' ? '#F4EFE6' : '#16181B');
  if ($('#fcA')) { $('#fcA').style.background = c.a; $('#fcB').style.background = c.b; $('#fcB').hidden = S.finish !== 'tint'; $('#fcReset').hidden = !c.set; }
}
const fcSet = (patch) => { S.cardColour = { ...(S.cardColour || {}), ...patch }; save(); applyCardColour(); updateEmbed(); };
$('#fcA').onclick = (e) => { if (!isPro()) startTrial(); colourPicker.open(e.currentTarget, cardCols().a, (hex) => fcSet({ a: hex })); };
$('#fcB').onclick = (e) => { if (!isPro()) startTrial(); colourPicker.open(e.currentTarget, cardCols().b, (hex) => fcSet({ b: hex })); };
$('#fcReset').onclick = () => { S.cardColour = null; save(); applyCardColour(); updateEmbed(); };

/** Outline terrain line colour: Pro picks a colour or a two-colour gradient; Lite gets the default. */
function outlineCols() {
  const p = pal(), o = (isPro() && S.outline) || {};
  return { a: o.a || (p.dark ? '#A7B0BA' : '#6F8796'), b: o.b || '#D08A62', gradient: !!o.gradient };
}
function applyOutline() {
  const o = outlineCols();
  globe.setLines({ on: true, ...o });
  $('#outlineOpts').hidden = surface() !== 'outline';
  $('#olA').style.background = o.a; $('#olB').style.background = o.b; $('#olB').hidden = !o.gradient;
  $('#olPreview').style.background = o.gradient ? `linear-gradient(90deg, ${o.a}, ${o.b}, ${o.a})` : o.a;
  $$('#olMode [data-v]').forEach((b) => b.classList.toggle('is-on', b.dataset.v === (o.gradient ? 'gradient' : 'solid')));
}
const olSet = (patch) => { S.outline = { ...outlineCols(), ...patch }; save(); applyOutline(); updateEmbed(); };
$('#olMode').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) olSet({ gradient: b.dataset.v === 'gradient' }); });
$('#olA').onclick = (e) => colourPicker.open(e.currentTarget, outlineCols().a, (hex) => olSet({ a: hex }));
$('#olB').onclick = (e) => colourPicker.open(e.currentTarget, outlineCols().b, (hex) => olSet({ b: hex }));
$('#mode').addEventListener('click', (e) => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  // With a look on, Light / Dark switches to that look's light or dark version.
  if (S.look && LOOK_MAP[S.look] && S.mode !== b.dataset.v) { applyLook(S.look, b.dataset.v); return; }
  S.mode = b.dataset.v; drawLooks(); save(); syncControls(); renderScene(); syncCustom(true); updateEmbed();
});
$('#water').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; S.water = b.dataset.v; save(); syncControls(); applyColours(); updateEmbed(); });
const hsl2hex = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`.toUpperCase(); };
const hex2hsl = (hex) => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return { h, s, l }; };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const shade = (hex, k) => { const { h, s, l } = hex2hsl(hex); return hsl2hex(h, s, Math.max(0, Math.min(1, l + k))); };
function pickColour(hex, live) {
  const patch = { [ceTarget]: hex };
  // A backdrop brings its edge shade along, and the text flips to stay readable.
  if (ceTarget === 'bg') {
    const dark = lum(hex) < 0.45;
    patch.bg2 = shade(hex, dark ? -0.06 : -0.08);
    const ink = pal().ink;
    if (dark !== lum(ink) > 0.5) patch.ink = dark ? '#F2EFE9' : '#1F2420';
  }
  setCustom(patch, live);
}
// Spectrum sliders: hue, vividness and tone for the chosen element. The globe recolours live as you slide.
const csIn = (k) => $(`#cSliders [data-k="${k}"] input`);
let csAnim = 0;
function csRead() { return hsl2hex(+csIn('h').value, +csIn('s').value / 100, +csIn('l').value / 100); }
function csPaint(h, sv, l) {
  // Each track previews what that slider does from the current colour; the thumb wears the colour itself.
  const box = $('#cSliders'), hex = hsl2hex(h, sv, l);
  box.style.setProperty('--c', hex);
  box.style.setProperty('--hue-track', `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((x) => hsl2hex(x, Math.max(sv, 0.35), Math.min(0.72, Math.max(0.38, l)))).join(',')})`);
  box.style.setProperty('--sat-track', `linear-gradient(90deg, ${hsl2hex(h, 0, l)}, ${hsl2hex(h, 1, Math.min(0.75, Math.max(0.3, l)))})`);
  box.style.setProperty('--tone-track', `linear-gradient(90deg, ${hsl2hex(h, sv, 0.05)}, ${hsl2hex(h, sv, 0.5)}, ${hsl2hex(h, sv, 0.96)})`);
}
for (const k of ['h', 's', 'l']) {
  const el = csIn(k);
  el.addEventListener('pointerdown', () => { if (!isPro()) startTrial(); cancelAnimationFrame(csAnim); $('#cSliders').classList.add('is-sliding'); });
  el.addEventListener('input', () => { csPaint(+csIn('h').value, +csIn('s').value / 100, +csIn('l').value / 100); pickColour(csRead(), true); });
  el.addEventListener('change', () => { $('#cSliders').classList.remove('is-sliding'); save(); });
}
/** Glide the sliders to a colour (when switching between Earth, Water, Backdrop and Accent). */
function csTo(hex, animate) {
  const { h, s, l } = hex2hsl(hex), to = [h, s * 100, l * 100], from = ['h', 's', 'l'].map((k) => +csIn(k).value);
  if (to[1] < 2) to[0] = from[0]; // greys keep the hue where it was
  cancelAnimationFrame(csAnim);
  const t0 = performance.now(), dur = animate ? 520 : 0;
  const step = (now) => {
    const t = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - t, 3);
    const v = from.map((f, i) => f + (to[i] - f) * e);
    ['h', 's', 'l'].forEach((k, i) => { csIn(k).value = v[i]; });
    csPaint(v[0], v[1] / 100, v[2] / 100);
    if (t < 1) csAnim = requestAnimationFrame(step);
  };
  step(performance.now());
}
const currentTarget = () => { const p = pal(); return { land: p.land, sea: p.sea, bg: p.bg[0], accent: p.accent }[ceTarget]; };
$('.ce-targets').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; ceTarget = b.dataset.t; syncCustom(true); });
const colourPicker = new ColorPicker();
$('#ceExact').onclick = (e) => colourPicker.open(e.currentTarget, currentTarget(), (hex) => pickColour(hex, true));
// Type: a handful of tasteful pairings instead of two font menus.
const PAIRS = [
  { name: 'Editorial', d: 'instrument', b: 'inter' }, { name: 'Warm', d: 'fraunces', b: 'dmsans' }, { name: 'Classic', d: 'cormorant', b: 'inter' },
  { name: 'Couture', d: 'bodoni', b: 'manrope' }, { name: 'Modern', d: 'archivo', b: 'archivo' }, { name: 'Technical', d: 'plex', b: 'plex' },
  { name: 'Luxe', d: 'italiana', b: 'jost' }, { name: 'Gallery', d: 'gloock', b: 'albert' }, { name: 'Poster', d: 'bebas', b: 'outfit' },
  { name: 'Bookish', d: 'garamond', b: 'worksans' }, { name: 'Studio', d: 'unbounded', b: 'figtree' }, { name: 'Newsroom', d: 'newsreader', b: 'dmmono' },
  { name: 'Wedding', d: 'greatvibes', b: 'lora' }, { name: 'Roman', d: 'cinzel', b: 'raleway' }, { name: 'Friendly', d: 'youngserif', b: 'jakarta' },
];
const FCSS = Object.fromEntries(FONTS.map((f) => [f.key, f.css]));
$('#pairs').innerHTML = PAIRS.map((pr, i) => `<button type="button" data-pair="${i}"><em style="font-family:${FCSS[pr.d]}">Aa</em><span>${pr.name}</span></button>`).join('');
$('#pairs').addEventListener('click', (e) => { const b = e.target.closest('[data-pair]'); if (!b) return; const pr = PAIRS[+b.dataset.pair]; setCustom({ display: pr.d, body: pr.b }); });
// Font library: browse every font by category and set it for headings or body text.
var flTarget = 'display', flCat = 'pairs';
$('#flCats').innerHTML = [['pairs', 'Pairings'], ['all', 'All fonts'], ...Object.entries(FONT_CAT_NAMES)].map(([k, n]) => `<button type="button" data-cat="${k}">${n}</button>`).join('');
function renderFontLib() {
  const p = pal(), c = S.custom || {}, fk = (css) => FONTS.find((f) => f.css === css)?.key;
  const cur = { display: c.display || fk(p.display), body: c.body || fk(p.body) };
  $('#flDisplayName').textContent = FONTS.find((f) => f.key === cur.display)?.name || '';
  $('#flBodyName').textContent = FONTS.find((f) => f.key === cur.body)?.name || '';
  $$('#flTarget [data-v]').forEach((b) => b.classList.toggle('is-on', b.dataset.v === flTarget));
  $$('#flCats [data-cat]').forEach((b) => b.classList.toggle('is-on', b.dataset.cat === flCat));
  // One picker: "Pairings" sets headings and body together; any other shelf sets one font at a time.
  $('#flTarget').hidden = flCat === 'pairs'; $('#flGrid').classList.toggle('is-pairs', flCat === 'pairs');
  if (flCat === 'pairs') {
    $('#flGrid').innerHTML = PAIRS.map((pr, i) => { const df = FONTS.find((f) => f.key === pr.d), bf = FONTS.find((f) => f.key === pr.b); return `<button type="button" data-pair="${i}" class="${pr.d === cur.display && pr.b === cur.body ? 'is-on' : ''}"><em style="font-family:${(df?.css || '').replace(/"/g, "'")}">Aa</em><span>${pr.name}</span><small style="font-family:${(bf?.css || '').replace(/"/g, "'")}">${df?.name || ''} + ${bf?.name || ''}</small></button>`; }).join('');
    return;
  }
  const list = FONTS.filter((f) => flCat === 'all' || f.cat === flCat);
  $('#flGrid').innerHTML = list.map((f) => `<button type="button" data-font="${f.key}" class="${f.key === cur[flTarget] ? 'is-on' : ''}" style="font-family:${f.css.replace(/"/g, "'")}"><em>${flTarget === 'display' ? 'Aa' : 'Abc'}</em><span>${f.name}</span></button>`).join('');
}
$('#flTarget').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; flTarget = b.dataset.v; renderFontLib(); });
$('#flCats').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; flCat = b.dataset.cat; renderFontLib(); });
$('#flGrid').addEventListener('click', (e) => { const pb = e.target.closest('[data-pair]'); if (pb) { const pr = PAIRS[+pb.dataset.pair]; setCustom({ display: pr.d, body: pr.b }); renderFontLib(); return; } const b = e.target.closest('[data-font]'); if (!b) return; setCustom({ [flTarget]: b.dataset.font }); renderFontLib(); });
$('#customReset').onclick = () => { S.look = null; S.custom = {}; S.accent = null; save(); renderScene(); applyColours(); syncCustom(); updateEmbed(); };
function syncCustom(animate = false) {
  const p = pal(), c = S.custom || {};
  const now = { land: p.land, sea: p.sea, bg: p.bg[0], accent: p.accent };
  for (const b of $$('.ce-targets [data-t]')) { const k = b.dataset.t; b.classList.toggle('is-on', k === ceTarget); b.setAttribute('aria-selected', k === ceTarget); $('i', b).style.background = now[k]; }
  if (!$('#cSliders').classList.contains('is-sliding')) csTo(now[ceTarget], animate);
  syncOpSlider();
  const fk = (css) => FONTS.find((f) => f.css === css)?.key;
  const d = c.display || fk(p.display), bd = c.body || fk(p.body);
  $$('#pairs [data-pair]').forEach((b) => { const pr = PAIRS[+b.dataset.pair]; b.classList.toggle('is-on', pr.d === d && pr.b === bd); });
  renderFontLib();
}
$('#markerSize').addEventListener('input', (e) => { S.markerSize = +e.target.value; save(); globe.modelSize = layer.size = S.markerSize; });
$('#routeArc').addEventListener('input', (e) => { S.routes.arc = +e.target.value; save(); clearTimeout(e.target._t); e.target._t = setTimeout(() => { S.routes.animate = false; renderScene(); S.routes.animate = $('#routesAnimate').checked; }, 60); });
for (const [id, path] of [['routesShow', 'routes.show'], ['routesAnimate', 'routes.animate'], ['showTitle', 'showTitle'], ['showRail', 'showRail'], ['autoRotate', 'autoRotate']]) {
  $(`#${id}`).addEventListener('change', (e) => set(path, e.target.checked));
}

function syncControls() {
  syncView();
  try { pro.sync(); } catch {}
  $('#preset').value = S.preset || 'tour';
  $('#title').value = S.title; $('#subtitle').value = S.subtitle;
  const on = (sel, v) => $$(`${sel} [data-v]`).forEach((b) => b.classList.toggle('is-on', b.dataset.v === v));
  $$('#looks [data-v]').forEach((b) => b.classList.toggle('is-on', b.dataset.v === S.look));
  $$('#palettes [data-v]').forEach((b) => b.classList.toggle('is-on', b.dataset.v === S.palette)); on('#globes', S.globe); on('#markerStyles', !isPro() && PRO_MARKERS.has(S.markerStyle) ? 'tether' : S.markerStyle); on('#finishes', S.finish); { const none = ['sticker', 'model'].includes(S.markerStyle); $('#finishRow').hidden = none; $('#finishNone').hidden = !none; } on('#water', S.water || 'light'); on('#mode', pal().dark ? 'dark' : 'light');
  { const lb = S.label || DEFAULTS.label; $('#textOpts').hidden = !(S.markerStyle === 'text' || S.locations.some((l) => l.style === 'text'));
    $$('#labelLines [data-v]').forEach((b) => b.classList.toggle('is-on', lb.lines.includes(b.dataset.v))); on('#labelLook', lb.look); }
  on('#plan', S.plan === 'lite' ? 'lite' : 'pro'); on('#projection', S.projection); on('#bldMode', S.landmarks ? 'landmarks' : 'own'); on('#routeStyle', S.routes.style); on('#background', S.background); on('#terrain', surface()); on('#device', stage.dataset.device);
  syncCustom();
  $('#markerSize').value = S.markerSize; $('#routeArc').value = S.routes.arc;
  $('#routesShow').checked = S.routes.show; $('#routesAnimate').checked = S.routes.animate;
  $('#showTitle').checked = S.showTitle; $('#showRail').checked = S.showRail; $('#autoRotate').checked = S.autoRotate;
}

// ---------- Editor: embed ----------
$('#device').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; stage.dataset.device = b.dataset.v; syncControls(); setTimeout(frameAll, 450); });
function configParam() {
  const lite = { ...S, logo: S.logo?.src?.startsWith('data:') ? { ...S.logo, src: '' } : S.logo, locations: S.locations.map(({ video, ...l }) => (video?.startsWith('blob:') ? l : { ...l, video })) };
  return btoa(unescape(encodeURIComponent(JSON.stringify(lite)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function updateEmbed() {
  const id = `map-${(S.title || 'map').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'embed'}`;
  $('#embedCode').value = `<div class="${id}" style="position:relative;width:100%;aspect-ratio:16/10;border-radius:12px;overflow:hidden">
  <iframe src="https://YOUR-MAP-HOST/?embed=1&config=${configParam().slice(0, 32)}…"
    title="${esc(S.title)}" loading="lazy" allow="fullscreen"
    style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>
</div>
<style>@media (max-width:640px){.${id}{aspect-ratio:4/5!important}}</style>`;
}
$('#copyEmbed').onclick = async () => {
  const full = $('#embedCode').value.replace(/config=[^"]*…/, `config=${configParam()}`);
  try { await navigator.clipboard.writeText(full); $('#copyNote').textContent = 'Copied. The map settings travel inside the link.'; }
  catch { $('#embedCode').value = full; $('#embedCode').select(); $('#copyNote').textContent = 'Select all and copy the code above.'; }
};
$('#copyJson').onclick = async () => {
  const json = JSON.stringify(S, null, 2);
  try { await navigator.clipboard.writeText(json); $('#copyNote').textContent = 'Map JSON copied.'; } catch { const t = $('#jsonBox'); t.hidden = false; t.value = json; t.select(); }
};
$('#pasteJson').onclick = () => {
  const t = $('#jsonBox');
  if (t.hidden || !t.value.trim().startsWith('{')) { t.hidden = false; t.value = ''; t.focus(); return; }
  try { const d = JSON.parse(t.value); if (!Array.isArray(d.locations)) throw 0; S = { ...DEFAULTS, ...d, locations: d.locations.map((l) => ({ id: uid(), style: null, glyph: '★', ...l })) }; t.hidden = true; save(); syncControls(); renderList(); renderScene(); frameAll(); $('#copyNote').textContent = 'Map loaded.'; }
  catch { $('#copyNote').textContent = 'That JSON could not be read. It needs a "locations" list.'; }
};

// ---------- Tabs, mode, mobile drawer ----------
// A pill that glides under the active tab.
const tabsEl = $('.editor .tabs'), tabPill = tabsEl && Object.assign(document.createElement('span'), { className: 'tab-pill' });
if (tabPill) tabsEl.prepend(tabPill);
function moveTabPill() { const t = $('.tab.is-on'); if (!tabPill || !t || !t.offsetWidth) return; tabPill.style.setProperty('--x', `${t.offsetLeft}px`); tabPill.style.setProperty('--w', `${t.offsetWidth}px`); }
new ResizeObserver(moveTabPill).observe(tabsEl || document.body);
$$('.tab').forEach((t) => t.addEventListener('click', () => {
  if (t.classList.contains('is-on')) return;
  $$('.tab').forEach((x) => { x.classList.toggle('is-on', x === t); x.setAttribute('aria-selected', x === t); });
  $$('.pane').forEach((p) => p.classList.toggle('is-on', p.dataset.pane === t.dataset.tab));
  moveTabPill();
}));
requestAnimationFrame(moveTabPill);
// Mobile editor: a bottom sheet you can drag between three heights. The globe shrinks into the
// space above it so every change is visible live.
const mobile = matchMedia('(max-width: 820px)'), editor = $('#editor');
const SNAPS = [0.34, 0.5, 0.88];
let sheetFrac = 0.5;
function syncSheet() {
  const open = mobile.matches && app.classList.contains('ed-open');
  editor.style.setProperty('--sheet-h', `${Math.round(sheetFrac * innerHeight)}px`);
  // Only the full-bleed preview sits under the floating editor; Desktop and Phone previews are already framed beside it.
  const floating = !mobile.matches && app.dataset.mode === 'edit' && !app.classList.contains('ed-hidden') && stage.dataset.device === 'fit';
  globe.setEditorInset(open ? Math.min(sheetFrac, 0.62) * innerHeight : 0, floating ? editor.offsetWidth + 14 : 0);
}
new MutationObserver(syncSheet).observe(app, { attributes: true, attributeFilter: ['class'] });
new MutationObserver(syncSheet).observe(stage, { attributes: true, attributeFilter: ['data-device'] });
requestAnimationFrame(syncSheet);
mobile.addEventListener('change', syncSheet); addEventListener('resize', syncSheet);
{
  let y0 = 0, h0 = 0, lastY = 0, lastT = 0, v = 0, dragging = false;
  const start = (e) => {
    if (!mobile.matches || e.target.closest('button, select, input')) return;
    dragging = true; y0 = lastY = e.clientY; lastT = e.timeStamp; h0 = sheetFrac * innerHeight; v = 0;
    editor.classList.add('is-dragging'); e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!dragging) return;
    v = (e.clientY - lastY) / Math.max(1, e.timeStamp - lastT); lastY = e.clientY; lastT = e.timeStamp;
    sheetFrac = Math.min(0.92, Math.max(0.22, (h0 - (e.clientY - y0)) / innerHeight));
    syncSheet();
  };
  const end = () => {
    if (!dragging) return; dragging = false; editor.classList.remove('is-dragging');
    // Snap to the nearest height, nudged by a flick; a hard flick down closes the sheet.
    const aim = sheetFrac - v * 0.25;
    if (v > 1.2 && sheetFrac < 0.4) { app.classList.remove('ed-open'); sheetFrac = 0.5; syncSheet(); return; }
    sheetFrac = SNAPS.reduce((a, b) => (Math.abs(b - aim) < Math.abs(a - aim) ? b : a));
    syncSheet();
  };
  for (const el of [$('#sheetGrip'), $('.ed-head')]) {
    el.addEventListener('pointerdown', start); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  $('#sheetGrip').addEventListener('keydown', (e) => {
    const i = SNAPS.indexOf(sheetFrac); if (e.key === 'ArrowUp' && i < 2) { sheetFrac = SNAPS[i + 1]; syncSheet(); } if (e.key === 'ArrowDown' && i > 0) { sheetFrac = SNAPS[i - 1]; syncSheet(); }
  });
}
// Desktop: the menu can be tucked away to see the map full size (remembered in this browser).
// Mobile: the sheet opens and closes as before.
const ED_KEY = 'terrafold-editor-hidden';
function setEdHidden(h) { app.classList.toggle('ed-hidden', h); try { localStorage.setItem(ED_KEY, h ? '1' : ''); } catch {} syncEdBtn(); }
const FOLD_ICON = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.5 3.5h-8v8"/><path d="M3.5 3.5l7.5 7.5"/><path d="M16.5 9v7.5H9" opacity=".45"/></svg>';
function syncEdBtn() {
  const d = !mobile.matches, b = $('#edClose'), hidden = app.classList.contains('ed-hidden');
  if (d) { if (!b.querySelector('svg')) b.innerHTML = FOLD_ICON; } else b.textContent = '✕';
  b.setAttribute('aria-label', d ? 'Hide menu' : 'Close editor'); b.title = d ? 'Fold the menu away (\\)' : '';
  const br = $('.editor .brand'); br.title = d ? (hidden ? 'Open the menu (\\)' : 'Fold the menu away (\\)') : '';
  br.setAttribute('role', d ? 'button' : ''); br.tabIndex = d ? 0 : -1;
  foldGeometry();
}
// Centre the fold on the Terrafold mark, and size the open circle to just cover the panel.
function foldGeometry() {
  const m = $('.editor .brand .tf-mark'), e = editor.getBoundingClientRect(); if (!m || !e.width) return;
  const r = m.getBoundingClientRect(), cx = r.left + r.width / 2 - e.left, cy = r.top + r.height / 2 - e.top;
  editor.style.setProperty('--cx', `${cx}px`); editor.style.setProperty('--cy', `${cy}px`);
  editor.style.setProperty('--cr', `${Math.ceil(Math.hypot(Math.max(cx, e.width - cx), Math.max(cy, e.height - cy))) + 4}px`);
  edPulse.style.setProperty('--px', `${e.left + cx}px`); edPulse.style.setProperty('--py', `${e.top + cy}px`);
}
const edPulse = app.appendChild(Object.assign(document.createElement('div'), { className: 'ed-pulse' }));
addEventListener('resize', foldGeometry);
try { if (localStorage.getItem(ED_KEY)) app.classList.add('ed-hidden'); } catch {}
syncEdBtn(); mobile.addEventListener('change', syncEdBtn);
$('#editFab').onclick = () => { app.classList.add('ed-open'); setEdHidden(false); };
$('#edClose').onclick = () => { if (mobile.matches) app.classList.remove('ed-open'); else setEdHidden(true); };
$('.editor .brand').addEventListener('click', () => { if (!mobile.matches && app.dataset.mode === 'edit') setEdHidden(!app.classList.contains('ed-hidden')); });
$('.editor .brand').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !mobile.matches) { e.preventDefault(); setEdHidden(!app.classList.contains('ed-hidden')); } });
addEventListener('keydown', (e) => { if (e.key === '\\' && !mobile.matches && app.dataset.mode === 'edit' && !e.target.closest('input, textarea, select, [contenteditable]')) setEdHidden(!app.classList.contains('ed-hidden')); });
function applyMode() {
  const embed = location.hash === '#embed' || new URLSearchParams(location.search).has('embed');
  app.dataset.mode = embed ? 'embed' : 'edit';
  if (embed) stage.dataset.device = 'fit';
}
window.addEventListener('hashchange', applyMode);

/** Where the map opens (Mikey: "users should be able to choose the starting zoom level"):
 *  whole globe, fit the places (or the chosen country), close up on the first place, or a saved view. */
function viewKind() { return S.view?.kind || (S.focus ? 'fit' : 'globe'); }
function openingView() {
  const v = S.view || {}, kind = viewKind(), z = v.zoom || 1;
  const portrait = stage.clientWidth / stage.clientHeight < 0.8, base = portrait ? 6.3 : 4.3;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  if (kind === 'custom' && v.lat != null) return { lat: v.lat, lon: v.lon, d: v.d };
  const L = S.locations;
  let x = 0, y = 0, zz = 0;
  for (const l of L) { const la = l.lat * Math.PI / 180, lo = l.lon * Math.PI / 180; x += Math.cos(la) * Math.cos(lo); y += Math.cos(la) * Math.sin(lo); zz += Math.sin(la); }
  const mean = L.length ? { lat: Math.atan2(zz, Math.hypot(x, y)) * 180 / Math.PI, lon: Math.atan2(y, x) * 180 / Math.PI } : { lat: 20, lon: 0 };
  // Altitude that fits an angular size (radians) on screen.
  const fit = (ang) => ang / (2 * Math.tan(((portrait ? 46 : 35) * Math.PI) / 360)) * (portrait ? 1.6 : 0.95);
  if (kind === 'fit' && focus.extent) { const e = focus.extent; return { lat: e.lat, lon: e.lon, d: 1 + clamp(fit(e.span * Math.PI / 180) * z, 0.0004, base - 1) }; }
  if (kind === 'first' && L.length) return { lat: L[0].lat, lon: L[0].lon, d: 1 + clamp(0.012 * z, 0.0004, base - 1) };
  if (kind === 'fit' && L.length) {
    const n = Math.hypot(x, y, zz) || 1;
    let ang = 0; for (const l of L) { const la = l.lat * Math.PI / 180, lo = l.lon * Math.PI / 180; ang = Math.max(ang, Math.acos(Math.min(1, (x * Math.cos(la) * Math.cos(lo) + y * Math.cos(la) * Math.sin(lo) + zz * Math.sin(la)) / n))); }
    return { ...mean, d: 1 + clamp(fit(Math.max(ang * 2, 0.002)) * z, 0.0004, base - 1) };
  }
  return { lat: clamp(mean.lat, -35, 45), lon: mean.lon, d: 1 + clamp((base - 1) * z, 0.0004, 7) };
}
function frameAll() {
  if (globe.flat) { if (S.locations.length) globe.frameFlat(S.locations); return; }
  const go = () => { const o = openingView(); globe.flyTo(o.lat, o.lon, o.d); };
  // A country view needs its outline first.
  if (S.focus && viewKind() === 'fit') focus.set(S.focus).then(go); else go();
}

// Map area and opening view controls.
countryNames().then((names) => { $('#focus').insertAdjacentHTML('beforeend', names.map((n) => `<option>${esc(n)}</option>`).join('')); $('#focus').value = S.focus || ''; }).catch(() => {});
$('#focus').addEventListener('change', (e) => { S.focus = e.target.value || null; save(); syncControls(); renderScene(); frameAll(); updateEmbed(); });
$('#viewKind').addEventListener('change', (e) => {
  S.view = { ...(S.view || {}), kind: e.target.value };
  if (S.view.kind === 'custom' && S.view.lat == null) saveView();
  save(); syncControls(); frameAll(); updateEmbed();
});
$('#viewZoom').addEventListener('input', (e) => { S.view = { ...(S.view || {}), zoom: +(2 ** +e.target.value).toFixed(3) }; save(); updateEmbed(); clearTimeout(viewT); viewT = setTimeout(frameAll, 250); });
let viewT;
function saveView() {
  const p = globe.camera.position, d = p.length(), n = p.clone().normalize();
  const lat = Math.asin(n.y) * 180 / Math.PI, lon = ((Math.atan2(n.z, -n.x) * 180 / Math.PI - 180 + 540) % 360) - 180;
  S.view = { ...(S.view || {}), kind: 'custom', lat: +lat.toFixed(5), lon: +lon.toFixed(5), d: +d.toFixed(6) };
}
$('#viewSave').onclick = () => { if (globe.flat) return; saveView(); save(); syncControls(); updateEmbed(); $('#viewNote').textContent = 'Saved. Visitors will open on exactly this view.'; };
$('#viewTry').onclick = () => frameAll();
function syncView() {
  const k = viewKind();
  $('#focus').value = S.focus || ''; $('#viewKind').value = k;
  $('#viewZoomRow').hidden = k === 'custom';
  $('#viewZoom').value = Math.log2(S.view?.zoom || 1).toFixed(1);
  if (k !== 'custom') $('#viewNote').textContent = '';
}

// ---------- Boot ----------
applyMode();
pro.init({
  S: () => S, isPro, save, renderScene, renderList: (id) => renderList(id), syncControls, updateEmbed, select, selected: () => selected, frameAll, toast, startTrial,
  globe: () => globe, stage: () => stage, app: () => app, pal,
  newLocation: (l) => ({ id: uid(), style: null, glyph: '★', building: l.building || suggestFor(l.city), ...l }),
  openMap(st) {
    pro.onSave();
    S = st ? { ...DEFAULTS, ...st } : { ...fromPreset('blank'), plan: S.plan, mapId: null };
    selected = null; save(); syncControls(); renderList(); renderScene(); frameAll(); updateEmbed();
  },
});
if (app.dataset.mode === 'embed') pro.guard();
syncControls();
renderList();
renderScene();
updateEmbed();
// Globe thumbnails in the Style tab
$$('.g-satellite').forEach((n) => (n.style.backgroundImage = `radial-gradient(circle at 35% 30%, transparent 40%, rgba(0,0,0,.35)), url(${BASE}tex/earth-blue-marble.jpg)`));
$$('.g-relief').forEach((n) => (n.style.background = 'radial-gradient(circle at 35% 30%, #fff, #d9d3c8 70%, #b9b1a3)'));
$$('.g-engraved').forEach((n) => (n.style.background = 'repeating-linear-gradient(0deg, transparent 0 3px, rgba(90,70,40,.18) 3px 4px), radial-gradient(circle at 35% 30%, #efe3c8, #cdbf9c)'));
$$('.g-dots').forEach((n) => (n.style.background = 'radial-gradient(circle, rgba(255,255,255,.75) 1.2px, transparent 1.6px) 0 0 / 6px 6px, radial-gradient(circle at 35% 30%, #2a3a55, #0f1d31)'));
$$('.g-atlas').forEach((n) => (n.style.background = 'repeating-linear-gradient(0deg, transparent 0 9px, rgba(0,0,0,.08) 9px 10px), repeating-linear-gradient(90deg, transparent 0 9px, rgba(0,0,0,.08) 9px 10px), radial-gradient(circle at 35% 30%, #f3efe6, #d6cfc2)'));
// Opening: get everything ready while the loader shows, then fade the globe in and glide slowly
// to the map's places; markers drift in one by one once the camera is nearly there.
// Failsafe: whatever goes wrong while loading (a texture, a slow device), the globe still appears.
let revealed = false;
const reveal = () => { if (revealed) return false; revealed = true; $('#loading').classList.add('done'); $('#gl').classList.add('is-in'); $('#markers').classList.add('is-in'); return true; };
setTimeout(reveal, 6000);
globe.ready.catch((e) => console.warn('globe textures', e)).then(async () => {
  try { await Promise.race([globe.warm(), new Promise((r) => setTimeout(r, 3000))]); } catch (e) { console.warn('warm', e); }
  if (!reveal()) return;
  if (globe.flat) { frameAll(); return; }
  if (S.focus) await Promise.race([focus.set(S.focus), new Promise((r) => setTimeout(r, 2500))]);
  const { lat, lon, d } = openingView();
  const aim = (la, lo, r) => { const v = llToVec(la, lo); return { lat: Math.asin(v.y / v.length()), lon: Math.atan2(v.x, v.z), r }; };
  const now = performance.now(), dur = 3200;
  globe.spin.intro(aim(lat - 8, lon - 40, Math.max(d, 1.4) + 1.6), aim(lat, lon, d), dur);
  globe.idleSince = now + dur + 2000;
  layer.rebirth(now + dur * 0.55);
  globe.regrow(now + dur * 0.55);
  for (const r of globe.routes) r.start = now + dur * 0.75;
});

// Load any 3D models this map uses.
ensure(S.models);
