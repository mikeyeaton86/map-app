# Terrafold (prototype)

A customizable 3D globe for showing places: tour venues, store locations, offices, anything.
Locations animate in, routes draw themselves between stops, and each place opens a card with
whatever matters (tickets, hours, directions). It embeds responsively on desktop and phones.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

Add `#embed` (or `?embed=1`) to the URL for the chrome-free embed view. `?config=<base64url JSON>`
loads a map from the URL, which is what the generated embed code uses.

## Hosted backend

`npm run build && npm run server` runs the full product on http://localhost:8787: accounts, maps saved
to your account, embeds by map ID (`/embed/<id>`), the Pro check on the server, allowed websites,
shared analytics, team invites and Paddle billing. Setup, Paddle and deployment (Render): [docs/backend.md](docs/backend.md).

## What's in it

- **Globes**: Satellite (NASA Blue Marble at full 21600 x 10800 resolution: an 8K base on desktop,
  4K on phones, plus 2700 px tiles that stream in as you zoom), Plaster relief (hillshade baked
  from NASA's 10K topography, soft-lit into the palette colour, Natural Earth 1:10m coastlines) and
  Atlas (flat land, hairline 1:10m coasts, graticule).
- **Hero markers**: Tethered card (sways on its thread as the globe moves), Cut-out sticker
  (die-cut white edge, peels up on hover), Real-scale model (3D building standing on the terrain,
  leaning toward the viewer like a pop-up), Moving photo (looping clip in a framed print with a
  live tag). Plus a Glyph/emoji marker. Style can be set per map or per location.
- **Customization**: three palettes (Ivory & Ink, Graphite, Coastal Slate) plus any accent colour,
  card finishes (paper texture, frosted glass, ink, accent gradient), marker size, route style,
  arc height and draw-on animation, studio/solid/transparent background.
- **Locations**: unlimited, worldwide. Search the built-in city list, type coordinates, or click
  the globe to drop one. Reorder, edit, upload a photo, clip or cut-out PNG per location.
  Crowded markers collapse to dots automatically so dense maps stay readable.
- **Embed**: responsive iframe snippet (16:10 desktop, 4:5 phones), phone/desktop preview,
  JSON export and import.

## Layout

- `src/globe.js` – three.js stage, surfaces, lighting, routes, models, camera flights
- `src/markers.js` – DOM marker layer (projection, occlusion, declutter, sway)
- `src/library/` – building library: `landmarks.js` (41 real landmarks, auto-matched to their city), `generic.js` (50 building types × 4 styles × 10 colours), `kit.js` (shared modelling kit), `index.js` (keys, catalogue, normalised models)
- `src/library/custom.js` – your own glTF/GLB models (photoreal scans, licensed landmarks): upload (kept in IndexedDB) or a public https link (travels with the embed). DRACO and meshopt compression supported; decoder in `public/draco/`.
- `src/studio.js` – offscreen renderer that shoots photos, die-cut stickers, thumbnails and live turntable frames from any library model
- `src/hours.js` – weekly opening hours, open-now status in each location's own time zone (tz-lookup), tel: links
- `src/styles.js` – 20 design styles (palette, self-hosted type pairing, default surface/marker/finish); Lite gets 3
- `src/links.js` – booking and review links (Expedia, Booking.com, Yelp, Tripadvisor…), named from the URL
- `src/main.js` – state, editor, info sheet, embed
- `tools/grade-bluemarble.py` – cuts and grades the Blue Marble source into `public/tex/` (base + `bm/` tiles)
- `tools/hillshade.py` – bakes `public/tex/relief-{8,4}k.jpg` from the NASA topography map
- `design/` – mood boards and render scripts

## Prototype limits / next steps

- Building photos, stickers and clips are rendered live from the library; real photos drop in per location.
  Automatic background removal for stickers would come from an image API.
- Close-up zoom tops out at Blue Marble's 500 m per pixel. Street-level detail would need a commercial
  tile service (Mapbox, Cesium or Google 3D Tiles), which also brings real building footprints.
- Uploaded clips are kept for the browser session only; a real backend would host media.

Imagery: NASA Visible Earth, Blue Marble Next Generation (Aug 2004) and NASA topography. Coastlines: Natural Earth via world-atlas.
