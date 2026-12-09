// Pre-paints the terrain styles (Plaster palette) into public/tex/terrain-<style>-<4|8>k.jpg.
// Needs the dev server: npx vite --port 5173. Usage: node tools/bake-terrain.cjs [style ...]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const styles = process.argv.slice(2).length ? process.argv.slice(2) : ['relief', 'flat', 'outline', 'lines'];
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 800, height: 600 } })).newPage();
  await p.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__globe && window.__basePal, null, { timeout: 120000 });
  for (const style of styles) for (const hi of [true, false]) {
    const t0 = Date.now();
    const b64 = await p.evaluate(async ({ style, hi }) => {
      const g = window.__globe; await g.ready; g.paintHi = hi;
      const tex = await g.paint(style, window.__basePal());
      const blob = await new Promise((r) => tex.image.toBlob(r, 'image/jpeg', 0.9));
      tex.dispose();
      const buf = new Uint8Array(await blob.arrayBuffer()); let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      return btoa(s);
    }, { style, hi });
    const out = path.join(__dirname, '..', 'public', 'tex', `terrain-${style}-${hi ? 8 : 4}k.jpg`);
    fs.writeFileSync(out, Buffer.from(b64, 'base64'));
    console.log(out, Math.round(fs.statSync(out).size / 1024) + 'KB', (Date.now() - t0) / 1000 + 's');
  }
  await b.close();
})();
