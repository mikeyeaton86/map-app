// Palettes, sample projects and a small offline city index for search.

export const PALETTES = {
  ivory: {
    name: 'Ivory & Ink',
    bg: ['#F7F4EE', '#E7E1D6'], ink: '#16181B', muted: '#6E6B65', line: 'rgba(22,24,27,.12)',
    panel: 'rgba(251,249,245,.92)', card: '#FFFFFF', accent: '#A8854F',
    land: '#F1ECE2', sea: '#D2CBBE', coast: '#B9B1A3', grat: 'rgba(22,24,27,.07)', dark: false,
  },
  graphite: {
    name: 'Graphite',
    bg: ['#26272A', '#121315'], ink: '#F2EFE9', muted: '#A19E98', line: 'rgba(242,239,233,.12)',
    panel: 'rgba(28,29,32,.9)', card: '#1E1F22', accent: '#C9A46A',
    land: '#3B3C40', sea: '#232427', coast: '#5A5A5E', grat: 'rgba(242,239,233,.06)', dark: true,
  },
  slate: {
    name: 'Coastal Slate',
    bg: ['#EEF2F3', '#D2DCDF'], ink: '#1E2A30', muted: '#5D6C72', line: 'rgba(30,42,48,.12)',
    panel: 'rgba(248,250,250,.92)', card: '#FFFFFF', accent: '#3E7C8C',
    land: '#F5F2EB', sea: '#A9C0C6', coast: '#7F9AA2', grat: 'rgba(30,42,48,.07)', dark: false,
  },
};

export const MARKER_STYLES = {
  tether: { name: 'Tethered card', note: 'A card floating on a fine thread that sways with the camera.' },
  sticker: { name: 'Cut-out sticker', note: 'The building cut from its photo with a white die-cut edge. Peels up on hover.' },
  model: { name: 'Real-scale model', note: 'A 3D model of the building standing on the terrain, lit with the globe.' },
  live: { name: 'Moving photo', note: 'A looping clip inside a framed print, with a live tag.' },
  glyph: { name: 'Glyph or emoji', note: 'Any symbol or emoji, bobbing gently over a ripple.' },
  text: { name: 'Text label', note: 'Clean type only: pick the lines (name, city, date, details) or write your own.' },
  pin: { name: 'Pin only', note: 'Just the pulsing pin. The name appears on hover or tap.' },
};

export const LABEL_LINES = { name: 'Name', city: 'City', date: 'Date', info: 'Details' };

export const GLOBES = {
  satellite: { name: 'Satellite', note: 'True-colour Earth from NASA Blue Marble.' },
  relief: { name: 'Plaster relief', note: 'Sculpted terrain in the palette colours.' },
  atlas: { name: 'Atlas', note: 'Flat land, hairline coasts and a graticule.' },
  engraved: { name: 'Engraved', note: 'Hatched seas and rippled coastlines, like a copperplate chart.' },
  dots: { name: 'Dot matrix', note: 'Continents drawn in fine round dots.' },
  gradient: { name: 'Gradient', note: 'Land washed in a two-colour gradient over a deep sea.', pro: true },
  watercolour: { name: 'Watercolour', note: 'Pigment washes and granulated paper texture.', pro: true },
  foil: { name: 'Gold foil', note: 'Gilded, grained continents on a lacquered sea.', pro: true },
};

export const WATERS = { light: 'Light', natural: 'Natural', deep: 'Deep' };

export const FINISHES = { paper: 'Paper', card: 'Card', frosted: 'Frosted', ink: 'Ink', tint: 'Gradient' };

const tix = 'https://example.com/tickets';

