// Pro tools: spreadsheet import and sheet sync, map search and filters, analytics, exports,
// brand kit, multiple maps and team, lead capture, scheduling, languages and protected embeds.
// Anything that needs a server (shared analytics, invites, licence checks) runs locally here
// and has a clear hook (webhook / endpoint) for the hosted version.
import { CITIES } from './data.js';
import { status } from './hours.js';
import * as cloud from './cloud.js';

let C; // context from main.js
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = () => C.S();
const pro = () => C.isPro();
const today = () => new Date().toISOString().slice(0, 10);
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------------------------------------------------------------- Languages
const STR = {
  en: { of: 'of', prev: '← Previous', next: 'Next →', date: 'Date', hours: 'Hours', times: 'Times', address: 'Address', phone: 'Phone', call: 'Call', directions: 'Directions', enquire: 'Enquire', send: 'Send', sent: 'Thanks! Your message is on its way.', name: 'Your name', email: 'Email', tel: 'Phone (optional)', message: 'Message', search: 'Search locations', near: 'Near me', openNow: 'Open now', closed: 'Closed', opens: 'opens', until: 'until', tomorrow: 'tomorrow', reviews: 'Reviews', bookOn: 'Book on', alsoBook: 'Also book on', from: 'From', perNight: 'per night', checkin: 'Check-in', learn: 'Learn more', none: 'No matches', all: 'All', away: 'away', locating: 'Finding you…', noGeo: 'Location is off in this browser.' },
  fr: { of: 'sur', prev: '← Précédent', next: 'Suivant →', date: 'Date', hours: 'Horaires', times: 'Heures', address: 'Adresse', phone: 'Téléphone', call: 'Appeler', directions: 'Itinéraire', enquire: 'Nous contacter', send: 'Envoyer', sent: 'Merci ! Votre message est envoyé.', name: 'Votre nom', email: 'E-mail', tel: 'Téléphone (facultatif)', message: 'Message', search: 'Rechercher un lieu', near: 'Près de moi', openNow: 'Ouvert', closed: 'Fermé', opens: 'ouvre', until: "jusqu'à", tomorrow: 'demain', reviews: 'Avis', bookOn: 'Réserver sur', alsoBook: 'Aussi sur', from: 'Dès', perNight: 'par nuit', checkin: 'Arrivée', learn: 'En savoir plus', none: 'Aucun résultat', all: 'Tous', away: '', locating: 'Localisation…', noGeo: 'La localisation est désactivée.' },
  es: { of: 'de', prev: '← Anterior', next: 'Siguiente →', date: 'Fecha', hours: 'Horario', times: 'Horas', address: 'Dirección', phone: 'Teléfono', call: 'Llamar', directions: 'Cómo llegar', enquire: 'Consultar', send: 'Enviar', sent: '¡Gracias! Tu mensaje está en camino.', name: 'Tu nombre', email: 'Correo', tel: 'Teléfono (opcional)', message: 'Mensaje', search: 'Buscar ubicaciones', near: 'Cerca de mí', openNow: 'Abierto', closed: 'Cerrado', opens: 'abre', until: 'hasta', tomorrow: 'mañana', reviews: 'Reseñas', bookOn: 'Reservar en', alsoBook: 'También en', from: 'Desde', perNight: 'por noche', checkin: 'Entrada', learn: 'Más información', none: 'Sin resultados', all: 'Todos', away: '', locating: 'Buscándote…', noGeo: 'La ubicación está desactivada.' },
  de: { of: 'von', prev: '← Zurück', next: 'Weiter →', date: 'Datum', hours: 'Öffnungszeiten', times: 'Zeiten', address: 'Adresse', phone: 'Telefon', call: 'Anrufen', directions: 'Route', enquire: 'Anfragen', send: 'Senden', sent: 'Danke! Ihre Nachricht ist unterwegs.', name: 'Ihr Name', email: 'E-Mail', tel: 'Telefon (optional)', message: 'Nachricht', search: 'Orte suchen', near: 'In meiner Nähe', openNow: 'Geöffnet', closed: 'Geschlossen', opens: 'öffnet', until: 'bis', tomorrow: 'morgen', reviews: 'Bewertungen', bookOn: 'Buchen bei', alsoBook: 'Auch bei', from: 'Ab', perNight: 'pro Nacht', checkin: 'Check-in', learn: 'Mehr erfahren', none: 'Keine Treffer', all: 'Alle', away: 'entfernt', locating: 'Standort wird gesucht…', noGeo: 'Standort ist deaktiviert.' },
  it: { of: 'di', prev: '← Precedente', next: 'Successivo →', date: 'Data', hours: 'Orari', times: 'Orari', address: 'Indirizzo', phone: 'Telefono', call: 'Chiama', directions: 'Indicazioni', enquire: 'Richiedi info', send: 'Invia', sent: 'Grazie! Il messaggio è stato inviato.', name: 'Il tuo nome', email: 'Email', tel: 'Telefono (facoltativo)', message: 'Messaggio', search: 'Cerca luoghi', near: 'Vicino a me', openNow: 'Aperto', closed: 'Chiuso', opens: 'apre', until: 'fino alle', tomorrow: 'domani', reviews: 'Recensioni', bookOn: 'Prenota su', alsoBook: 'Anche su', from: 'Da', perNight: 'a notte', checkin: 'Check-in', learn: 'Scopri di più', none: 'Nessun risultato', all: 'Tutti', away: '', locating: 'Ricerca posizione…', noGeo: 'La posizione è disattivata.' },
  pt: { of: 'de', prev: '← Anterior', next: 'Seguinte →', date: 'Data', hours: 'Horário', times: 'Horas', address: 'Morada', phone: 'Telefone', call: 'Ligar', directions: 'Direções', enquire: 'Pedir informação', send: 'Enviar', sent: 'Obrigado! A sua mensagem foi enviada.', name: 'O seu nome', email: 'Email', tel: 'Telefone (opcional)', message: 'Mensagem', search: 'Procurar locais', near: 'Perto de mim', openNow: 'Aberto', closed: 'Fechado', opens: 'abre', until: 'até', tomorrow: 'amanhã', reviews: 'Avaliações', bookOn: 'Reservar em', alsoBook: 'Também em', from: 'Desde', perNight: 'por noite', checkin: 'Check-in', learn: 'Saber mais', none: 'Sem resultados', all: 'Todos', away: '', locating: 'A localizar…', noGeo: 'A localização está desligada.' },
  nl: { of: 'van', prev: '← Vorige', next: 'Volgende →', date: 'Datum', hours: 'Openingstijden', times: 'Tijden', address: 'Adres', phone: 'Telefoon', call: 'Bellen', directions: 'Route', enquire: 'Vraag aan', send: 'Versturen', sent: 'Bedankt! Je bericht is onderweg.', name: 'Je naam', email: 'E-mail', tel: 'Telefoon (optioneel)', message: 'Bericht', search: 'Locaties zoeken', near: 'Bij mij', openNow: 'Nu open', closed: 'Gesloten', opens: 'opent', until: 'tot', tomorrow: 'morgen', reviews: 'Reviews', bookOn: 'Boek via', alsoBook: 'Ook via', from: 'Vanaf', perNight: 'per nacht', checkin: 'Inchecken', learn: 'Meer info', none: 'Geen resultaten', all: 'Alle', away: '', locating: 'Locatie zoeken…', noGeo: 'Locatie staat uit.' },
  ja: { of: '/', prev: '← 前へ', next: '次へ →', date: '日付', hours: '営業時間', times: '時間', address: '住所', phone: '電話', call: '電話する', directions: '経路', enquire: 'お問い合わせ', send: '送信', sent: 'ありがとうございます。送信しました。', name: 'お名前', email: 'メール', tel: '電話（任意）', message: 'メッセージ', search: '場所を検索', near: '現在地の近く', openNow: '営業中', closed: '営業時間外', opens: '開店', until: 'まで', tomorrow: '明日', reviews: 'レビュー', bookOn: '予約', alsoBook: 'その他の予約', from: '最低', perNight: '1泊', checkin: 'チェックイン', learn: '詳しく見る', none: '該当なし', all: 'すべて', away: '', locating: '現在地を取得中…', noGeo: '位置情報がオフです。' },
  zh: { of: '/', prev: '← 上一个', next: '下一个 →', date: '日期', hours: '营业时间', times: '时间', address: '地址', phone: '电话', call: '致电', directions: '路线', enquire: '咨询', send: '发送', sent: '谢谢！消息已发送。', name: '姓名', email: '邮箱', tel: '电话（可选）', message: '留言', search: '搜索地点', near: '我附近', openNow: '营业中', closed: '已打烊', opens: '开门', until: '至', tomorrow: '明天', reviews: '评价', bookOn: '预订', alsoBook: '其他预订', from: '起价', perNight: '每晚', checkin: '入住', learn: '了解更多', none: '无结果', all: '全部', away: '', locating: '正在定位…', noGeo: '定位已关闭。' },
};
export const LANG_NAMES = { auto: "Visitor's language", en: 'English', fr: 'Français', es: 'Español', de: 'Deutsch', it: 'Italiano', pt: 'Português', nl: 'Nederlands', ja: '日本語', zh: '中文' };
export function lang() {
  const l = (pro() && S().lang) || 'en';
  if (l !== 'auto') return STR[l] ? l : 'en';
  const n = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return STR[n] ? n : 'en';
}
export const t = (k) => (STR[lang()] || STR.en)[k] ?? STR.en[k] ?? k;
/** Translate the opening-hours status line from hours.js, and localise weekday names. */
export function tStatus(text) {
  const L = lang(); if (L === 'en') return text;
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const fmt = new Intl.DateTimeFormat(L, { weekday: 'long' });
  let out = text.replace('Open now', t('openNow')).replace('Closed', t('closed')).replace('opens', t('opens')).replace('until', t('until')).replace('tomorrow', t('tomorrow'));
  days.forEach((d, i) => { out = out.replace(d, fmt.format(new Date(2024, 0, 1 + i))); });
  return out;
}
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const miles = () => /^en-(US|GB|LR|MM)$/i.test(navigator.language || '');
const distText = (d) => { const L = lang(); if (miles()) { const m = d * 0.621371; return `${m < 10 ? m.toFixed(1) : Math.round(m).toLocaleString(L)} mi`; } return `${d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString(L)} km`; };

