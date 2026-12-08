# Map Studio (prototype)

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

## What's in it

- **Globes**: Satellite (NASA Blue Marble true colour, bump-mapped terrain, thin atmosphere),
  Plaster relief (hillshade baked from the topography map in the palette colours) and Atlas
  (flat land, hairline coasts, graticule).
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
- `src/buildings.js` – procedural building miniatures (shared by the live models and the asset renderer)
- `src/main.js` – state, editor, info sheet, embed
- `tools/render-assets.mjs` – shoots `public/assets/buildings/*` (photo, sticker, clip) with Playwright + ffmpeg
- `design/` – mood boards and render scripts

## Prototype limits / next steps

- Sample photos and clips are rendered miniatures; real photos drop in per location.
  Automatic background removal for stickers would come from an image API.
- Close-up zoom uses the 4K Blue Marble texture; production would stream satellite tiles
  (Mapbox, Cesium or Google 3D Tiles) and real building footprints for the model marker.
- Uploaded clips are kept for the browser session only; a real backend would host media.

Imagery: NASA Visible Earth, Blue Marble (via the three-globe example assets).