export const PRESETS = {
  tour: {
    title: 'Lumen Vale', subtitle: 'The Quiet Hours Tour, spring 2027',
    palette: 'nordic', globe: 'relief', markerStyle: 'tether', finish: 'paper',
    routes: { show: true, style: 'solid', animate: true, arc: 0.5 }, background: 'studio',
    locations: [
      { name: 'Auditorio Nacional', city: 'Mexico City', lat: 19.4249, lon: -99.1946, building: 'lm:angel', date: 'Fri 9 Apr 2027', info: 'Doors 19:00 · Show 20:30', desc: 'Opening night of the tour, with a full string section.', cta: 'Get tickets', url: tix },
      { name: 'Massey Hall', city: 'Toronto', lat: 43.6540, lon: -79.3790, building: 'g:boutique:1', date: 'Tue 13 Apr 2027', info: 'Doors 19:00 · Show 20:00', desc: 'Two nights in the restored hall. Limited balcony seats.', cta: 'Get tickets', url: tix },
      { name: 'Radio City Music Hall', city: 'New York', lat: 40.7600, lon: -73.9800, building: 'lm:radiocity', date: 'Fri 16 Apr 2027', info: 'Doors 18:30 · Show 20:00', desc: 'The North American finale.', cta: 'Get tickets', url: tix },
      { name: 'Royal Albert Hall', city: 'London', lat: 51.5009, lon: -0.1774, building: 'lm:royalalbert', date: 'Thu 22 Apr 2027', info: 'Doors 18:45 · Show 19:45', desc: 'One night only, in the round.', cta: 'Get tickets', url: tix },
      { name: "L'Olympia", city: 'Paris', lat: 48.8700, lon: 2.3283, building: 'lm:eiffel', date: 'Sun 25 Apr 2027', info: 'Doors 19:00 · Show 20:00', desc: 'Seated show. Accessible seating on request.', cta: 'Get tickets', url: tix },
      { name: 'Tempodrom', city: 'Berlin', lat: 52.5009, lon: 13.3809, building: 'lm:brandenburg', date: 'Wed 28 Apr 2027', info: 'Doors 19:30 · Show 20:30', desc: 'With special guests.', cta: 'Get tickets', url: tix },
      { name: 'Nippon Budokan', city: 'Tokyo', lat: 35.6933, lon: 139.7499, building: 'lm:budokan', date: 'Wed 5 May 2027', info: 'Doors 17:30 · Show 18:30', desc: 'The first Asian date of the tour.', cta: 'Get tickets', url: tix },
      { name: 'Sydney Opera House', city: 'Sydney', lat: -33.8568, lon: 151.2153, building: 'lm:opera', date: 'Sat 15 May 2027', info: 'Doors 19:00 · Show 20:00', desc: 'Closing night in the Concert Hall.', cta: 'Get tickets', url: tix },
    ],
  },
  stores: {
    title: 'Maison Oru', subtitle: 'Coffee and goods. Eight flagships worldwide',
    palette: 'slate', globe: 'relief', markerStyle: 'sticker', finish: 'paper',
    routes: { show: false, style: 'dashed', animate: true, arc: 0.4 }, background: 'studio',
    locations: [
      { name: 'Queen West', city: 'Toronto', lat: 43.6465, lon: -79.4096, building: 'g:storefront:0:#3e7c8c', phone: '+1 416 555 0142', hours: ['8:00-19:00', '8:00-19:00', '8:00-19:00', '8:00-19:00', '8:00-19:00', '9:00-19:00', '9:00-17:00'], info: '842 Queen St W', desc: 'Our first shop, with the roastery behind the counter.', reviews_links: 'https://www.yelp.com/biz/maison-oru-queen-west 4.6 412\nhttps://www.google.com/maps/maison-oru-queen-west 4.7 980', cta: 'Directions', url: 'https://example.com/stores/toronto' },
      { name: 'SoHo', city: 'New York', lat: 40.7233, lon: -74.0030, building: 'g:townhouses:1', phone: '+1 212 555 0118', hours: ['7:30-20:00', '7:30-20:00', '7:30-20:00', '7:30-20:00', '7:30-20:00', '8:00-20:00', '8:00-18:00'], info: '118 Prince St', desc: 'Three floors, with a reading room upstairs.', reviews_links: 'https://www.yelp.com/biz/maison-oru-soho 4.6 412\nhttps://www.google.com/maps/maison-oru-soho 4.7 980', cta: 'Directions', url: 'https://example.com/stores/nyc' },
      { name: 'Shoreditch', city: 'London', lat: 51.5246, lon: -0.0786, building: 'g:warehouse:0:#3e7c8c', phone: '+44 20 7946 0273', hours: ['8:00-18:00', '8:00-18:00', '8:00-18:00', '8:00-18:00', '8:00-18:00', '9:00-18:00', '10:00-16:00'], info: '27 Redchurch St', desc: 'Goods, ceramics and a slow-bar.', reviews_links: 'https://www.yelp.com/biz/maison-oru-shoreditch 4.6 412\nhttps://www.google.com/maps/maison-oru-shoreditch 4.7 980', cta: 'Directions', url: 'https://example.com/stores/london' },
      { name: 'Le Marais', city: 'Paris', lat: 48.8590, lon: 2.3620, building: 'g:bakery:1:#3e7c8c', phone: '+33 1 84 88 14 00', hours: ['8:30-19:00', '8:30-19:00', '8:30-19:00', '8:30-19:00', '8:30-19:00', '9:00-19:00', ''], info: '14 Rue de Saintonge', desc: 'Pastry by the neighbourhood bakery next door.', reviews_links: 'https://www.yelp.com/biz/maison-oru-le-marais 4.6 412\nhttps://www.google.com/maps/maison-oru-le-marais 4.7 980', cta: 'Directions', url: 'https://example.com/stores/paris' },
      { name: 'Nørrebro', city: 'Copenhagen', lat: 55.6925, lon: 12.5490, building: 'g:villa:0:#3e7c8c', phone: '+45 32 12 34 56', hours: ['', '8:00-17:00', '8:00-17:00', '8:00-17:00', '8:00-17:00', '9:00-16:00', '9:00-15:00'], info: 'Jægersborggade 41', desc: 'A glass pavilion in the courtyard.', reviews_links: 'https://www.yelp.com/biz/maison-oru-n-rrebro 4.6 412\nhttps://www.google.com/maps/maison-oru-n-rrebro 4.7 980', cta: 'Directions', url: 'https://example.com/stores/copenhagen' },
      { name: 'Seongsu', city: 'Seoul', lat: 37.5447, lon: 127.0557, building: 'g:flagship:2:#3e7c8c', phone: '+82 2 555 0107', hours: ['9:00-21:00', '9:00-21:00', '9:00-21:00', '9:00-21:00', '9:00-21:00', '10:00-22:00', '10:00-21:00'], info: '7 Yeonmujang-gil', desc: 'A converted print works.', reviews_links: 'https://www.yelp.com/biz/maison-oru-seongsu 4.6 412\nhttps://www.google.com/maps/maison-oru-seongsu 4.7 980', cta: 'Directions', url: 'https://example.com/stores/seoul' },
      { name: 'Daikanyama', city: 'Tokyo', lat: 35.6487, lon: 139.7030, building: 'g:storefront:3:#3e7c8c', phone: '+81 3 5555 0175', hours: ['8:00-20:00', '8:00-20:00', '8:00-20:00', '8:00-20:00', '8:00-20:00', '8:00-20:00', '8:00-20:00'], info: '17-5 Sarugakucho', desc: 'Pour-over bar and a small garden.', reviews_links: 'https://www.yelp.com/biz/maison-oru-daikanyama 4.6 412\nhttps://www.google.com/maps/maison-oru-daikanyama 4.7 980', cta: 'Directions', url: 'https://example.com/stores/tokyo' },
      { name: 'Fitzroy', city: 'Melbourne', lat: -37.7983, lon: 144.9780, building: 'g:townhouses:2', phone: '+61 3 9555 0201', hours: ['7:00-16:00', '7:00-16:00', '7:00-16:00', '7:00-16:00', '7:00-16:00', '8:00-16:00', '8:00-15:00'], info: '201 Gertrude St', desc: 'Breakfast all day.', reviews_links: 'https://www.yelp.com/biz/maison-oru-fitzroy 4.6 412\nhttps://www.google.com/maps/maison-oru-fitzroy 4.7 980', cta: 'Directions', url: 'https://example.com/stores/melbourne' },
    ],
  },
  hotels: {
    title: 'Maison Lumière', subtitle: 'Eight hotels, one house style',
    palette: 'graphite', globe: 'satellite', markerStyle: 'tether', finish: 'paper', landmarks: true,
    routes: { show: false, style: 'dashed', animate: true, arc: 0.4 }, background: 'studio',
    locations: [
      { name: 'Maison Lumière Paris', city: 'Paris', lat: 48.8656, lon: 2.3212, building: 'g:grandhotel:0', stars: 5, rating: 9.4, reviews: 2140, price: '€690', checkin: '15:00', checkout: '12:00', amenities: 'Spa, Michelin dining, Rooftop bar, Butler service', info: '12 Rue Royale, 8e', desc: 'Belle Époque rooms facing the Tuileries.', phone: '+33 1 84 88 20 00', bookings: 'https://www.expedia.com/maison-lumi-re-paris\nhttps://www.booking.com/hotel/maison-lumi-re-paris\nhttps://www.hotels.com/maison-lumi-re-paris', reviews_links: 'https://www.tripadvisor.com/maison-lumi-re-paris 4.8 1840\nhttps://www.google.com/maps/maison-lumi-re-paris 4.7 2310', cta: 'Book a room', url: 'https://example.com/hotels/paris' },
      { name: 'Maison Lumière London', city: 'London', lat: 51.5074, lon: -0.1440, building: 'g:grandhotel:2', stars: 5, rating: 9.2, reviews: 1860, price: '£540', checkin: '15:00', checkout: '12:00', amenities: 'Spa, Afternoon tea, Gym, Valet parking', info: '41 Park Lane, Mayfair', desc: 'A Mayfair townhouse hotel on Hyde Park.', phone: '+44 20 7946 0500', bookings: 'https://www.expedia.com/maison-lumi-re-london\nhttps://www.booking.com/hotel/maison-lumi-re-london\nhttps://www.hotels.com/maison-lumi-re-london', reviews_links: 'https://www.tripadvisor.com/maison-lumi-re-london 4.8 1840\nhttps://www.google.com/maps/maison-lumi-re-london 4.7 2310', cta: 'Book a room', url: 'https://example.com/hotels/london' },
      { name: 'Maison Lumière New York', city: 'New York', lat: 40.7644, lon: -73.9730, building: 'g:hightower:1', stars: 5, rating: 9.0, reviews: 3020, price: 'US$795', checkin: '16:00', checkout: '12:00', amenities: 'Spa, Indoor pool, Rooftop bar, Park views', info: '781 Fifth Avenue', desc: 'Corner suites over Central Park.', phone: '+1 212 555 0190', bookings: 'https://www.expedia.com/maison-lumi-re-new-york\nhttps://www.booking.com/hotel/maison-lumi-re-new-york\nhttps://www.hotels.com/maison-lumi-re-new-york', reviews_links: 'https://www.tripadvisor.com/maison-lumi-re-new-york 4.8 1840\nhttps://www.google.com/maps/maison-lumi-re-new-york 4.7 2310', cta: 'Book a room', url: 'https://example.com/hotels/newyork' },
      { name: 'Maison Lumière Toronto', city: 'Toronto', lat: 43.6487, lon: -79.3962, building: 'g:boutique:1', stars: 4, rating: 9.1, reviews: 960, price: 'CA$420', checkin: '15:00', checkout: '11:00', amenities: 'Restaurant, Gym, Free Wi-Fi, Pet friendly', info: '318 Queen St W', desc: 'Forty rooms above a neighbourhood bistro.', phone: '+1 416 555 0177', bookings: 'https://www.expedia.com/maison-lumi-re-toronto\nhttps://www.booking.com/hotel/maison-lumi-re-toronto\nhttps://www.hotels.com/maison-lumi-re-toronto', reviews_links: 'https://www.tripadvisor.com/maison-lumi-re-toronto 4.8 1840\nhttps://www.google.com/maps/maison-lumi-re-toronto 4.7 2310', cta: 'Book a room', url: 'https://example.com/hotels/toronto' },
      { name: 'Maison Lumière Kyoto', city: 'Kyoto', lat: 35.0037, lon: 135.7788, building: 'g:boutique:3', stars: 5, rating: 9.6, reviews: 740, price: '¥98,000', checkin: '15:00', checkout: '11:00', amenities: 'Onsen, Kaiseki dining, Garden, Tea ceremony', info: 'Higashiyama-ku', desc: 'Twelve rooms around a moss garden.', phone: '+81 75 555 0102', bookings: 'https://www.expedia.com/maison-lumi-re-kyoto\nhttps://www.booking.com/hotel/maison-lumi-re-kyoto\nhttps://www.hotels.com/maison-lumi-re-kyoto', reviews_links: 'https://www.tripadvisor.com/maison-lumi-re-kyoto 4.8 1840\nhttps://www.google.com/maps/maison-lumi-re-kyoto 4.7 2310', cta: 'Book a room', url: 'https://example.com/hotels/kyoto' },
      { name: 'Maison Lumière Bali', city: 'Denpasar', lat: -8.8290, lon: 115.0870, building: 'g:resort:0', stars: 5, rating: 9.5, reviews: 1320, price: 'US$480', checkin: '14:00', checkout: '12:00', amenities: 'Infinity pool, Beach club, Spa, Yoga', info: 'Uluwatu cliffs', desc: 'Pool villas on the Uluwatu cliffs.', phone: '+62 361 555 0144', bookings: 'https://www.expedia.com/maison-lumi-re-bali\nhttps://www.booking.com/hotel/maison-lumi-re-bali\nhttps://www.hotels.com/maison-lumi-re-bali', reviews_links: 'https://www.tripadvisor.com/maison-lumi-re-bali 4.8 1840\nhttps://www.google.com/maps/maison-lumi-re-bali 4.7 2310', cta: 'Book a room', url: 'https://example.com/hotels/bali' },
      { name: 'Maison Lumière Dubai', city: 'Dubai', lat: 25.1412, lon: 55.1853, building: 'g:hightower:3', stars: 5, rating: 9.3, reviews: 2580, price: 'AED 2,100', checkin: '15:00', checkout: '12:00', amenities: 'Private beach, Pools, Spa, Kids club', info: 'Jumeirah Beach Road', desc: 'Sea-view suites on Jumeirah beach.', phone: '+971 4 555 0123', bookings: 'https://www.expedia.com/maison-lumi-re-dubai\nhttps://www.booking.com/hotel/maison-lumi-re-dubai\nhttps://www.hotels.com/maison-lumi-re-dubai', reviews_links: 'https://www.tripadvisor.com/maison-lumi-re-dubai 4.8 1840\nhttps://www.google.com/maps/maison-lumi-re-dubai 4.7 2310', cta: 'Book a room', url: 'https://example.com/hotels/dubai' },
      { name: 'Maison Lumière Tulum', city: 'Tulum', lat: 20.1950, lon: -87.4640, building: 'g:resort:2', stars: 4, rating: 9.0, reviews: 610, price: 'US$390', checkin: '15:00', checkout: '11:00', amenities: 'Beach, Cenote tours, Spa, Restaurant', info: 'Carretera Tulum-Boca Paila km 8', desc: 'Jungle cabanas a step from the beach.', phone: '+52 984 555 0166', bookings: 'https://www.expedia.com/maison-lumi-re-tulum\nhttps://www.booking.com/hotel/maison-lumi-re-tulum\nhttps://www.hotels.com/maison-lumi-re-tulum', reviews_links: 'https://www.tripadvisor.com/maison-lumi-re-tulum 4.8 1840\nhttps://www.google.com/maps/maison-lumi-re-tulum 4.7 2310', cta: 'Book a room', url: 'https://example.com/hotels/tulum' },
    ],
  },
};

