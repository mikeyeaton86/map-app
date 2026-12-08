// Weekly opening hours: parsing, "open now" status in the location's own time zone, and display.
// Hours are stored per location as 7 strings, Monday first: "8:00-19:00", "8:00-12:00, 13:00-18:00" or "" (closed).
import tzlookup from 'tz-lookup';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const toMin = (s) => { const m = s.trim().match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*(am|pm)?$/i); if (!m) return null; let h = +m[1] % 24; if (m[3]) h = (h % 12) + (/pm/i.test(m[3]) ? 12 : 0); return h * 60 + (+m[2] || 0); };
const fmt = (min) => { min = ((min % 1440) + 1440) % 1440; return `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`; };

/** "8:00-12:00, 13:00-18:00" → [[480, 720], [780, 1080]]. Closing past midnight is allowed (22:00-2:00). */
export function parseDay(s = '') {
  if (!s || /closed/i.test(s)) return [];
  if (/24\s*h|all day/i.test(s)) return [[0, 1440]];
  return s.split(/[,;]/).map((r) => r.split(/\s*(?:-|–|—|to)\s*/i).map(toMin)).filter((r) => r.length === 2 && r[0] != null && r[1] != null)
    .map(([a, b]) => [a, b <= a ? b + 1440 : b]);
}

export const hasHours = (h) => Array.isArray(h) && h.some((d) => parseDay(d).length);

/** Day index (Mon = 0) and minutes past midnight at a place right now. */
function localNow(lat, lon, now = new Date()) {
  let timeZone;
  try { timeZone = tzlookup(lat, lon); } catch { timeZone = undefined; }
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((p) => [p.type, p.value]));
  return { day: DAYS.indexOf(parts.weekday), min: +parts.hour * 60 + +parts.minute, timeZone };
}

/** { open, text, today } e.g. "Open now · until 19:00" or "Closed · opens Tue 8:00". */
export function status(hours, lat, lon, now) {
  if (!hasHours(hours)) return null;
  const { day, min } = localNow(lat, lon, now);
  const ranges = (d) => parseDay(hours[(d + 7) % 7]);
  // Open from yesterday's late range?
  for (const [a, b] of ranges(day - 1)) if (b > 1440 && min < b - 1440) return { open: true, text: `Open now · until ${fmt(b)}`, today: day };
  for (const [a, b] of ranges(day)) if (min >= a && min < b) return { open: true, text: `Open now · until ${fmt(b)}`, soon: b - min <= 60, today: day };
  const later = ranges(day).find(([a]) => a > min);
  if (later) return { open: false, text: `Closed · opens ${fmt(later[0])}`, today: day };
  for (let k = 1; k <= 7; k++) { const r = ranges(day + k)[0]; if (r) return { open: false, text: `Closed · opens ${k === 1 ? 'tomorrow' : LONG[(day + k) % 7]} ${fmt(r[0])}`, today: day }; }
  return { open: false, text: 'Closed', today: day };
}

/** Rows for the weekly table, with consecutive identical days left separate (clearer for scanning). */
export function weekRows(hours) {
  return DAYS.map((d, i) => {
    const r = parseDay(hours[i]);
    return { day: LONG[i], text: r.length ? r.map(([a, b]) => `${fmt(a)} – ${fmt(b)}`).join(', ') : 'Closed' };
  });
}

/** Keep the tel: link to digits and a leading +. */
export const telHref = (p = '') => `tel:${p.replace(/(?!^\+)[^\d]/g, '')}`;
