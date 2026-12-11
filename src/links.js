// Booking and review links: one URL per line, optionally followed by a rating and review count
// ("https://www.yelp.com/biz/x 4.5 1203"). Known sites are named from the host.
const SITES = [
  ['expedia.', 'Expedia'], ['booking.com', 'Booking.com'], ['hotels.com', 'Hotels.com'], ['airbnb.', 'Airbnb'],
  ['agoda.', 'Agoda'], ['trip.com', 'Trip.com'], ['kayak.', 'Kayak'], ['vrbo.', 'Vrbo'], ['marriott.', 'Marriott'],
  ['hilton.', 'Hilton'], ['opentable.', 'OpenTable'], ['resy.', 'Resy'], ['sevenrooms.', 'SevenRooms'], ['ticketmaster.', 'Ticketmaster'],
  ['yelp.', 'Yelp'], ['tripadvisor.', 'Tripadvisor'], ['google.', 'Google'], ['g.page', 'Google'], ['maps.app.goo.gl', 'Google'],
  ['facebook.', 'Facebook'], ['trustpilot.', 'Trustpilot'], ['foursquare.', 'Foursquare'], ['zomato.', 'Zomato'], ['timeout.', 'Time Out'],
];

export function siteOf(url) {
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return 'Link'; }
  const hit = SITES.find(([k]) => host.includes(k));
  return hit ? hit[1] : host.split('.').slice(-2, -1)[0].replace(/^./, (c) => c.toUpperCase());
}

export function parseLinks(text = '') {
  return text.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
    const [url, rating, count] = line.split(/\s+/);
    if (!/^https?:\/\//i.test(url)) return null;
    return { url, site: siteOf(url), rating: rating && /^\d(\.\d)?$/.test(rating) ? rating : '', count: count && /^[\d,]+$/.test(count) ? Number(count.replace(/,/g, '')).toLocaleString() : '' };
  }).filter(Boolean);
}
