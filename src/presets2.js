// Industry samples for the "Start from" menu. Each one shows off a different mix of terrain,
// marker style, card finish and business details. All names, addresses and links are invented.

const L = (name, city, lat, lon, building, extra = {}) => ({ name, city, lat, lon, building, ...extra });
const wk = (a, b = a, c = '') => [a, a, a, a, a, b, c];
const off = { show: false, style: 'dashed', animate: true, arc: 0.4 };
const ex = (s) => `https://example.com/${s}`;

export const PRESETS2 = {
  restaurants: {
    title: 'Osteria Nove', subtitle: 'Nine kitchens, one family recipe book',
    terrain: 'flat', markerStyle: 'text', finish: 'card', label: { lines: ['name', 'city', 'info'], look: 'card' },
    routes: off, background: 'studio',
    locations: [
      L('Osteria Nove Trastevere', 'Rome', 41.8890, 12.4700, 'g:pizzeria:0:#9b4a36', { info: 'Wood-fired since 1998', phone: '+39 06 5555 0101', hours: wk('12:00-23:00', '12:00-23:30', '12:00-22:00'), desc: 'Where it started: the original oven and the long table.', cta: 'Book a table', url: ex('book/rome'), bookings: 'https://www.opentable.com/osteria-nove-rome' }),
      L('Osteria Nove Brera', 'Milan', 45.4720, 9.1870, 'g:winebar:1:#9b4a36', { info: 'Natural wine bar', phone: '+39 02 5555 0144', hours: wk('18:00-00:00', '18:00-01:00', ''), desc: 'Small plates and 300 bottles.', cta: 'Book a table', url: ex('book/milan') }),
      L('Osteria Nove Soho', 'London', 51.5136, -0.1340, 'g:storefront:2:#9b4a36', { info: 'Pasta counter', phone: '+44 20 7946 0911', hours: wk('12:00-22:30', '12:00-23:00', '12:00-21:00'), desc: 'Fresh pasta rolled in the window all day.', cta: 'Book a table', url: ex('book/london') }),
      L('Osteria Nove West Village', 'New York', 40.7340, -74.0030, 'g:brownstone:0', { info: 'Chef\'s tasting menu', phone: '+1 212 555 0199', hours: wk('17:30-23:00', '17:00-23:30', '17:00-22:00'), desc: 'Seven courses, twenty seats.', cta: 'Book a table', url: ex('book/nyc') }),
      L('Osteria Nove Ossington', 'Toronto', 43.6480, -79.4200, 'g:pub:0:#9b4a36', { info: 'Patio open May–Oct', phone: '+1 416 555 0123', hours: wk('11:30-23:00', '10:00-23:00', '10:00-21:00'), desc: 'Brunch on weekends.', cta: 'Book a table', url: ex('book/toronto') }),
      L('Osteria Nove Ginza', 'Tokyo', 35.6717, 139.7650, 'g:jeweller:0:#2f3e4a', { info: 'Omakase-style Italian', phone: '+81 3 5555 0190', hours: wk('18:00-23:00', '18:00-23:00', ''), desc: 'Italian, through a Japanese lens.', cta: 'Book a table', url: ex('book/tokyo') }),
      L('Osteria Nove Surry Hills', 'Sydney', -33.8860, 151.2110, 'g:bakery2:0:#9b4a36', { info: 'Bakery and lunch', phone: '+61 2 5555 0177', hours: wk('7:00-16:00', '8:00-15:00', '8:00-14:00'), desc: 'Focaccia out of the oven at 7.', cta: 'Order ahead', url: ex('order/sydney') }),
      L('Osteria Nove Gràcia', 'Barcelona', 41.4030, 2.1570, 'g:greengrocer:0:#9b4a36', { info: 'Market kitchen', phone: '+34 93 555 0166', hours: wk('13:00-23:30', '13:00-00:00', '13:00-17:00'), desc: 'The menu changes with the morning market.', cta: 'Book a table', url: ex('book/barcelona') }),
    ],
  },
  realestate: {
    title: 'Harbourline Residences', subtitle: 'Waterfront homes in eight cities',
    terrain: 'relief', markerStyle: 'model', finish: 'card', routes: off, background: 'studio',
    locations: [
      L('Harbourline Coal Harbour', 'Vancouver', 49.2900, -123.1200, 'g:curvedhotel:0:#3e7c8c', { info: 'From CA$1.4M · 2–3 bed', desc: '42 floors on the seawall, ready summer 2027.', cta: 'Book a viewing', url: ex('viewing/vancouver') }),
      L('Harbourline Brickell', 'Miami', 25.7650, -80.1900, 'g:cylindertower:1:#3e7c8c', { info: 'From US$980K · 1–4 bed', desc: 'Bay views from every room, private marina.', cta: 'Book a viewing', url: ex('viewing/miami') }),
      L('Harbourline Marina', 'Dubai', 25.0800, 55.1400, 'g:twisted:0:#3e7c8c', { info: 'From AED 2.9M · 2–5 bed', desc: 'The twisting tower at the head of the marina.', cta: 'Book a viewing', url: ex('viewing/dubai') }),
      L('Harbourline Battersea', 'London', 51.4810, -0.1440, 'g:condo:2:#3e7c8c', { info: 'From £850K · 1–3 bed', desc: 'Riverside apartments beside the power station.', cta: 'Book a viewing', url: ex('viewing/london') }),
      L('Harbourline Keppel Bay', 'Singapore', 1.2650, 103.8150, 'g:steppedtower:1:#3e7c8c', { info: 'From S$2.1M · 2–4 bed', desc: 'Terraced gardens on every floor.', cta: 'Book a viewing', url: ex('viewing/singapore') }),
      L('Harbourline Barangaroo', 'Sydney', -33.8630, 151.2010, 'g:slabtower:0:#3e7c8c', { info: 'From A$1.9M · 2–3 bed', desc: 'Harbour Bridge views, five minutes to the CBD.', cta: 'Book a viewing', url: ex('viewing/sydney') }),
      L('Harbourline Queens Quay', 'Toronto', 43.6400, -79.3800, 'g:residential:1:#3e7c8c', { info: 'From CA$890K · 1–3 bed', desc: 'Lake Ontario at your door.', cta: 'Book a viewing', url: ex('viewing/toronto') }),
      L('Harbourline Parque', 'Lisbon', 38.7680, -9.0950, 'g:modernhouse:0:#3e7c8c', { info: 'From €1.2M · 3–4 bed villas', desc: 'Low-rise villas on the Tagus.', cta: 'Book a viewing', url: ex('viewing/lisbon') }),
    ],
  },
  travel: {
    title: 'Twelve Days in Japan', subtitle: 'A slow route from Tokyo to Hiroshima, spring 2027',
    terrain: 'relief', markerStyle: 'tether', finish: 'paper', routes: { show: true, style: 'dashed', animate: true, arc: 0.35 }, background: 'studio',
    locations: [
      L('Arrive in Tokyo', 'Tokyo', 35.6812, 139.7671, 'lm:tokyotower', { date: 'Days 1–3', info: 'Shibuya · Asakusa · Ginza', desc: 'Jet lag, ramen and the Skytree at dusk.' }),
      L('Hakone hot springs', 'Hakone', 35.2324, 139.1069, 'g:ryokan:0', { date: 'Day 4', info: 'Ryokan with private onsen', desc: 'Lake Ashi cruise and Mount Fuji views.' }),
      L('Kanazawa', 'Kanazawa', 36.5613, 136.6562, 'g:pagodahotel:1', { date: 'Day 5', info: 'Kenroku-en garden', desc: 'Gold leaf ice cream and the geisha district.' }),
      L('Kyoto', 'Kyoto', 35.0116, 135.7681, 'lm:pagoda', { date: 'Days 6–8', info: 'Fushimi Inari · Gion', desc: 'Temples at sunrise before the crowds.' }),
      L('Nara day trip', 'Nara', 34.6851, 135.8048, 'g:temple:0', { date: 'Day 9', info: 'Tōdai-ji and the deer park', desc: 'The great Buddha, and a lot of polite deer.' }),
      L('Osaka', 'Osaka', 34.6937, 135.5023, 'lm:osakacastle', { date: 'Days 10–11', info: 'Dōtonbori street food', desc: 'Takoyaki, okonomiyaki, repeat.' }),
      L('Hiroshima and Miyajima', 'Hiroshima', 34.3853, 132.4553, 'lm:torii', { date: 'Day 12', info: 'Peace Park · floating torii', desc: 'A quiet, moving last day.' }),
    ],
  },
  festival: {
    title: 'Solstice Sound', subtitle: 'Six cities, six summer weekends',
    mode: 'dark', terrain: 'flat', markerStyle: 'live', finish: 'ink', routes: { show: true, style: 'solid', animate: true, arc: 0.6 }, background: 'studio',
    locations: [
      L('Solstice Sound Barcelona', 'Barcelona', 41.3890, 2.1960, 'g:stage:0:#c9677e', { date: '4–6 Jun 2027', info: 'Parc del Fòrum', desc: 'Opening weekend on the seafront.', cta: 'Get passes', url: ex('passes/bcn') }),
      L('Solstice Sound Berlin', 'Berlin', 52.4960, 13.4530, 'g:warehouse:1:#c9677e', { date: '18–20 Jun 2027', info: 'Arena Treptow', desc: 'Three stages, all night Saturday.', cta: 'Get passes', url: ex('passes/berlin') }),
      L('Solstice Sound London', 'London', 51.5470, -0.0560, 'g:amphitheatre:0:#c9677e', { date: '2–4 Jul 2027', info: 'Victoria Park', desc: 'The midsummer headline weekend.', cta: 'Get passes', url: ex('passes/london') }),
      L('Solstice Sound Montréal', 'Montréal', 45.5100, -73.5300, 'g:stage:2:#c9677e', { date: '16–18 Jul 2027', info: 'Parc Jean-Drapeau', desc: 'Island stage with skyline views.', cta: 'Get passes', url: ex('passes/mtl') }),
      L('Solstice Sound Austin', 'Austin', 30.2670, -97.7730, 'g:stadium2:0:#c9677e', { date: '30 Jul–1 Aug 2027', info: 'Zilker Park', desc: 'Sunset sets by the springs.', cta: 'Get passes', url: ex('passes/austin') }),
      L('Solstice Sound Tokyo', 'Tokyo', 35.6300, 139.7900, 'g:arena:1:#c9677e', { date: '20–22 Aug 2027', info: 'Odaiba waterfront', desc: 'Closing weekend over the bay.', cta: 'Get passes', url: ex('passes/tokyo') }),
    ],
  },
  banks: {
    title: 'Albion Bank', subtitle: 'Find your nearest branch',
    terrain: 'relief', markerStyle: 'tether', finish: 'card', routes: off, background: 'studio',
    focus: 'United Kingdom', view: { kind: 'fit' },
    locations: [
      L('Albion Bank Cheapside', 'London', 51.5138, -0.0937, 'g:bank:0:#1d3b5c', { info: 'Branch and mortgage centre', phone: '+44 20 7946 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'Mortgage advisers in branch every weekday.', cta: 'Book an appointment', url: ex('branches/london') }),
      L('Albion Bank King Street', 'Manchester', 53.4810, -2.2460, 'g:bank:1:#1d3b5c', { info: 'Branch, business banking', phone: '+44 161 496 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'Business banking team on the first floor.', cta: 'Book an appointment', url: ex('branches/manchester') }),
      L('Albion Bank Colmore Row', 'Birmingham', 52.4810, -1.9000, 'g:bank:2:#1d3b5c', { info: 'Branch', phone: '+44 121 496 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'Cash and coin counter, safe deposit boxes.', cta: 'Book an appointment', url: ex('branches/birmingham') }),
      L('Albion Bank St Andrew Square', 'Edinburgh', 55.9545, -3.1930, 'g:bank:0:#1d3b5c', { info: 'Branch and private banking', phone: '+44 131 496 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'Private banking by appointment.', cta: 'Book an appointment', url: ex('branches/edinburgh') }),
      L('Albion Bank Buchanan Street', 'Glasgow', 55.8610, -4.2540, 'g:bank:1:#1d3b5c', { info: 'Branch', phone: '+44 141 496 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'Open Saturday mornings.', cta: 'Book an appointment', url: ex('branches/glasgow') }),
      L('Albion Bank Queen Street', 'Cardiff', 51.4820, -3.1750, 'g:bank:2:#1d3b5c', { info: 'Branch · Welsh spoken', phone: '+44 29 2018 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'Gwasanaeth Cymraeg ar gael.', cta: 'Book an appointment', url: ex('branches/cardiff') }),
      L('Albion Bank Donegall Place', 'Belfast', 54.5975, -5.9300, 'g:bank:0:#1d3b5c', { info: 'Branch', phone: '+44 28 9018 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'Northern Ireland head office upstairs.', cta: 'Book an appointment', url: ex('branches/belfast') }),
      L('Albion Bank Park Row', 'Leeds', 53.7990, -1.5470, 'g:bank:1:#1d3b5c', { info: 'Branch', phone: '+44 113 496 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'Student accounts and international payments.', cta: 'Book an appointment', url: ex('branches/leeds') }),
      L('Albion Bank Corn Street', 'Bristol', 51.4545, -2.5930, 'g:bank:2:#1d3b5c', { info: 'Branch', phone: '+44 117 496 0300', hours: wk('9:30-16:30', '9:30-13:00', ''), desc: 'In the old banking quarter.', cta: 'Book an appointment', url: ex('branches/bristol') }),
    ],
  },
  offices: {
    title: 'Northwind Partners', subtitle: 'Our offices',
    terrain: 'outline', markerStyle: 'text', finish: 'frosted', label: { lines: ['name', 'info'], look: 'pill' },
    outline: { gradient: true, a: '#5B86A3', b: '#D08A62' }, routes: off, background: 'studio',
    locations: [
      L('New York (HQ)', 'New York', 40.7536, -73.9832, 'g:glasscube:0:#2f3e4a', { info: '1250 Sixth Avenue', phone: '+1 212 555 0100', hours: wk('8:30-18:00', '', ''), desc: 'Headquarters and client centre.', cta: 'Get directions', url: ex('offices/nyc') }),
      L('London', 'London', 51.5155, -0.0922, 'g:lowoffice:1:#2f3e4a', { info: '20 Moorgate', phone: '+44 20 7946 0100', hours: wk('8:30-18:00', '', ''), desc: 'EMEA hub.', cta: 'Get directions', url: ex('offices/london') }),
      L('Frankfurt', 'Frankfurt', 50.1109, 8.6821, 'g:slabtower:2:#2f3e4a', { info: 'Taunusanlage 8', phone: '+49 69 5555 0100', hours: wk('8:30-18:00', '', ''), desc: 'Banking practice.', cta: 'Get directions', url: ex('offices/frankfurt') }),
      L('Singapore', 'Singapore', 1.2830, 103.8510, 'g:cylindertower:0:#2f3e4a', { info: '8 Marina View', phone: '+65 6555 0100', hours: wk('8:30-18:00', '', ''), desc: 'APAC hub.', cta: 'Get directions', url: ex('offices/singapore') }),
      L('Tokyo', 'Tokyo', 35.6810, 139.7660, 'g:office:2:#2f3e4a', { info: 'Marunouchi 2-7-3', phone: '+81 3 5555 0100', hours: wk('9:00-18:00', '', ''), desc: 'Japan practice.', cta: 'Get directions', url: ex('offices/tokyo') }),
      L('São Paulo', 'São Paulo', -23.5870, -46.6810, 'g:coworking:0:#2f3e4a', { info: 'Av. Faria Lima 3477', phone: '+55 11 5555 0100', hours: wk('9:00-18:00', '', ''), desc: 'Latin America.', cta: 'Get directions', url: ex('offices/saopaulo') }),
      L('Sydney', 'Sydney', -33.8650, 151.2090, 'g:lowoffice:0:#2f3e4a', { info: '1 Farrer Place', phone: '+61 2 5555 0100', hours: wk('8:30-17:30', '', ''), desc: 'Australia and New Zealand.', cta: 'Get directions', url: ex('offices/sydney') }),
      L('Toronto', 'Toronto', 43.6480, -79.3810, 'g:artdeco:0:#2f3e4a', { info: '100 King St W', phone: '+1 416 555 0100', hours: wk('8:30-17:30', '', ''), desc: 'Canada.', cta: 'Get directions', url: ex('offices/toronto') }),
    ],
  },
  wedding: {
    title: 'Ava & Theo', subtitle: 'Lisbon · 18–20 June 2027',
    terrain: 'relief', markerStyle: 'glyph', finish: 'paper', routes: { show: true, style: 'dashed', animate: true, arc: 0.2 }, background: 'studio',
    locations: [
      L('Welcome drinks', 'Lisbon', 38.7110, -9.1440, 'g:winebar:0', { glyph: '🥂', date: 'Fri 18 Jun · 19:00', info: 'Rooftop, Chiado', desc: 'Come as you are. Sunset over the river.' }),
      L('Ceremony', 'Sintra', 38.7876, -9.3904, 'g:church2:0', { glyph: '💍', date: 'Sat 19 Jun · 16:00', info: 'Quinta da Regaleira chapel', desc: 'Coaches leave the hotel at 14:45.' }),
      L('Reception', 'Sintra', 38.7930, -9.4100, 'g:palacehotel:0', { glyph: '🥂', date: 'Sat 19 Jun · 18:30', info: 'Palácio de Seteais', desc: 'Dinner in the garden, dancing till late.' }),
      L('Farewell brunch', 'Cascais', 38.6970, -9.4210, 'g:beach:0', { glyph: '☀️', date: 'Sun 20 Jun · 11:00', info: 'Beach club, Cascais', desc: 'Swimsuits encouraged.' }),
      L('Guest hotel', 'Lisbon', 38.7200, -9.1460, 'g:boutiquehotel2:0', { glyph: '🏨', info: 'Room block until 1 May', desc: 'Use code AVATHEO for the wedding rate.', cta: 'Book a room', url: ex('rooms') }),
      L('Lisbon airport', 'Lisbon', 38.7742, -9.1342, 'g:terminal:0', { glyph: '✈️', info: 'LIS · 20 min to the hotel', desc: 'Shuttles on Friday every hour from noon.' }),
    ],
  },
  franchise: {
    title: 'Burgerhaus', subtitle: 'Find your nearest Burgerhaus',
    terrain: 'flat', markerStyle: 'tether', finish: 'tint', cardColour: { a: '#FFF4D6', b: '#F2B33D' }, routes: off, background: 'studio',
    locations: [
      L('Burgerhaus Wicker Park', 'Chicago', 41.9100, -87.6770, 'g:fastfood:0:#c0392b', { info: 'Drive-thru · Open late', phone: '+1 312 555 0140', hours: wk('10:30-01:00', '10:30-02:00', '10:30-00:00'), cta: 'Order now', url: ex('order/chicago') }),
      L('Burgerhaus South Congress', 'Austin', 30.2500, -97.7490, 'g:diner:1:#c0392b', { info: 'Patio · Dog friendly', phone: '+1 512 555 0177', hours: wk('10:30-23:00', '10:30-00:00', '10:30-22:00'), cta: 'Order now', url: ex('order/austin') }),
      L('Burgerhaus Capitol Hill', 'Denver', 39.7340, -104.9790, 'g:fastfood:1:#c0392b', { info: 'Drive-thru', phone: '+1 303 555 0122', hours: wk('10:30-23:00'), cta: 'Order now', url: ex('order/denver') }),
      L('Burgerhaus Midtown', 'Atlanta', 33.7810, -84.3830, 'g:stripmall:0:#c0392b', { info: 'Free parking', phone: '+1 404 555 0108', hours: wk('10:30-23:00'), cta: 'Order now', url: ex('order/atlanta') }),
      L('Burgerhaus Deep Ellum', 'Dallas', 32.7840, -96.7830, 'g:diner:0:#c0392b', { info: 'Live music Fridays', phone: '+1 214 555 0190', hours: wk('10:30-00:00', '10:30-02:00', '10:30-22:00'), cta: 'Order now', url: ex('order/dallas') }),
      L('Burgerhaus Pearl', 'Portland', 45.5280, -122.6830, 'g:foodtruck:0:#c0392b', { info: 'Food truck pod', phone: '+1 503 555 0133', hours: wk('11:00-21:00', '11:00-22:00', '12:00-20:00'), cta: 'Order now', url: ex('order/portland') }),
      L('Burgerhaus Gaslamp', 'San Diego', 32.7110, -117.1600, 'g:fastfood:2:#c0392b', { info: 'Walk-up window', phone: '+1 619 555 0155', hours: wk('10:30-01:00', '10:30-02:00', '10:30-00:00'), cta: 'Order now', url: ex('order/sandiego') }),
      L('Burgerhaus Midtown', 'Phoenix', 33.4730, -112.0740, 'g:gasstation:0:#c0392b', { info: 'Inside the Fuel Stop', phone: '+1 602 555 0161', hours: wk('6:00-00:00'), cta: 'Order now', url: ex('order/phoenix') }),
    ],
  },
  campus: {
    title: 'Halden University', subtitle: 'One university, seven campuses',
    terrain: 'relief', markerStyle: 'text', finish: 'paper', label: { lines: ['name', 'city', 'info'], look: 'card' }, routes: off, background: 'studio',
    locations: [
      L('Halden Main Campus', 'Boston', 42.3600, -71.0920, 'g:university:0:#7a2e2a', { info: 'Arts, Sciences, Law', desc: '28,000 students on the Charles River.', cta: 'Visit campus', url: ex('campus/boston') }),
      L('Halden Medical School', 'Philadelphia', 39.9500, -75.1930, 'g:hospital:0:#7a2e2a', { info: 'Medicine and Nursing', desc: 'Teaching hospital and research labs.', cta: 'Visit campus', url: ex('campus/philly') }),
      L('Halden Tech', 'San Francisco', 37.7700, -122.3910, 'g:campus:0:#7a2e2a', { info: 'Engineering and AI', desc: 'The ring building at Mission Bay.', cta: 'Visit campus', url: ex('campus/sf') }),
      L('Halden Library London', 'London', 51.5246, -0.1340, 'g:library2:0:#7a2e2a', { info: 'Study abroad centre', desc: 'Bloomsbury base for semester programmes.', cta: 'Visit campus', url: ex('campus/london') }),
      L('Halden Business School', 'Singapore', 1.2970, 103.7770, 'g:glasscube:1:#7a2e2a', { info: 'MBA and Executive Education', desc: 'Asia-Pacific business school.', cta: 'Visit campus', url: ex('campus/singapore') }),
      L('Halden Arts', 'Florence', 43.7700, 11.2560, 'lm:duomo', { info: 'Art History and Design', desc: 'Studios a short walk from the Duomo.', cta: 'Visit campus', url: ex('campus/florence') }),
      L('Halden Field Station', 'Reykjavík', 64.1400, -21.9500, 'g:ecolodge:0:#7a2e2a', { info: 'Earth and Climate Sciences', desc: 'Glaciers, geysers and the northern lights.', cta: 'Visit campus', url: ex('campus/iceland') }),
    ],
  },
  wineries: {
    title: 'The Vineland Collection', subtitle: 'Eight estates, eight terroirs',
    terrain: 'relief', markerStyle: 'tether', finish: 'paper', cardColour: { a: '#F5EBDD' }, routes: off, background: 'studio',
    locations: [
      L('Clos Saint-Aubin', 'Bordeaux', 44.9000, -0.1500, 'g:castle:0', { info: 'Saint-Émilion Grand Cru', hours: wk('10:00-18:00', '10:00-17:00', ''), desc: 'Cellar tours and tastings by appointment.', cta: 'Book a tasting', url: ex('taste/bordeaux') }),
      L('Silverado Ridge', 'Napa', 38.4100, -122.3600, 'g:vineyard:0', { info: 'Cabernet Sauvignon', hours: wk('10:00-17:00'), desc: 'Terrace tastings over the valley.', cta: 'Book a tasting', url: ex('taste/napa') }),
      L('Podere Lucente', 'Montalcino', 43.0580, 11.4890, 'g:farmhouse:0', { info: 'Brunello di Montalcino', hours: wk('10:00-18:00', '10:00-18:00', '11:00-16:00'), desc: 'Lunch among the vines, May to October.', cta: 'Book a tasting', url: ex('taste/tuscany') }),
      L('Quinta do Rio', 'Peso da Régua', 41.1640, -7.7870, 'g:vineyard:2', { info: 'Douro reds and port', hours: wk('10:00-18:00'), desc: 'Terraced slopes above the river.', cta: 'Book a tasting', url: ex('taste/douro') }),
      L('Barossa Hill', 'Tanunda', -34.5230, 138.9600, 'g:vineyard:1', { info: 'Old-vine Shiraz', hours: wk('10:00-17:00'), desc: 'Vines planted in 1888.', cta: 'Book a tasting', url: ex('taste/barossa') }),
      L('Bodega Alta', 'Mendoza', -33.0000, -68.8500, 'g:farmhouse:2', { info: 'High-altitude Malbec', hours: wk('9:30-17:30', '10:00-16:00', ''), desc: 'Andes views from the barrel room.', cta: 'Book a tasting', url: ex('taste/mendoza') }),
      L('Klein Rivier', 'Stellenbosch', -33.9320, 18.8600, 'g:farmhouse:1', { info: 'Chenin Blanc', hours: wk('9:00-17:00'), desc: 'Cape Dutch manor and gardens.', cta: 'Book a tasting', url: ex('taste/stellenbosch') }),
      L('Wairau Bay', 'Blenheim', -41.5130, 173.9600, 'g:vineyard:3', { info: 'Sauvignon Blanc', hours: wk('10:00-17:00'), desc: 'Crisp whites by the sea.', cta: 'Book a tasting', url: ex('taste/marlborough') }),
    ],
  },
  museums: {
    title: 'The Open Collection', subtitle: 'Partner museums, one membership',
    mode: 'dark', terrain: 'outline', markerStyle: 'tether', finish: 'card', routes: off, background: 'studio',
    locations: [
      L('Musée du Louvre', 'Paris', 48.8606, 2.3376, 'lm:louvre', { info: 'Free entry with membership', hours: ['9:00-18:00', '', '9:00-18:00', '9:00-18:00', '9:00-21:00', '9:00-18:00', '9:00-18:00'], desc: 'Skip-the-line entry at the Richelieu wing.', cta: 'Plan a visit', url: ex('visit/louvre') }),
      L('Modern Art Museum', 'New York', 40.7614, -73.9776, 'g:gallery:1', { info: 'Members\' mornings 9:30', hours: wk('10:30-17:30', '10:30-19:00', '10:30-17:30'), desc: 'Early access before public opening.', cta: 'Plan a visit', url: ex('visit/nyc') }),
      L('Galleria Duomo', 'Florence', 43.7731, 11.2560, 'lm:duomo', { info: 'Renaissance masters', hours: wk('8:15-18:30', '8:15-18:30', ''), desc: 'Members get the rooftop terrace.', cta: 'Plan a visit', url: ex('visit/florence') }),
      L('Rijks Collection', 'Amsterdam', 52.3600, 4.8852, 'g:museum:0', { info: 'Golden Age painting', hours: wk('9:00-17:00'), desc: 'Free audio guide for members.', cta: 'Plan a visit', url: ex('visit/amsterdam') }),
      L('Museum of the Pacific', 'Sydney', -33.8600, 151.2090, 'g:library2:1', { info: 'Indigenous art and design', hours: wk('10:00-17:00'), desc: 'Harbourside, beside the Rocks.', cta: 'Plan a visit', url: ex('visit/sydney') }),
      L('Museum of Light', 'Tokyo', 35.6620, 139.7300, 'g:glasscube:0', { info: 'Digital art', hours: wk('10:00-19:00', '10:00-21:00', '10:00-19:00'), desc: 'Immersive rooms, timed entry.', cta: 'Plan a visit', url: ex('visit/tokyo') }),
      L('Museum of Anthropology', 'Mexico City', 19.4260, -99.1860, 'g:museum:2', { info: 'Pre-Columbian collection', hours: ['', '9:00-18:00', '9:00-18:00', '9:00-18:00', '9:00-18:00', '9:00-18:00', '9:00-18:00'], desc: 'The great umbrella courtyard.', cta: 'Plan a visit', url: ex('visit/mexico') }),
      L('Bellas Artes Palace', 'Mexico City', 19.4352, -99.1413, 'lm:bellasartes', { info: 'Murals and opera', hours: ['', '10:00-18:00', '10:00-18:00', '10:00-18:00', '10:00-18:00', '10:00-18:00', '10:00-18:00'], desc: 'Rivera and Orozco murals.', cta: 'Plan a visit', url: ex('visit/bellasartes') }),
    ],
  },
};

export const PRESET_NAMES = {
  restaurants: 'Restaurant group', realestate: 'Real estate developments', travel: 'Travel itinerary', festival: 'Festival series',
  offices: 'Company offices', wedding: 'Wedding weekend', franchise: 'Retail franchise', campus: 'University campuses',
  wineries: 'Wineries and estates', museums: 'Museums and galleries',
};

// Each sample's colours and type suit its industry. Colours show on Pro (Lite keeps Light/Dark);
// fonts show on every plan.
export const SCHEMES = {
  tour: { mode: 'dark', finish: 'tint', cardColour: { a: '#FF4D9D', b: '#7B3CFF' }, custom: { bg: '#24124A', bg2: '#08040F', ink: '#FBF3FF', accent: '#FF4D9D', card: '#1E1238', land: '#5A45A8', sea: '#140C2C', display: 'unbounded', body: 'outfit' } },
  hotels: { mode: 'light', finish: 'paper', custom: { bg: '#F7F3EC', bg2: '#E8E0D2', ink: '#2A2622', accent: '#9C7A4A', card: '#FFFDF9', land: '#FCFAF5', sea: '#DDD5C7', display: 'cormorant', body: 'jost' } },
  stores: { mode: 'light', finish: 'card', custom: { bg: '#F4F6F8', bg2: '#DCE3EA', ink: '#14202E', accent: '#1F6FEB', card: '#FFFFFF', land: '#FFFFFF', sea: '#C5D3E0', display: 'jakarta', body: 'inter' } },
  restaurants: { mode: 'light', custom: { bg: '#F8EFE5', bg2: '#E9D6C1', ink: '#3B2418', accent: '#C2502E', card: '#FFF9F2', land: '#FFF8EE', sea: '#E3C7A8', display: 'youngserif', body: 'dmsans' } },
  realestate: { mode: 'light', custom: { bg: '#EEF3F4', bg2: '#D1DFE2', ink: '#1E2D33', accent: '#3E7C8C', card: '#FFFFFF', land: '#FAFCFC', sea: '#A7C2C9', display: 'italiana', body: 'manrope' } },
  travel: { mode: 'light', custom: { bg: '#FBF1F2', bg2: '#F0D8DE', ink: '#2F2A33', accent: '#E0607E', card: '#FFFFFF', land: '#FFFFFF', sea: '#CBDDE6', display: 'fraunces', body: 'figtree' } },
  festival: { mode: 'dark', custom: { bg: '#10182E', bg2: '#04060C', ink: '#F4F6FF', accent: '#FFB020', card: '#161E33', land: '#2E3A63', sea: '#0A0F1E', display: 'bebas', body: 'sora' } },
  banks: { mode: 'light', custom: { bg: '#F2F5F7', bg2: '#D9E2E8', ink: '#0F2236', accent: '#1D6B5A', card: '#FFFFFF', land: '#FFFFFF', sea: '#C9D6DF', display: 'dmserif', body: 'inter' } },
  offices: { mode: 'light', outline: { gradient: true, a: '#2D5BFF', b: '#8FA8FF' }, custom: { bg: '#F5F6F8', bg2: '#E1E5EA', ink: '#111827', accent: '#2D5BFF', card: '#FFFFFF', land: '#FFFFFF', sea: '#EBEEF2', display: 'grotesk', body: 'inter' } },
  wedding: { mode: 'light', custom: { bg: '#FAF5F0', bg2: '#EEE2D7', ink: '#3A302A', accent: '#B88A6A', card: '#FFFDF9', land: '#FFFDF9', sea: '#D3DDCF', display: 'parisienne', body: 'cormorant' } },
  franchise: { mode: 'light', custom: { bg: '#FFF7E3', bg2: '#FFE2A0', ink: '#2B1A0E', accent: '#D62828', card: '#FFFFFF', land: '#FFFFFF', sea: '#F6D27E', display: 'archivoblack', body: 'poppins' } },
  campus: { mode: 'light', custom: { bg: '#F5F1EA', bg2: '#E3D9C7', ink: '#22201C', accent: '#7A2E2A', card: '#FFFDF8', land: '#FFFDF8', sea: '#C4CCBD', display: 'caslon', body: 'worksans' } },
  wineries: { mode: 'light', custom: { bg: '#F4EDE4', bg2: '#E0D0BB', ink: '#2E1F1A', accent: '#7B1E3A', card: '#FBF6EE', land: '#FBF6EE', sea: '#B7C1AD', display: 'playfair', body: 'lora' } },
  museums: { mode: 'dark', outline: { gradient: true, a: '#E8C27A', b: '#FFFFFF' }, custom: { bg: '#1A1917', bg2: '#050505', ink: '#F3EFE7', accent: '#E8C27A', card: '#1C1B19', land: '#3A3732', sea: '#0D0C0B', display: 'gloock', body: 'albert' } },
};