// ---------------------------------------------------------------- Scheduling and filters
export function scheduled(l, d = today()) { return !pro() || ((!l.from || d >= l.from) && (!l.until || d <= l.until)); }
export function scheduleNote(l) {
  if (!pro() || (!l.from && !l.until)) return '';
  const d = today(), f = (x) => new Date(x + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  if (l.from && d < l.from) return `Shows from ${f(l.from)}`;
  if (l.until && d > l.until) return 'Ended, hidden';
  return l.until ? `Until ${f(l.until)}` : '';
}
const tagsOf = (l) => (l.tags || '').split(',').map((x) => x.trim()).filter(Boolean);
const finder = { q: '', tags: new Set(), open: false, me: null };
const finderOn = () => pro() && S().finder && (S().finder.search || S().finder.filters || S().finder.nearest);
function passesFilters(l) {
  if (!pro() || !S().finder?.filters) return true;
  if (finder.tags.size && !tagsOf(l).some((x) => finder.tags.has(x))) return false;
  if (finder.open) { const st = status(l.hours, l.lat, l.lon); if (!st?.open) return false; }
  return true;
}
/** Locations that show on the map right now. */
export const visible = (list) => list.filter((l) => scheduled(l) && passesFilters(l));

// ---------------------------------------------------------------- Analytics
const statKey = () => `terrafold-stats:${S().mapId || 'default'}`;
export function track(type, id) {
  // Hosted embed: counted on the server, shared with the whole team.
  if (S().hosted && S().cloudId) { cloud.beacon(S().cloudId, type, id); return; }
  if (cloud.signedIn() && C.app().dataset.mode === 'edit') return; // your own editing isn't a visit
  const all = ls.get(statKey(), {}), d = today(), day = (all[d] ||= { v: 0 });
  if (type === 'view') day.v++; else { (day[type] ||= {}); day[type][id] = (day[type][id] || 0) + 1; }
  ls.set(statKey(), all);
  const ep = pro() && S().analytics?.endpoint;
  if (ep && /^https:\/\//.test(ep)) {
    const l = S().locations.find((x) => x.id === id);
    try { navigator.sendBeacon(ep, JSON.stringify({ map: S().title, mapId: S().mapId, event: type, location: l?.name, city: l?.city, at: new Date().toISOString() })); } catch {}
  }
}
function sampleStats(days) {
  // Believable demo numbers, steady per map so the dashboard doesn't jump around.
  let seed = [...(S().title || 'x')].reduce((a, c) => a + c.charCodeAt(0), 7);
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = {}, locs = S().locations;
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(Date.now() - i * 864e5), wk = [0, 6].includes(dt.getDay()) ? 1.35 : 1;
    const v = Math.round((180 + rnd() * 140) * wk * (1 + (days - i) / days * 0.4)), day = { v, s: {}, cta: {}, call: {}, book: {}, dir: {}, lead: {} };
    locs.forEach((l, k) => { const w = 1 / (1 + k * 0.35); const s = Math.round(v * 0.22 * w * (0.6 + rnd() * 0.8)); day.s[l.id] = s; day.cta[l.id] = Math.round(s * (0.18 + rnd() * 0.1)); day.dir[l.id] = Math.round(s * 0.09 * rnd()); day.call[l.id] = l.phone ? Math.round(s * 0.05 * rnd()) : 0; day.lead[l.id] = rnd() < 0.18 ? 1 : 0; });
    out[dt.toISOString().slice(0, 10)] = day;
  }
  return out;
}
let statRange = 7, statSample = false, statSeq = 0;
const serverStats = () => cloud.signedIn() && S().cloudId && cloud.ws()?.features?.analytics;
async function drawStats() {
  const box = $('#proStats'); if (!box) return;
  let data;
  if (statSample) data = sampleStats(statRange);
  else if (serverStats()) {
    const seq = ++statSeq;
    try { data = await cloud.stats(S().cloudId, statRange); } catch (e) { data = {}; }
    if (seq !== statSeq) return;
  } else data = cloud.signedIn() ? {} : ls.get(statKey(), {});
  const days = [...Array(statRange)].map((_, i) => new Date(Date.now() - (statRange - 1 - i) * 864e5).toISOString().slice(0, 10));
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  let views = 0, opens = 0, clicks = 0, leads = 0; const per = {};
  const series = days.map((d) => {
    const x = data[d] || {}; views += x.v || 0; opens += sum(x.s); clicks += sum(x.cta) + sum(x.call) + sum(x.book) + sum(x.dir); leads += sum(x.lead);
    for (const k of ['s', 'cta', 'call', 'book', 'dir', 'lead']) for (const [id, n] of Object.entries(x[k] || {})) { const p = (per[id] ||= { s: 0, c: 0, lead: 0 }); if (k === 's') p.s += n; else if (k === 'lead') p.lead += n; else p.c += n; }
    return x.v || 0;
  });
  const max = Math.max(1, ...series), W = 300, H = 64, bw = W / series.length;
  const bars = series.map((v, i) => `<rect x="${(i * bw + bw * 0.15).toFixed(1)}" y="${(H - (v / max) * (H - 4)).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${((v / max) * (H - 4)).toFixed(1)}" rx="2"><title>${d8(days[i])}: ${v} views</title></rect>`).join('');
  const rows = S().locations.map((l) => ({ l, ...(per[l.id] || { s: 0, c: 0, lead: 0 }) })).sort((a, b) => b.s - a.s).slice(0, 6);
  const top = Math.max(1, ...rows.map((r) => r.s));
  box.innerHTML = `<div class="st-kpis">
      <div><b>${views.toLocaleString()}</b><span>Map views</span></div><div><b>${opens.toLocaleString()}</b><span>Place opens</span></div>
      <div><b>${clicks.toLocaleString()}</b><span>Button clicks</span></div><div><b>${leads.toLocaleString()}</b><span>Enquiries</span></div></div>
    <svg class="st-bars" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Map views per day">${bars}</svg>
    <div class="st-axis"><span>${d8(days[0])}</span><span>${d8(days[days.length - 1])}</span></div>
    <table class="st-top"><thead><tr><th>Top places</th><th>Opens</th><th>Clicks</th></tr></thead><tbody>${rows.map((r) => `<tr><td><i style="--w:${(r.s / top) * 100}%"></i><span>${esc(r.l.name)}</span></td><td>${r.s}</td><td>${r.c}</td></tr>`).join('') || '<tr><td colspan="3">No data yet</td></tr>'}</tbody></table>`;
}
const d8 = (d) => new Date(d + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

// ---------------------------------------------------------------- Card extras (directions, enquiry form)
export function cardActions(l) {
  if (!pro()) return '';
  const dir = `<a class="btn ghost dir" data-track="dir" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lon}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3 21l9-4 9 4z"/></svg>${esc(t('directions'))}</a>`;
  const lead = S().lead?.on ? `<button class="btn ghost enq" type="button" data-enquire>${esc(S().lead.label || t('enquire'))}</button>` : '';
  return dir + lead;
}
function leadForm(l) {
  const f = S().lead || {};
  return `<form class="lead-form" data-for="${l.id}">
    <input name="name" required placeholder="${esc(t('name'))}" autocomplete="name">
    <input name="email" type="email" required placeholder="${esc(t('email'))}" autocomplete="email">
    ${f.phone ? `<input name="phone" type="tel" placeholder="${esc(t('tel'))}" autocomplete="tel">` : ''}
    <textarea name="message" rows="3" placeholder="${esc(t('message'))}"></textarea>
    <button class="btn cta">${esc(t('send'))}</button></form>`;
}
async function sendLead(form) {
  const l = S().locations.find((x) => x.id === form.dataset.for), f = S().lead || {}, d = Object.fromEntries(new FormData(form));
  const payload = { map: S().title, location: l?.name, city: l?.city, ...d, at: new Date().toISOString() };
  form.querySelector('button').disabled = true;
  try {
    if (/^https:\/\//.test(f.webhook || '')) await fetch(f.webhook, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(payload) });
    else if (f.email) location.href = `mailto:${encodeURIComponent(f.email)}?subject=${encodeURIComponent(`Enquiry: ${l?.name || S().title}`)}&body=${encodeURIComponent(`${d.message || ''}\n\n${d.name} · ${d.email}${d.phone ? ' · ' + d.phone : ''}`)}`;
  } catch (e) { console.warn('lead', e); }
  track('lead', l?.id);
  form.outerHTML = `<p class="lead-ok">${esc(t('sent'))}</p>`;
}

// ---------------------------------------------------------------- Finder on the map
function drawFinder() {
  let el = $('#finder');
  if (!finderOn() || C.app().dataset.mode === 'edit' && false) { el?.remove(); return; }
  if (!el) { el = Object.assign(document.createElement('div'), { id: 'finder', className: 'finder' }); C.stage().appendChild(el); bindFinder(el); }
  const f = S().finder, tags = [...new Set(S().locations.filter(scheduled).flatMap(tagsOf))];
  const hasHours = S().locations.some((l) => status(l.hours, l.lat, l.lon));
  el.innerHTML = `${f.search || f.nearest ? `<div class="fd-box">${f.search ? `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="fdQ" placeholder="${esc(t('search'))}" value="${esc(finder.q)}" autocomplete="off">` : ''}${f.nearest ? `<button class="fd-near" type="button" title="${esc(t('near'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7.5"/></svg>${f.search ? '' : `<span>${esc(t('near'))}</span>`}</button>` : ''}</div>` : ''}
    <ul class="fd-res" id="fdRes" hidden></ul>
    ${f.filters && (tags.length || hasHours) ? `<div class="fd-chips">${hasHours ? `<button data-open class="${finder.open ? 'is-on' : ''}">${esc(t('openNow'))}</button>` : ''}${tags.map((x) => `<button data-tag="${esc(x)}" class="${finder.tags.has(x) ? 'is-on' : ''}">${esc(x)}</button>`).join('')}</div>` : ''}`;
}
function results(list) {
  const ul = $('#fdRes'); if (!ul) return;
  ul.hidden = !list;
  if (!list) return;
  ul.innerHTML = list.length ? list.slice(0, 7).map(({ l, d }) => `<li data-id="${l.id}"><b>${esc(l.name)}</b><small>${esc(l.city || '')}${d != null ? ` · ${distText(d)}${t('away') ? ' ' + t('away') : ''}` : ''}</small></li>`).join('') : `<li class="none">${esc(t('none'))}</li>`;
}
function bindFinder(el) {
  el.addEventListener('input', (e) => {
    if (e.target.id !== 'fdQ') return;
    finder.q = e.target.value; const q = finder.q.trim().toLowerCase();
    if (!q) { results(finder.me ? near() : null); return; }
    results(visible(S().locations).filter((l) => `${l.name} ${l.city} ${l.info} ${l.tags || ''}`.toLowerCase().includes(q)).map((l) => ({ l, d: finder.me ? km(finder.me, l) : null })));
  });
  el.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-id]'); if (li) { C.select(li.dataset.id, true); results(null); return; }
    if (e.target.closest('.fd-near')) {
      if (!navigator.geolocation) { C.toast(t('noGeo')); return; }
      C.toast(t('locating'));
      navigator.geolocation.getCurrentPosition((p) => { finder.me = { lat: p.coords.latitude, lon: p.coords.longitude }; const n = near(); results(n); if (n[0]) C.select(n[0].l.id, true); }, () => C.toast(t('noGeo')), { timeout: 10000, maximumAge: 300000 });
      return;
    }
    const c = e.target.closest('.fd-chips button'); if (!c) return;
    if (c.hasAttribute('data-open')) finder.open = !finder.open;
    else { const x = c.dataset.tag; finder.tags.has(x) ? finder.tags.delete(x) : finder.tags.add(x); }
    C.renderScene();
  });
  el.addEventListener('focusout', () => setTimeout(() => { if (!el.contains(document.activeElement)) results(null); }, 200));
}
const near = () => visible(S().locations).map((l) => ({ l, d: km(finder.me, l) })).sort((a, b) => a.d - b.d);

