// Production entry: the API, the map-ID embed route and the built editor (dist/) on one port.
// Configure with environment variables; see .env.example.
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { readFileSync, existsSync } from 'node:fs';
import { makePaddle } from './paddle.js';
import { openDb } from './db.js';
import { makeMailer } from './mail.js';
import { createApp } from './app.js';

const env = process.env;
const port = +env.PORT || 8787;
const appUrl = (env.APP_URL || `http://localhost:${port}`).replace(/\/$/, '');
const dist = env.DIST_DIR || 'dist';

const db = openDb();
setInterval(() => db.purgeSessions(), 6 * 3600e3).unref();
const paddle = makePaddle({ apiKey: env.PADDLE_API_KEY, env: env.PADDLE_ENV === 'production' ? 'production' : 'sandbox' });

// Read the built page once (re-read in development so a rebuild shows up without a restart).
let tpl = null;
const playerHtml = () => {
  if (tpl && env.NODE_ENV === 'production') return tpl;
  const f = `${dist}/index.html`;
  return (tpl = existsSync(f) ? readFileSync(f, 'utf8') : null);
};

const app = createApp({
  db, paddle, paddleClient: env.PADDLE_CLIENT_TOKEN || null, mailer: makeMailer(env), appUrl, playerHtml,
  trustProxy: env.TRUST_PROXY === '1',
  extraOrigins: (env.EXTRA_ORIGINS || '').split(',').filter(Boolean),
});

// Built editor and its assets. Hashed assets cache for a year; the page itself never caches.
app.use('/assets/*', async (c, next) => { await next(); c.header('Cache-Control', 'public, max-age=31536000, immutable'); });
app.use('/*', serveStatic({ root: dist }));
app.get('*', (c) => { const h = playerHtml(); return h ? c.html(h) : c.text('Run npm run build first.', 503); });

serve({ fetch: app.fetch, port }, () => {
  console.log(`Terrafold on ${appUrl} (port ${port})${paddle ? ` · Paddle ${paddle.env}` : ' · billing off: set PADDLE_API_KEY'}`);
});
