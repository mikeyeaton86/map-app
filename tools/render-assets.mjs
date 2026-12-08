// Renders public/assets/buildings/<type>.{jpg,png,mp4} from tools/render.html.
// Usage: npm run dev (port 5173) in another shell, then: npm run assets
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';

const base = process.env.BASE || 'http://localhost:5173/tools/render.html';
const out = new URL('../public/assets/buildings/', import.meta.url).pathname;
const tmp = '/tmp/map-app-frames';
mkdirSync(out, { recursive: true });
const types = (process.env.TYPES || 'tower,arena,cafe,museum,pavilion,townhouse').split(',');
const FRAMES = 72;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const type of types) {
  const shoot = async (mode, w, h) => {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', (e) => console.log(type, mode, 'ERR', e.message));
    await p.goto(`${base}?type=${type}&mode=${mode}&w=${w}&h=${h}`);
    await p.waitForFunction('window.DONE', null, { timeout: 120000 });
    return p;
  };
  let p = await shoot('photo', 800, 600);
  await p.screenshot({ path: `${out}${type}.jpg`, type: 'jpeg', quality: 86 }); await p.close();
  p = await shoot('cutout', 800, 800);
  await p.screenshot({ path: `${tmp}-${type}-cut.png`, omitBackground: true }); await p.close();
  // White die-cut edge for the sticker look.
  execFileSync('python3', ['-I', new URL('./sticker.py', import.meta.url).pathname, `${tmp}-${type}-cut.png`, `${out}${type}-cutout.png`]);
  p = await shoot('clip', 480, 360);
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp);
  for (let i = 0; i < FRAMES; i++) {
    await p.evaluate((t) => window.frame(t), i / FRAMES);
    await p.screenshot({ path: `${tmp}/${String(i).padStart(3, '0')}.png` });
  }
  await p.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '24', '-i', `${tmp}/%03d.png`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', `${out}${type}.mp4`]);
  console.log('ok', type);
}
await browser.close();