// ---------------------------------------------------------------- Exports (PNG and fly-through video)
function compose(out, k) {
  const g = C.globe(), st = C.stage(), w = st.clientWidth, h = st.clientHeight, p = C.pal();
  out.width = Math.round(w * k); out.height = Math.round(h * k);
  const x = out.getContext('2d');
  // Backdrop
  if (S().background === 'clear') x.clearRect(0, 0, out.width, out.height);
  else { const gr = x.createRadialGradient(out.width / 2, out.height * 0.38, 0, out.width / 2, out.height * 0.38, Math.max(out.width, out.height) * 0.8); gr.addColorStop(0, p.bg[0]); gr.addColorStop(1, p.bg[1]); x.fillStyle = S().background === 'solid' ? p.bg[0] : gr; x.fillRect(0, 0, out.width, out.height); }
  // Globe: render now (the WebGL buffer is only readable in the same task as the render).
  const dpr = g.renderer.getPixelRatio(), want = k;
  if (Math.abs(dpr - want) > 0.01) g.renderer.setPixelRatio(want);
  g.renderer.setSize(w, h, false);
  g.renderer.render(g.scene, g.camera);
  x.drawImage(g.renderer.domElement, 0, 0, out.width, out.height);
  if (Math.abs(dpr - want) > 0.01) { g.renderer.setPixelRatio(dpr); g.renderer.setSize(w, h, false); }
  x.scale(k, k);
  // Places: pin and label
  const font = (wt, px, fam) => `${wt} ${px}px ${fam}`;
  const disp = p.display || 'Georgia', body = p.body || 'Inter, sans-serif';
  for (const l of visible(S().locations)) {
    const pt = g.project(g.P(l.lat, l.lon), {}); if (pt.facing < 0.08 || pt.z > 1) continue;
    const a = Math.min(1, (pt.facing - 0.08) * 6);
    x.globalAlpha = a; x.fillStyle = p.accent; x.strokeStyle = '#fff'; x.lineWidth = 2;
    x.beginPath(); x.arc(pt.x, pt.y, 5, 0, Math.PI * 2); x.fill(); x.stroke();
    x.font = font(500, 13, body); const tw = x.measureText(l.name).width;
    const bx = pt.x - tw / 2 - 9, by = pt.y - 38, bw2 = tw + 18;
    x.fillStyle = p.card || 'rgba(255,255,255,.94)'; x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 10; x.shadowOffsetY = 3;
    x.beginPath(); x.roundRect(bx, by, bw2, 24, 7); x.fill(); x.shadowColor = 'transparent';
    x.fillStyle = p.cardInk || p.ink || '#16181B'; x.textBaseline = 'middle'; x.fillText(l.name, bx + 9, by + 12.5);
    x.strokeStyle = x.fillStyle; x.globalAlpha = a * 0.35; x.lineWidth = 1; x.beginPath(); x.moveTo(pt.x, by + 24); x.lineTo(pt.x, pt.y - 6); x.stroke();
  }
  x.globalAlpha = 1;
  // Title, subtitle and logo
  let ty = 28; const L = S().logo, logo = $('#logo');
  if (pro() && L?.src && logo?.complete && logo.naturalWidth) {
    const hh = { s: 28, m: 44, l: 68 }[L.size || 'm'], ww = Math.min(240, (logo.naturalWidth / logo.naturalHeight) * hh);
    try { const lx = L.pos === 'tr' ? w - 32 - ww : 32, ly = L.pos === 'bl' ? h - 76 - hh : 28; x.drawImage(logo, lx, ly, ww, hh); if (L.pos === 'title') ty += hh + 14; } catch {}
  }
  if (S().showTitle) {
    x.fillStyle = p.ink || '#16181B'; x.textBaseline = 'top';
    x.font = font(400, Math.max(30, Math.min(52, w * 0.044)), disp); x.fillText(S().title || '', 32, ty);
    x.fillStyle = p.muted || 'rgba(0,0,0,.55)'; x.font = font(400, 14, body); x.fillText(S().subtitle || '', 32, ty + Math.max(30, Math.min(52, w * 0.044)) + 10);
  }
  if (S().plan === 'lite') { x.font = font(500, 11, body); x.fillStyle = p.muted || '#777'; x.textAlign = 'right'; x.fillText('Made with Terrafold', w - 16, h - 22); x.textAlign = 'left'; }
  try { out.getContext('2d').canvas.toDataURL; } catch {}
  return out;
}
const slug = () => (S().title || 'map').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'map';
function download(blob, name) { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function exportPng(k) {
  if (!pro()) C.startTrial();
  const c = compose(document.createElement('canvas'), k);
  c.toBlob((b) => { if (b) download(b, `${slug()}-${c.width}x${c.height}.png`); else C.toast('Export failed: a logo link from another site blocked it. Upload the logo instead.'); }, 'image/png');
}
let rec = null;
async function exportVideo() {
  if (!pro()) C.startTrial();
  if (rec) { rec.stop = true; return; }
  const list = visible(S().locations); if (!list.length) { C.toast('Add a location first.'); return; }
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = types.find((m) => window.MediaRecorder?.isTypeSupported?.(m));
  if (!mime) { C.toast('This browser cannot record video. Try Chrome or Safari.'); return; }
  const cv = document.createElement('canvas'), k = Math.min(2, 1920 / C.stage().clientWidth);
  compose(cv, k);
  const mr = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 8e6 }), chunks = [];
  mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => (mr.onstop = r));
  rec = { stop: false }; const btn = $('#exVideo'), label = btn.textContent;
  const g = C.globe(), wasRot = g.autoRotate; g.autoRotate = false;
  C.select(null); mr.start(250);
  let raf; const loop = () => { compose(cv, k); raf = requestAnimationFrame(loop); }; loop();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    C.frameAll(); await wait(1800);
    for (let i = 0; i < list.length && !rec.stop; i++) {
      btn.textContent = `Recording ${i + 1} of ${list.length}… Stop`;
      g.flyTo(list[i].lat, list[i].lon, 2.4); await wait(2600);
    }
    if (!rec.stop) { C.frameAll(); await wait(2200); }
  } finally {
    cancelAnimationFrame(raf); mr.stop(); await done; g.autoRotate = wasRot; rec = null; btn.textContent = label;
  }
  download(new Blob(chunks, { type: mime.split(';')[0] }), `${slug()}-flythrough.${mime.includes('mp4') ? 'mp4' : 'webm'}`);
}