// name, country, lat, lon
export const CITIES = `Amsterdam,Netherlands,52.37,4.90;Athens,Greece,37.98,23.73;Atlanta,USA,33.75,-84.39;Auckland,New Zealand,-36.85,174.76;Austin,USA,30.27,-97.74;Bangkok,Thailand,13.76,100.50;Barcelona,Spain,41.39,2.17;Beijing,China,39.90,116.41;Beirut,Lebanon,33.89,35.50;Berlin,Germany,52.52,13.40;Bogotá,Colombia,4.71,-74.07;Boston,USA,42.36,-71.06;Brisbane,Australia,-27.47,153.03;Brussels,Belgium,50.85,4.35;Budapest,Hungary,47.50,19.04;Buenos Aires,Argentina,-34.60,-58.38;Cairo,Egypt,30.04,31.24;Calgary,Canada,51.05,-114.07;Cape Town,South Africa,-33.92,18.42;Casablanca,Morocco,33.57,-7.59;Chicago,USA,41.88,-87.63;Copenhagen,Denmark,55.68,12.57;Dallas,USA,32.78,-96.80;Delhi,India,28.61,77.21;Denver,USA,39.74,-104.99;Detroit,USA,42.33,-83.05;Dubai,UAE,25.20,55.27;Dublin,Ireland,53.35,-6.26;Edinburgh,UK,55.95,-3.19;Edmonton,Canada,53.55,-113.49;Florence,Italy,43.77,11.26;Frankfurt,Germany,50.11,8.68;Geneva,Switzerland,46.20,6.14;Glasgow,UK,55.86,-4.25;Halifax,Canada,44.65,-63.57;Hamburg,Germany,53.55,9.99;Helsinki,Finland,60.17,24.94;Ho Chi Minh City,Vietnam,10.82,106.63;Hong Kong,China,22.32,114.17;Kuala Lumpur,Malaysia,3.14,101.69;Honolulu,USA,21.31,-157.86;Houston,USA,29.76,-95.37;Istanbul,Türkiye,41.01,28.98;Jakarta,Indonesia,-6.21,106.85;Johannesburg,South Africa,-26.20,28.05;Kyoto,Japan,35.01,135.77;Lagos,Nigeria,6.52,3.38;Las Vegas,USA,36.17,-115.14;Lima,Peru,-12.05,-77.04;Lisbon,Portugal,38.72,-9.14;London,UK,51.51,-0.13;Los Angeles,USA,34.05,-118.24;Lyon,France,45.76,4.84;Madrid,Spain,40.42,-3.70;Manchester,UK,53.48,-2.24;Manila,Philippines,14.60,120.98;Marrakesh,Morocco,31.63,-8.01;Melbourne,Australia,-37.81,144.96;Mexico City,Mexico,19.43,-99.13;Miami,USA,25.76,-80.19;Milan,Italy,45.46,9.19;Minneapolis,USA,44.98,-93.27;Montréal,Canada,45.50,-73.57;Moscow,Russia,55.76,37.62;Mumbai,India,19.08,72.88;Munich,Germany,48.14,11.58;Nairobi,Kenya,-1.29,36.82;Nashville,USA,36.16,-86.78;New Orleans,USA,29.95,-90.07;New York,USA,40.71,-74.01;Osaka,Japan,34.69,135.50;Oslo,Norway,59.91,10.75;Ottawa,Canada,45.42,-75.70;Paris,France,48.86,2.35;Perth,Australia,-31.95,115.86;Philadelphia,USA,39.95,-75.17;Phoenix,USA,33.45,-112.07;Portland,USA,45.52,-122.68;Prague,Czechia,50.08,14.44;Quebec City,Canada,46.81,-71.21;Reykjavík,Iceland,64.15,-21.94;Rio de Janeiro,Brazil,-22.91,-43.17;Riyadh,Saudi Arabia,24.71,46.68;Rome,Italy,41.90,12.50;San Diego,USA,32.72,-117.16;San Francisco,USA,37.77,-122.42;Santiago,Chile,-33.45,-70.67;São Paulo,Brazil,-23.55,-46.63;Seattle,USA,47.61,-122.33;Seoul,South Korea,37.57,126.98;Shanghai,China,31.23,121.47;Singapore,Singapore,1.35,103.82;Stockholm,Sweden,59.33,18.07;Sydney,Australia,-33.87,151.21;Taipei,Taiwan,25.03,121.57;Tel Aviv,Israel,32.09,34.78;Tokyo,Japan,35.68,139.69;Toronto,Canada,43.65,-79.38;Vancouver,Canada,49.28,-123.12;Venice,Italy,45.44,12.32;Vienna,Austria,48.21,16.37;Warsaw,Poland,52.23,21.01;Washington DC,USA,38.91,-77.04;Winnipeg,Canada,49.90,-97.14;Zürich,Switzerland,47.38,8.54`
  .split(';').map((r) => { const [name, country, lat, lon] = r.split(','); return { name, country, lat: +lat, lon: +lon }; });

// Industry samples live in presets2.js; merged here so the "Start from" menu sees them.
import { PRESETS2, SCHEMES } from './presets2.js';
for (const [k, p] of Object.entries(PRESETS2)) PRESETS[k] = { palette: 'nordic', globe: 'relief', ...p };
for (const [k, sc] of Object.entries(SCHEMES)) if (PRESETS[k]) PRESETS[k] = { ...PRESETS[k], ...sc };