// ---------------------------------------------------------------- CSV import, export and Google Sheet sync
export function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  const delim = (text.split('\n')[0].match(/\t/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? '\t' : (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true; else if (c === delim) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
const COLS = {
  name: ['name', 'title', 'location', 'store', 'venue', 'place'], city: ['city', 'town'], info: ['address', 'info', 'details', 'street'], lat: ['lat', 'latitude'], lon: ['lon', 'lng', 'long', 'longitude'],
  date: ['date', 'when'], desc: ['description', 'desc', 'about', 'notes'], url: ['url', 'link', 'website'], cta: ['button', 'cta', 'button label'], phone: ['phone', 'telephone', 'tel'],
  tags: ['tags', 'category', 'categories', 'type'], from: ['from', 'start', 'show from', 'starts'], until: ['until', 'end', 'ends', 'show until'], building: ['building'], glyph: ['emoji', 'glyph', 'icon'],
  bookings: ['booking', 'bookings', 'booking links'], hoursAll: ['hours', 'opening hours'],
};
const DAYCOLS = [['mon', 'monday'], ['tue', 'tuesday'], ['wed', 'wednesday'], ['thu', 'thursday'], ['fri', 'friday'], ['sat', 'saturday'], ['sun', 'sunday']];
const isoDate = (v) => { if (!v) return ''; if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v; const d = new Date(v); return isNaN(d) ? '' : d.toISOString().slice(0, 10); };
/** Rows → locations. Positions come from lat/lon columns, or from the city via the built-in city list. */
export function rowsToLocations(rows) {
  const head = rows[0].map((h) => h.trim().toLowerCase()), idx = {};
  for (const [k, names] of Object.entries(COLS)) { const i = head.findIndex((h) => names.includes(h)); if (i >= 0) idx[k] = i; }
  const dayIdx = DAYCOLS.map((n) => head.findIndex((h) => n.includes(h)));
  const out = [], missed = [];
  rows.slice(1).forEach((r, n) => {
    const v = (k) => (idx[k] != null ? (r[idx[k]] || '').trim() : '');
    const name = v('name') || v('city'); if (!name) return;
    let lat = parseFloat(v('lat')), lon = parseFloat(v('lon')), city = v('city');
    if (!(isFinite(lat) && isFinite(lon))) {
      const want = (city || name).toLowerCase(), c = CITIES.find((x) => x.name.toLowerCase() === want) || CITIES.find((x) => want.startsWith(x.name.toLowerCase()) || want.includes(x.name.toLowerCase()));
      if (!c) { missed.push(`row ${n + 2} (${name})`); return; }
      lat = c.lat; lon = c.lon; city ||= c.name;
    }
    const l = { name, city, lat, lon, info: v('info'), date: v('date'), desc: v('desc'), url: v('url'), cta: v('cta') || (v('url') ? 'Learn more' : ''), phone: v('phone'), tags: v('tags'), from: isoDate(v('from')), until: isoDate(v('until')), bookings: v('bookings') };
    if (v('building')) l.building = v('building'); if (v('glyph')) l.glyph = v('glyph');
    if (dayIdx.some((i) => i >= 0)) l.hours = dayIdx.map((i) => (i >= 0 ? (r[i] || '').trim() : ''));
    else if (v('hoursAll')) l.hours = Array(7).fill(v('hoursAll'));
    out.push(l);
  });
  return { locations: out, missed };
}
function toCSV() {
  const H = ['name', 'city', 'address', 'lat', 'lon', 'date', 'description', 'link', 'button', 'phone', 'tags', 'from', 'until', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'building'];
  const q = (s) => { s = String(s ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [H.join(','), ...S().locations.map((l) => [l.name, l.city, l.info, l.lat, l.lon, l.date, l.desc, l.url, l.cta, l.phone, l.tags, l.from, l.until, ...[0, 1, 2, 3, 4, 5, 6].map((d) => (l.hours || [])[d] || ''), l.building].map(q).join(','))].join('\n');
}
export function sheetCsvUrl(u) {
  u = (u || '').trim();
  if (/output=csv|format=csv/.test(u)) return u;
  const m = u.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/); if (!m) return /^https:\/\//.test(u) ? u : '';
  const gid = (u.match(/[#&?]gid=(\d+)/) || [])[1] || '0';
  return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv&gid=${gid}`;
}
/** Merge imported rows in, keeping ids, buildings and marker choices for places that already exist. */
function applyImport(locs, mode) {
  const s = S(), key = (l) => `${(l.name || '').toLowerCase()}|${(l.city || '').toLowerCase()}`;
  const old = new Map(s.locations.map((l) => [key(l), l]));
  const merged = locs.map((l) => { const o = old.get(key(l)); return o ? { ...o, ...Object.fromEntries(Object.entries(l).filter(([, v]) => v !== '' && v != null)) } : C.newLocation(l); });
  s.locations = mode === 'add' ? [...s.locations, ...merged.filter((l) => !s.locations.includes(l))] : merged;
  C.save(); C.renderList(); C.renderScene(); C.updateEmbed();
}
async function fetchSheet(url) {
  const r = await fetch(sheetCsvUrl(url), { cache: 'no-store' }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const text = await r.text(); if (/^\s*</.test(text)) throw new Error('The sheet is not public. Share it as "Anyone with the link can view".');
  return rowsToLocations(parseCSV(text));
}
let syncT;
async function syncSheet(quiet) {
  const sh = S().sheet; if (!pro() || !sh?.url || !sh.sync) return;
  try { const { locations, missed } = await fetchSheet(sh.url); if (locations.length) applyImport(locations, 'replace'); S().sheet.last = new Date().toISOString(); C.save(); if (!quiet) note(`Synced ${locations.length} locations from the sheet.${missed.length ? ` Skipped ${missed.join(', ')}: add lat and lon columns for those.` : ''}`); }
  catch (e) { if (!quiet) note(`Couldn't read the sheet: ${e.message}`); }
}
const note = (m) => { const n = $('#imNote'); if (n) n.textContent = m; };

// ---------------------------------------------------------------- Brand kit
const BRAND_KEYS = ['logo', 'custom', 'accent', 'cardColour', 'finish', 'mode', 'outline', 'label', 'palette'];
function drawBrands() {
  const list = ls.get('terrafold-brands', []);
  $('#bkList').innerHTML = list.map((b) => `<li data-id="${b.id}"><span class="bk-sw">${b.kit.logo?.src ? `<img src="${esc(b.kit.logo.src)}" alt="">` : ''}<i style="background:${esc(b.kit.custom?.accent || b.kit.accent || '#F07A42')}"></i><i style="background:${esc(b.kit.custom?.land || '#fff')}"></i><i style="background:${esc(b.kit.custom?.sea || '#C9D7DF')}"></i></span><b>${esc(b.name)}</b><button class="btn ghost" data-bk="apply">Apply</button><button class="link" data-bk="del">Delete</button></li>`).join('') || '<li class="hint">No brand kits yet. Style a map, then save its look here.</li>';
}

// ---------------------------------------------------------------- Maps and team
const MAPS = 'terrafold-maps';
let conflictShown = 0;
export function onSave() {
  const s = S();
  if (cloud.signedIn()) {
    cloud.savedNote(cloud.canEdit() ? 'Saving…' : 'View only: changes stay in this browser.');
    cloud.queueSave(s, {
      onSaved: () => { cloud.savedNote(`Saved to your account ${new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`); try { localStorage.setItem('map-studio:v1', JSON.stringify(S())); } catch {} C.updateEmbed(); if ($('#mapList') && $('.pane[data-pane="pro"].is-on')) drawMaps(); },
      onConflict: (m) => { if (Date.now() - conflictShown < 4000) return; conflictShown = Date.now(); C.toast('A teammate changed this map since you opened it. Showing their latest version.'); C.openMap({ ...m.config, cloudId: m.id, mapId: m.id, cloudAt: m.updated_at }, true); },
      onError: (e) => { cloud.savedNote(e.message); C.toast(e.message); },
    });
    return;
  }
  if (!s.mapId) s.mapId = Math.random().toString(36).slice(2, 9);
  const maps = ls.get(MAPS, []), m = maps.find((x) => x.id === s.mapId), info = { id: s.mapId, name: s.title || 'Untitled map', updated: Date.now(), n: s.locations.length };
  if (m) Object.assign(m, info); else maps.unshift(info);
  ls.set(MAPS, maps); ls.set(`terrafold-map:${s.mapId}`, s);
  if ($('#mapList') && $('.pane[data-pane="pro"].is-on')) drawMaps();
}
let cloudMaps = [];
async function drawMaps() {
  if (cloud.signedIn()) {
    try { cloudMaps = await cloud.listMaps(); } catch { cloudMaps = []; }
    const cur = S().cloudId, edit = cloud.canEdit();
    const list = cloudMaps.map((m) => ({ id: m.id, name: m.title || 'Untitled map', n: m.n_locations, updated: m.updated_at }));
    if (!cur) list.unshift({ id: '', name: S().title || 'Untitled map', n: S().locations.length, updated: Date.now(), unsaved: true });
    $('#mapList').innerHTML = list.map((m) => `<li data-id="${m.id}" class="${m.id === (cur || '') ? 'is-cur' : ''}"><span><b>${esc(m.name)}</b><small>${m.n} place${m.n === 1 ? '' : 's'} · ${m.unsaved ? 'not saved yet' : new Date(m.updated).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}${m.id === (cur || '') ? ' · open now' : ''}</small></span>${m.id === (cur || '') ? '' : '<button class="btn ghost" data-map="open">Open</button>'}${edit && m.id ? '<button class="link" data-map="dup">Duplicate</button>' : ''}${edit && m.id && m.id !== cur ? '<button class="link" data-map="del">Delete</button>' : ''}</li>`).join('');
    const max = cloud.ws()?.limits?.maps; $('#mapNew').disabled = !edit;
    $('#mapNew').title = max != null && cloudMaps.length >= max ? `Your plan holds ${max} map${max === 1 ? '' : 's'}` : '';
    return;
  }
  const maps = ls.get(MAPS, []).sort((a, b) => b.updated - a.updated), cur = S().mapId;
  $('#mapList').innerHTML = maps.map((m) => `<li data-id="${m.id}" class="${m.id === cur ? 'is-cur' : ''}"><span><b>${esc(m.name)}</b><small>${m.n} place${m.n === 1 ? '' : 's'} · ${new Date(m.updated).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}${m.id === cur ? ' · open now' : ''}</small></span>${m.id === cur ? '' : '<button class="btn ghost" data-map="open">Open</button>'}<button class="link" data-map="dup">Duplicate</button>${m.id === cur ? '' : '<button class="link" data-map="del">Delete</button>'}</li>`).join('');
}
let lastLink = null;
async function drawTeam() {
  if (cloud.signedIn()) {
    let t; try { t = await cloud.team(); } catch (e) { $('#teamList').innerHTML = `<li class="hint">${esc(e.message)}</li>`; return; }
    const owner = cloud.isOwner(), meId = cloud.cloud.me.user.id, role = (r) => (r === 'owner' ? 'Owner' : r === 'viewer' ? 'Can view' : 'Can edit');
    $('#teamForm').hidden = !owner;
    $('#teamList').innerHTML = t.members.map((m) => `<li data-uid="${m.id}"><span><b>${esc(m.id === meId ? `${m.name || m.email} (you)` : m.name || m.email)}</b><small>${m.name ? esc(m.email) + ' · ' : ''}${role(m.role)}</small></span>${owner && m.role !== 'owner' ? `<button class="link" data-team="role" data-to="${m.role === 'viewer' ? 'editor' : 'viewer'}">${m.role === 'viewer' ? 'Let edit' : 'Make view only'}</button><button class="link" data-team="rm">Remove</button>` : ''}${!owner && m.id === meId ? '<button class="link" data-team="leave">Leave</button>' : ''}</li>`).join('')
      + t.invites.map((i) => `<li data-inv="${i.id}"><span><b>${esc(i.email)}</b><small>${role(i.role)} · Invite pending</small></span>${owner ? '<button class="link" data-team="cancel">Cancel</button>' : ''}</li>`).join('');
    $('#teamHint').textContent = t.seats.max != null ? `${t.seats.used} of ${t.seats.max} seats used. Everyone on the team shares this workspace's plan and maps.` : 'Everyone on the team shares this workspace’s plan and maps.';
    drawSites();
    $('#teamLink')?.remove();
    if (lastLink && t.invites.some((i) => i.email === lastLink.email)) $('#teamHint').insertAdjacentHTML('beforebegin', `<label class="field" id="teamLink"><span>Send ${esc(lastLink.email)} this link (works for 7 days)</span><input readonly value="${esc(lastLink.link)}" onfocus="this.select()"></label>`);
    return;
  }
  const team = ls.get('terrafold-team', []);
  $('#teamList').innerHTML = `<li><span><b>You</b><small>Owner</small></span></li>` + team.map((m, i) => `<li data-i="${i}"><span><b>${esc(m.email)}</b><small>${m.role === 'viewer' ? 'Can view' : 'Can edit'} · Invite pending</small></span><button class="link" data-team="del">Remove</button></li>`).join('');
}

/** WordPress sites connected to this workspace (signed in only). */
async function drawSites() {
  let r; try { r = await cloud.sites(); } catch { $('#sitesBox').hidden = true; return; }
  $('#sitesBox').hidden = !r.sites.length;
  const edit = ['owner', 'editor'].includes(cloud.ws()?.role);
  $('#siteList').innerHTML = r.sites.map((s) => `<li data-site="${esc(s.id)}"><span><b>${esc(s.host)}</b><small>Connected ${new Date(s.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}${s.last_used_at ? ' · last used ' + new Date(s.last_used_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : ''}</small></span>${edit ? '<button class="link" data-site-rm>Disconnect</button>' : ''}</li>`).join('');
}

// ---------------------------------------------------------------- Protected embeds
/** In an embed on a site that isn't on the map's allowed list, show the free version. */
export function guard() {
  const s = S(), list = (s.domains || '').split(/[\s,]+/).map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')).filter(Boolean);
  if (!list.length || window.top === window) return true;
  let host = '';
  try { host = (location.ancestorOrigins?.[0] && new URL(location.ancestorOrigins[0]).hostname) || (document.referrer && new URL(document.referrer).hostname) || ''; } catch {}
  const ok = host && list.some((d) => host === d || host.endsWith('.' + d));
  if (!ok) { s.plan = 'lite'; C.toast("This map isn't licensed for this website, so it shows the free version."); }
  return ok;
}

// ---------------------------------------------------------------- Editor pane
export function sync() {
  const s = S(); if (!$('#proPane')) return;
  const f = s.finder || {}; $('#fdSearch').checked = !!f.search; $('#fdFilters').checked = !!f.filters; $('#fdNearest').checked = !!f.nearest;
  const ld = s.lead || {}; $('#ldOn').checked = !!ld.on; $('#ldLabel').value = ld.label || ''; $('#ldEmail').value = ld.email || ''; $('#ldHook').value = ld.webhook || ''; $('#ldPhone').checked = !!ld.phone; $('#ldOpts').hidden = !ld.on;
  $('#lang').value = s.lang || 'en'; $('#domains').value = s.domains || ''; $('#anEndpoint').value = s.analytics?.endpoint || '';
  $('#shUrl').value = s.sheet?.url || ''; $('#shSync').checked = !!s.sheet?.sync;
  $('#shLast').textContent = s.sheet?.last ? `Last synced ${new Date(s.sheet.last).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}` : '';
  const on = cloud.signedIn();
  $('#stWhere').textContent = on ? (S().cloudId ? 'Counted on every site your map is embedded on, shared with your team.' : 'Counted once this map is saved to your account.') : cloud.cloud.on ? 'Sign in to count visits on every site your map is embedded on.' : "In this prototype they're counted in this browser.";
  $('#domHint').textContent = on ? 'Checked by Terrafold’s server: on any other site the map shows the free version, and browsers refuse to frame the Pro version anywhere else. Subdomains are included.' : 'Copied onto any other site, the embed falls back to the free version. Subdomains are included.';
  if (!on) { $('#teamForm').hidden = false; $('#teamHint').textContent = cloud.cloud.on ? 'Sign in to invite people. They get an email with a link to join.' : 'In the prototype, invites are listed here and go out once Terrafold accounts are live.'; }
  drawStats(); drawBrands(); drawMaps(); drawTeam();
}
function bindPane() {
  const s = () => S(), upd = (fn) => { if (!pro()) C.startTrial(); fn(s()); C.save(); C.renderScene(); C.updateEmbed(); sync(); };
  for (const [id, k] of [['fdSearch', 'search'], ['fdFilters', 'filters'], ['fdNearest', 'nearest']]) $(`#${id}`).addEventListener('change', (e) => upd((x) => { x.finder = { ...(x.finder || {}), [k]: e.target.checked }; }));
  $('#ldOn').addEventListener('change', (e) => upd((x) => { x.lead = { label: '', ...(x.lead || {}), on: e.target.checked }; }));
  $('#ldPhone').addEventListener('change', (e) => upd((x) => { x.lead = { ...(x.lead || {}), phone: e.target.checked }; }));
  for (const [id, k] of [['ldLabel', 'label'], ['ldEmail', 'email'], ['ldHook', 'webhook']]) $(`#${id}`).addEventListener('change', (e) => upd((x) => { x.lead = { ...(x.lead || {}), [k]: e.target.value.trim() }; }));
  $('#lang').addEventListener('change', (e) => upd((x) => { x.lang = e.target.value; }));
  $('#domains').addEventListener('change', (e) => upd((x) => { x.domains = e.target.value.trim(); }));
  $('#anEndpoint').addEventListener('change', (e) => upd((x) => { x.analytics = { ...(x.analytics || {}), endpoint: e.target.value.trim() }; }));
  // Analytics range and sample data
  $('#stRange').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b) return; statRange = +b.dataset.v; $$('#stRange [data-v]').forEach((x) => x.classList.toggle('is-on', x === b)); drawStats(); });
  $('#stSample').addEventListener('change', (e) => { statSample = e.target.checked; drawStats(); });
  $('#stReset').onclick = async () => { if (serverStats()) { if (!confirmTwice($('#stReset'))) return; await cloud.resetStats(S().cloudId).catch((e) => C.toast(e.message)); } else localStorage.removeItem(statKey()); drawStats(); };
  // Import
  const run = (text, from) => { if (!pro()) C.startTrial(); const rows = parseCSV(text); if (rows.length < 2) { note('That file has no rows under the header.'); return; } const { locations, missed } = rowsToLocations(rows); if (!locations.length) { note('No locations found. The first row should be headers such as name, city, lat, lon.'); return; } applyImport(locations, $('#imMode [data-v].is-on')?.dataset.v || 'replace'); C.frameAll(); note(`Imported ${locations.length} location${locations.length === 1 ? '' : 's'} from ${from}.${missed.length ? ` Skipped ${missed.join(', ')}: add lat and lon columns for places outside the built-in city list.` : ''}`); };
  $('#imFile').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) run(await f.text(), f.name); });
  $('#imMode').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) $$('#imMode [data-v]').forEach((x) => x.classList.toggle('is-on', x === b)); });
  $('#imCsv').onclick = () => download(new Blob([toCSV()], { type: 'text/csv' }), `${slug()}-locations.csv`);
  $('#shForm').addEventListener('submit', async (e) => {
    e.preventDefault(); if (!pro()) C.startTrial();
    const url = $('#shUrl').value.trim(); if (!sheetCsvUrl(url)) { note('Paste a Google Sheets link, or any https link to a CSV file.'); return; }
    note('Reading the sheet…');
    try { const { locations, missed } = await fetchSheet(url); if (!locations.length) throw new Error('no rows found'); S().sheet = { url, sync: $('#shSync').checked, last: new Date().toISOString() }; applyImport(locations, $('#imMode [data-v].is-on')?.dataset.v || 'replace'); C.frameAll(); sync(); note(`Imported ${locations.length} locations from the sheet.${missed.length ? ` Skipped ${missed.join(', ')}.` : ''}`); }
    catch (err) { note(`Couldn't read the sheet: ${err.message}`); }
  });
  $('#shSync').addEventListener('change', (e) => upd((x) => { if (x.sheet) x.sheet.sync = e.target.checked; else x.sheet = { url: $('#shUrl').value.trim(), sync: e.target.checked }; }));
  // Exports
  $('#exPng').onclick = () => exportPng(2); $('#exPng4').onclick = () => exportPng(4); $('#exVideo').onclick = exportVideo;
  // Brand kit
  $('#bkSave').onclick = () => {
    if (!pro()) C.startTrial();
    const name = $('#bkName').value.trim() || S().title || 'My brand', kit = Object.fromEntries(BRAND_KEYS.map((k) => [k, structuredClone(S()[k] ?? null)]));
    const list = ls.get('terrafold-brands', []); list.unshift({ id: Math.random().toString(36).slice(2, 8), name, kit }); ls.set('terrafold-brands', list); $('#bkName').value = ''; drawBrands(); C.toast(`Saved "${name}". Apply it to any map.`);
  };
  $('#bkList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bk]'); if (!b) return; const id = b.closest('li').dataset.id, list = ls.get('terrafold-brands', []), kit = list.find((x) => x.id === id);
    if (b.dataset.bk === 'del') { ls.set('terrafold-brands', list.filter((x) => x.id !== id)); drawBrands(); return; }
    if (!pro()) C.startTrial();
    for (const k of BRAND_KEYS) if (kit.kit[k] != null) S()[k] = structuredClone(kit.kit[k]);
    C.save(); C.syncControls(); C.renderScene(); C.updateEmbed(); C.toast(`Applied "${kit.name}".`);
  });
  // Maps
  $('#mapNew').onclick = () => {
    if (cloud.signedIn()) {
      const max = cloud.ws()?.limits?.maps;
      if (max != null && cloudMaps.length >= max) { C.toast(`Your plan holds ${max} map${max === 1 ? '' : 's'}. Upgrade to Pro for more.`); return; }
      cloud.flush().then(() => { C.openMap(null); drawMaps(); }); return;
    } if (!pro() && ls.get(MAPS, []).length >= 1) { C.startTrial(); } C.openMap(null); drawMaps(); };
  $('#mapList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-map]'); if (!b) return; const id = b.closest('li').dataset.id;
    if (cloud.signedIn()) { cloudMapAction(b, id); return; }
    if (b.dataset.map === 'open') { const st = ls.get(`terrafold-map:${id}`); if (st) C.openMap(st); }
    if (b.dataset.map === 'dup') { if (!pro()) C.startTrial(); const st = ls.get(`terrafold-map:${id}`); if (st) C.openMap({ ...st, mapId: null, title: `${st.title} (copy)` }); }
    if (b.dataset.map === 'del') { if (b.dataset.sure) { ls.set(MAPS, ls.get(MAPS, []).filter((m) => m.id !== id)); localStorage.removeItem(`terrafold-map:${id}`); localStorage.removeItem(`terrafold-stats:${id}`); } else { b.dataset.sure = 1; b.textContent = 'Delete for good?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete'; } }, 3000); return; } }
    drawMaps();
  });
  // Team
  $('#teamForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (cloud.signedIn()) {
      const email = $('#teamEmail').value.trim();
      try {
        const r = await cloud.invite(email, $('#teamRole').value); $('#teamEmail').value = '';
        if (r.emailed) C.toast(`Invite sent to ${email}.`);
        else { lastLink = { email, link: r.link }; try { await navigator.clipboard.writeText(r.link); C.toast('Invite link copied. Send it to them; it works for 7 days.'); } catch {} }
      } catch (err) { C.toast(err.message); }
      drawTeam(); return;
    }
    if (cloud.cloud.on) { C.toast('Sign in first to invite people.'); $('#acEmail')?.focus(); return; }
    if (!pro()) C.startTrial();
    const email = $('#teamEmail').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { C.toast('Enter an email address.'); return; }
    const team = ls.get('terrafold-team', []); team.push({ email, role: $('#teamRole').value }); ls.set('terrafold-team', team); $('#teamEmail').value = ''; drawTeam();
  });
  $('#siteList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-site-rm]'); if (!b || !confirmTwice(b)) return;
    try { await cloud.removeSite(b.closest('li').dataset.site); } catch (err) { C.toast(err.message); }
    drawSites();
  });
  $('#teamList').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-team]'); if (!b) return;
    if (cloud.signedIn()) {
      const li = b.closest('li'), act = b.dataset.team;
      if (['rm', 'leave'].includes(act) && !confirmTwice(b)) return;
      try {
        if (act === 'cancel') await cloud.cancelInvite(li.dataset.inv);
        if (act === 'rm') await cloud.removeMember(li.dataset.uid);
        if (act === 'role') await cloud.setRole(li.dataset.uid, b.dataset.to);
        if (act === 'leave') { await cloud.removeMember(li.dataset.uid); location.reload(); return; }
      } catch (err) { C.toast(err.message); }
      drawTeam(); return;
    }
    const team = ls.get('terrafold-team', []); team.splice(+b.closest('li').dataset.i, 1); ls.set('terrafold-team', team); drawTeam(); });
}

/** First click arms the button ("…for good?"), second click within 3s confirms. */
function confirmTwice(b) {
  if (b.dataset.sure) return true;
  const label = b.textContent; b.dataset.sure = 1; b.textContent = 'Sure? Click again';
  setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = label; } }, 3000);
  return false;
}
async function cloudMapAction(b, id) {
  try {
    if (b.dataset.map === 'open') { await cloud.flush(); C.openMap(id ? await cloud.loadMap(id) : null, true); }
    if (b.dataset.map === 'dup') { await cloud.flush(); await cloud.copyMap(id); C.toast('Duplicated.'); }
    if (b.dataset.map === 'del') { if (!confirmTwice(b)) return; await cloud.deleteMap(id); }
  } catch (e) { C.toast(e.message); }
  drawMaps();
}

// ---------------------------------------------------------------- Wiring
export function init(ctx) {
  C = ctx;
  if ($('#proPane')) { $('#lang').innerHTML = Object.entries(LANG_NAMES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join(''); bindPane(); sync(); }
  // Card: track clicks, open the enquiry form.
  $('#sheet').addEventListener('click', (e) => {
    const sel = C.selected();
    if (e.target.closest('[data-enquire]')) { const body = $('#sheet .sheet-body'), l = S().locations.find((x) => x.id === sel); if (l && !$('.lead-form', body)) { $('#sheet .actions').insertAdjacentHTML('afterend', leadForm(l)); $('.lead-form input', body).focus(); } return; }
    const a = e.target.closest('a'); if (!a || !sel) return;
    track(a.dataset.track || (a.classList.contains('call') ? 'call' : a.classList.contains('cta') ? 'cta' : a.closest('.links') ? 'book' : 'cta'), sel);
  });
  $('#sheet').addEventListener('submit', (e) => { const f = e.target.closest('.lead-form'); if (f) { e.preventDefault(); sendLead(f); } });
  track('view');
  syncSheet(true); clearInterval(syncT); syncT = setInterval(() => syncSheet(true), 5 * 60 * 1000);
}
export const onSelect = (id) => { if (id) track('s', id); };
export const afterRender = () => drawFinder();
