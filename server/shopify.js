// The Shopify app's server side: the embedded admin page (Apps → Terrafold in the Shopify admin), its API,
// and Shopify's webhooks. The storefront part is the theme app extension in shopify/extensions/terrafold-map,
// which needs nothing from here except the map embed (/embed/<id>) and the app URL it reads from an app metafield.
//
// How it fits together:
// - Shopify installs the app with "Shopify managed installation" (scopes in shopify.app.toml), then opens
//   /shopify inside the admin. The page loads App Bridge, which hands it a short-lived session token (a JWT
//   signed with our app secret). Every call to /shopify/api/* carries that token; no cookies, so it works with
//   third-party cookies blocked.
// - The first call swaps the session token for an expiring offline access token (token exchange), reads the
//   store's ID and domains, and stores our address in an app metafield for the theme block.
// - Linking a store to a Terrafold workspace reuses the /connect consent page the WordPress plugin uses. The
//   page opens in a new tab (it can't be framed), the person signs in or signs up, presses Allow, and the store
//   is linked. It then shows under Connected websites in the editor, where it can be disconnected.
// - Billing for Shopify merchants goes through Shopify App Pricing (App Store rule 1.2). Plans are set up in the
//   Partner Dashboard with handles containing "pro" / "agency"; we read the current plan from the Partner API
//   and apply it to the linked workspace (see plans.js effectivePlan).
import { createHmac, timingSafeEqual } from 'node:crypto';
import { token, sha } from './auth.js';
import { PLANS, effectivePlan, stripePlan, planForShopifyHandles } from './plans.js';

export const SHOP_RE = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/;
const API_VERSION = '2026-10';

const b64json = (s) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));
const safeEq = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Checks an App Bridge session token (HS256 JWT signed with the app secret). Returns { shop } or null. */
export function verifySessionToken(jwt, { apiKey, secret }, nowSec = Date.now() / 1000) {
  const parts = String(jwt || '').split('.');
  if (parts.length !== 3 || !secret) return null;
  try {
    if (b64json(parts[0]).alg !== 'HS256') return null;
    const sig = createHmac('sha256', secret).update(`${parts[0]}.${parts[1]}`).digest('base64url');
    if (!safeEq(sig, parts[2])) return null;
    const c = b64json(parts[1]);
    if (!(c.exp > nowSec - 5) || (c.nbf && c.nbf > nowSec + 5) || c.aud !== apiKey) return null;
    const shop = new URL(c.dest).hostname.toLowerCase();
    if (!SHOP_RE.test(shop) || c.iss !== `https://${shop}/admin`) return null;
    return { shop, user: c.sub || null };
  } catch { return null; }
}

/** Shopify signs webhook bodies: base64 HMAC-SHA256 of the raw body with the app secret. */
export const verifyWebhook = (raw, hmac, secret) => !!secret && !!hmac && safeEq(createHmac('sha256', secret).update(raw, 'utf8').digest('base64'), String(hmac));

export function shopifyConfig(env = process.env) {
  return {
    apiKey: env.SHOPIFY_API_KEY || '', secret: env.SHOPIFY_API_SECRET || '',
    appHandle: env.SHOPIFY_APP_HANDLE || 'terrafold', blockHandle: 'map',
    partner: env.SHOPIFY_PARTNER_ORG_ID && env.SHOPIFY_PARTNER_TOKEN && env.SHOPIFY_APP_ID
      ? { orgId: env.SHOPIFY_PARTNER_ORG_ID, token: env.SHOPIFY_PARTNER_TOKEN, appId: env.SHOPIFY_APP_ID, version: env.SHOPIFY_PARTNER_API_VERSION || API_VERSION }
      : null,
  };
}

const ACTIVE_SUB_QUERY = `query($appId: ID!, $shopId: ID!) { activeSubscription(appId: $appId, shopId: $shopId) { trialEndsAt cancelAtEndOfCycle items { handle } } }`;

/** Mounts the Shopify routes and returns the two hooks the /connect page needs. */
export function mountShopify(app, { db, appUrl, config, fetchFn = globalThis.fetch, log = console, connectLimit, ipOf }) {
  const cfg = config;
  const on = !!(cfg.apiKey && cfg.secret);
  const json = async (r) => { const t = await r.text(); try { return JSON.parse(t); } catch { return { raw: t }; } };

  // ---- Talking to Shopify
  async function exchange(shop, idToken) {
    const r = await fetchFn(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({
        client_id: cfg.apiKey, client_secret: cfg.secret,
        grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
        subject_token: idToken, subject_token_type: 'urn:ietf:params:oauth:token-type:id_token',
        requested_token_type: 'urn:shopify:params:oauth:token-type:offline-access-token', expiring: '1',
      }),
    });
    const j = await json(r);
    if (!r.ok || !j.access_token) throw new Error(`token exchange failed (${r.status})`);
    saveTokens(shop, j);
    return j.access_token;
  }
  async function refresh(shop, refreshToken) {
    const r = await fetchFn(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({ client_id: cfg.apiKey, client_secret: cfg.secret, grant_type: 'refresh_token', refresh_token: refreshToken }),
    });
    const j = await json(r);
    if (!r.ok || !j.access_token) return null;
    saveTokens(shop, j);
    return j.access_token;
  }
  function saveTokens(shop, j) {
    const t = Date.now();
    db.setShopTokens(shop, {
      accessToken: j.access_token, accessExpiresAt: j.expires_in ? t + j.expires_in * 1000 : null,
      refreshToken: j.refresh_token || null, refreshExpiresAt: j.refresh_token_expires_in ? t + j.refresh_token_expires_in * 1000 : null,
    });
  }
  /** A working access token: the stored one, a refreshed one, or (with a session token) a fresh exchange. */
  async function accessToken(shop, idToken = null) {
    const row = db.shop(shop), t = Date.now() + 60e3;
    if (row?.access_token && (!row.access_expires_at || row.access_expires_at > t)) return row.access_token;
    if (row?.refresh_token && (!row.refresh_expires_at || row.refresh_expires_at > t)) { const a = await refresh(shop, row.refresh_token); if (a) return a; }
    return idToken ? exchange(shop, idToken) : null;
  }
  async function admin(shop, at, query, variables = {}) {
    const r = await fetchFn(`https://${shop}/admin/api/${API_VERSION}/graphql.json`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-shopify-access-token': at }, body: JSON.stringify({ query, variables }),
    });
    const j = await json(r);
    if (!r.ok || j.errors) throw new Error(`Admin API ${r.status}: ${JSON.stringify(j.errors || j).slice(0, 200)}`);
    return j.data;
  }

  /** Store ID and domains, and our address in an app metafield the theme block reads (app.metafields.terrafold.app_url). */
  async function syncShop(shop, at) {
    const d = await admin(shop, at, '{ shop { id name myshopifyDomain primaryDomain { host } } currentAppInstallation { id } }');
    db.setShopInfo(shop, { gid: d.shop.id, name: d.shop.name || '', primaryHost: d.shop.primaryDomain?.host?.toLowerCase() || null });
    const m = await admin(shop, at, 'mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { userErrors { field message } } }', {
      m: [{ ownerId: d.currentAppInstallation.id, namespace: 'terrafold', key: 'app_url', type: 'single_line_text_field', value: appUrl }],
    });
    if (m.metafieldsSet?.userErrors?.length) log.warn?.(`[shopify] metafield for ${shop}: ${JSON.stringify(m.metafieldsSet.userErrors)}`);
  }

  /** The plan this store pays for through Shopify App Pricing. Partner API is the source of truth. */
  async function refreshPlan(shop) {
    const row = db.shop(shop);
    if (!cfg.partner || !row?.shop_gid) return row?.plan || 'lite';
    const p = cfg.partner;
    const r = await fetchFn(`https://partners.shopify.com/${p.orgId}/api/${p.version}/graphql.json`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-shopify-access-token': p.token },
      body: JSON.stringify({ query: ACTIVE_SUB_QUERY, variables: { appId: p.appId.startsWith('gid://') ? p.appId : `gid://shopify/App/${p.appId}`, shopId: row.shop_gid } }),
    });
    const j = await json(r);
    if (!r.ok || j.errors) { log.warn?.(`[shopify] partner API for ${shop}: ${r.status} ${JSON.stringify(j.errors || '').slice(0, 200)}`); return row.plan; }
    const sub = j.data?.activeSubscription;
    const plan = sub ? planForShopifyHandles((sub.items || []).map((i) => i.handle)) : 'lite';
    db.setShopPlan(shop, plan);
    return plan;
  }

  // ---- The embedded admin page
  app.get('/shopify', (c) => {
    const shop = String(c.req.query('shop') || '').toLowerCase();
    // Shopify requires this so only the store's own admin can frame the page.
    c.header('Content-Security-Policy', `frame-ancestors ${SHOP_RE.test(shop) ? `https://${shop} ` : ''}https://admin.shopify.com`);
    c.header('Cache-Control', 'no-store');
    if (!on) return c.html('<!doctype html><meta charset="utf-8"><title>Terrafold</title><p style="font:15px system-ui;padding:24px">The Shopify app is not set up on this server yet (SHOPIFY_API_KEY / SHOPIFY_API_SECRET).</p>', 503);
    return c.html(adminPage({ apiKey: cfg.apiKey }));
  });

  // ---- Its API: every call is authorised by an App Bridge session token
  const authed = async (c, next) => {
    if (!on) return c.json({ error: 'The Shopify app is not set up on this server.' }, 503);
    const m = /^Bearer\s+(\S+)$/i.exec(c.req.header('authorization') || '');
    const s = m && verifySessionToken(m[1], cfg);
    if (!s) return c.json({ error: 'Your Shopify session expired. Reload the page.' }, 401);
    c.set('shop', s.shop); c.set('idToken', m[1]);
    return next();
  };

  const status = (shop) => {
    const row = db.shop(shop), ws = row?.workspace_id && db.workspace(row.workspace_id);
    const handle = shop.replace(/\.myshopify\.com$/, '');
    const out = {
      shop, name: row?.name || handle, primaryHost: row?.primary_host || null,
      shopifyPlan: row?.plan || 'lite', billingSynced: !!cfg.partner,
      pricingUrl: `https://admin.shopify.com/store/${handle}/charges/${cfg.appHandle}/pricing_plans`,
      addBlockUrl: `https://${shop}/admin/themes/current/editor?template=index&addAppBlockId=${cfg.apiKey}/${cfg.blockHandle}&target=newAppsSection`,
      editorUrl: `${appUrl}/`, workspace: null, maps: [],
    };
    if (!ws) return out;
    const plan = effectivePlan(ws);
    const stripeP = stripePlan(ws);
    out.workspace = { name: ws.name, plan, planName: PLANS[plan].name, via: plan === 'lite' ? null : stripeP === plan ? 'terrafold' : 'shopify' };
    // No "allowed websites" warning needed here: a connected store counts as allowed (see /embed in app.js).
    out.maps = db.maps(ws.id).map((m) => ({ id: m.id, title: m.title || 'Untitled map', places: m.n_locations, updated_at: m.updated_at, embed: `${appUrl}/embed/${m.id}` }));
    return out;
  };

  app.post('/shopify/api/session', authed, async (c) => {
    const shop = c.get('shop');
    const before = db.shop(shop);
    db.installShop(shop);
    try {
      // First open after install (or reinstall), or an expired token: get a token and read the store.
      const fresh = !before || before.uninstalled_at || !before.shop_gid;
      if (fresh) await syncShop(shop, await accessToken(shop, c.get('idToken')));
      if (cfg.partner && (fresh || !before.plan_checked_at || Date.now() - before.plan_checked_at > 10 * 60e3)) await refreshPlan(shop);
    } catch (e) { log.error?.(`[shopify] session for ${shop}: ${e.message}`); }
    return c.json(status(shop));
  });

  app.post('/shopify/api/link', authed, async (c) => {
    if (!connectLimit(ipOf(c))) return c.json({ error: 'Too many attempts. Try again later.' }, 429);
    const state = token();
    db.createShopLink(sha(state), c.get('shop'), 15 * 60e3);
    return c.json({ url: `${appUrl}/connect?shopify=${encodeURIComponent(state)}` });
  });

  app.post('/shopify/api/unlink', authed, (c) => { db.unlinkShop(c.get('shop')); return c.json(status(c.get('shop'))); });

  // ---- Webhooks (app/uninstalled, app_subscriptions/update and the three mandatory compliance topics)
  app.post('/shopify/webhooks', async (c) => {
    const raw = await c.req.text();
    if (!verifyWebhook(raw, c.req.header('x-shopify-hmac-sha256'), cfg.secret)) return c.text('Unauthorized', 401);
    const topic = c.req.header('x-shopify-topic') || '';
    const shop = String(c.req.header('x-shopify-shop-domain') || '').toLowerCase();
    let body = {}; try { body = JSON.parse(raw); } catch {}
    try {
      if (topic === 'app/uninstalled' && SHOP_RE.test(shop)) db.uninstallShop(shop);
      else if (topic === 'app_subscriptions/update' && SHOP_RE.test(shop)) {
        if (cfg.partner) await refreshPlan(shop);
        else {
          // Without Partner API access, fall back to the webhook itself (less exact around scheduled downgrades).
          const s = body.app_subscription || {};
          const handle = body.plan_handle || s.plan_handle || s.name;
          db.setShopPlan(shop, String(s.status || '').toUpperCase() === 'ACTIVE' ? planForShopifyHandles([handle]) : 'lite');
        }
      } else if (topic === 'shop/redact' && SHOP_RE.test(body.shop_domain || shop)) db.deleteShop(body.shop_domain || shop);
      // customers/data_request and customers/redact: Terrafold stores no data about a store's customers.
    } catch (e) { log.error?.(`[shopify] webhook ${topic}: ${e.message}`); return c.text('Error', 500); }
    return c.text('OK');
  });

  // ---- Used by the /connect page when the request came from the Shopify app
  return {
    pendingLink: (state) => (state ? db.shopLink(sha(String(state))) : null),
    approveLink(state, wsId, userId) {
      const row = db.takeShopLink(sha(String(state)));
      if (!row) return null;
      db.linkShop({ shop: row.shop, wsId, userId, tokenHash: sha(token()) }); // the site token is unused: the app server is ours
      return row.shop;
    },
  };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** The page merchants see under Apps → Terrafold. Plain HTML styled to sit comfortably in the Shopify admin. */
export function adminPage({ apiKey }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="shopify-api-key" content="${esc(apiKey)}">
<script src="https://cdn.shopify.com/shopifycloud/app-bridge.js"></script>
<title>Terrafold</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f1f1;color:#303030;font:14px/1.5 -apple-system,BlinkMacSystemFont,"San Francisco","Segoe UI",Roboto,"Helvetica Neue",sans-serif}
main{max-width:880px;margin:0 auto;padding:20px 16px 48px}
.card{background:#fff;border-radius:12px;box-shadow:0 1px 0 rgba(26,26,26,.07),0 1px 2px rgba(26,26,26,.15);padding:20px;margin:0 0 16px}
h1{font-size:20px;margin:0 0 4px;font-weight:650}h2{font-size:15px;margin:0 0 8px;font-weight:650}p{margin:0 0 10px}.muted{color:#616161}
.brand{display:flex;align-items:center;gap:12px;margin:0 0 16px}.brand img{width:40px;height:40px;border-radius:10px;background:#F4EFE6;padding:6px}
button,.btn{font:inherit;font-weight:600;border-radius:8px;padding:7px 14px;border:0;cursor:pointer;background:#fff;color:#303030;box-shadow:inset 0 -1px 0 #b5b5b5,inset 0 0 0 1px #e3e3e3;text-decoration:none;display:inline-block}
.primary{background:#303030;color:#fff;box-shadow:inset 0 -1px 0 #000}.link{background:none;box-shadow:none;color:#005bd3;padding:0;font-weight:500}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
ol.steps{margin:0;padding:0;list-style:none;counter-reset:s}ol.steps li{counter-increment:s;display:grid;grid-template-columns:28px 1fr;gap:10px;padding:12px 0;border-top:1px solid #ebebeb}
ol.steps li:first-child{border-top:0}ol.steps li::before{content:counter(s);width:24px;height:24px;border-radius:50%;background:#A9573A;color:#fff;display:grid;place-items:center;font-weight:650;font-size:12px}
table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:10px 8px;border-top:1px solid #ebebeb;vertical-align:middle}th{font-weight:600;color:#616161;font-size:12px;border-top:0}
code{font:12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;background:#f1f1f1;padding:3px 6px;border-radius:6px}
.badge{display:inline-block;font-size:12px;font-weight:600;border-radius:8px;padding:2px 8px;background:#e3e3e3}.badge.pro{background:#F4E2D8;color:#7A3A22}
.err{color:#8e1f0b}[hidden]{display:none!important}
</style></head><body><main>
<div class="brand"><img src="/favicon.svg" alt=""><div><h1>Terrafold</h1><div class="muted" id="sub">Interactive 3D maps for your store</div></div></div>
<div class="card" id="loading"><p class="muted">Loading…</p></div>
<p class="err" id="err" role="alert" hidden></p>

<section id="connect" hidden>
  <div class="card">
    <h2>Connect your Terrafold account</h2>
    <p>Your maps are made in the Terrafold editor. Connect an account so this store can list your maps and so your Shopify plan applies to it. If you don’t have an account yet, you can create one for free on the next screen.</p>
    <div class="row"><button class="primary" id="btnConnect">Connect account</button><span class="muted" id="waiting" hidden>Waiting for you to press Allow in the new tab…</span></div>
  </div>
</section>

<section id="linked" hidden>
  <div class="card">
    <div class="row" style="justify-content:space-between">
      <div><h2 style="margin:0">Connected to <span id="wsName"></span></h2><div class="muted" id="planLine"></div></div>
      <div class="row"><a class="btn" id="btnPlan" target="_top">Change plan</a><a class="btn primary" id="btnEditor" target="_blank" rel="noopener">Open Terrafold editor</a></div>
    </div>
  </div>
  <div class="card">
    <h2>Add a map to your store</h2>
    <ol class="steps">
      <li><div><b>Make or open a map in the Terrafold editor.</b><div class="muted">Add your stores, venues or stops, and style the globe. Changes you save go live on your store by themselves.</div></div></li>
      <li><div><b>Copy its map ID</b> from the list below.</div></li>
      <li><div><b>Add the Terrafold map block to your theme</b> and paste the ID into it. The button opens the theme editor with the block ready to place; you can move it to any page or section.<div class="row" style="margin-top:8px"><a class="btn primary" id="btnBlock" target="_top">Add map block to theme</a></div></div></li>
    </ol>
  </div>
  <div class="card">
    <h2>Your maps</h2>
    <p class="muted" id="noMaps" hidden>No maps yet. Open the editor to make your first one.</p>
    <table id="maps" hidden><thead><tr><th>Map</th><th>Places</th><th>Map ID</th><th></th></tr></thead><tbody></tbody></table>
  </div>
  <p class="muted">Connected the wrong account? <button class="link" id="btnUnlink">Disconnect</button></p>
</section>
</main>
<script>
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const say = (m) => { const e = $('#err'); e.textContent = m || ''; e.hidden = !m; };
async function call(path) {
  const t = await shopify.idToken();
  const r = await fetch(path, { method: 'POST', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: '{}' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Reload the page.');
  return j;
}
let S = null, polling = null;
function draw(s) {
  S = s; $('#loading').hidden = true;
  $('#connect').hidden = !!s.workspace; $('#linked').hidden = !s.workspace;
  if (!s.workspace) return;
  if (polling) { clearInterval(polling); polling = null; $('#waiting').hidden = true; shopify.toast.show('Account connected'); }
  $('#wsName').textContent = s.workspace.name;
  const w = s.workspace;
  $('#planLine').innerHTML = '<span class="badge ' + (w.plan === 'lite' ? '' : 'pro') + '">' + esc(w.planName) + '</span> ' +
    (w.via === 'terrafold' ? 'through your Terrafold account' : w.via === 'shopify' ? 'billed through Shopify' : 'free plan: 1 map, up to 10 places, Terrafold badge');
  $('#btnPlan').href = s.pricingUrl; $('#btnPlan').hidden = w.via === 'terrafold';
  $('#btnPlan').textContent = w.plan === 'lite' ? 'Upgrade' : 'Change plan';
  $('#btnEditor').href = s.editorUrl; $('#btnBlock').href = s.addBlockUrl;
  $('#noMaps').hidden = s.maps.length > 0; $('#maps').hidden = !s.maps.length;
  $('#maps tbody').innerHTML = s.maps.map((m) => '<tr><td><b>' + esc(m.title) + '</b></td><td>' + m.places + '</td><td><code>' + esc(m.id) + '</code></td><td><button data-copy="' + esc(m.id) + '">Copy ID</button></td></tr>').join('');
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); shopify.toast.show('Map ID copied'); }
  catch { prompt('Copy this map ID', b.dataset.copy); }
});
$('#btnConnect').onclick = async () => {
  say();
  const tab = window.open('about:blank', '_blank');
  try {
    const { url } = await call('/shopify/api/link');
    if (tab) tab.location.href = url; else window.open(url, '_blank');
    $('#waiting').hidden = false;
    clearInterval(polling); let n = 0;
    polling = setInterval(async () => { if (++n > 150) { clearInterval(polling); polling = null; $('#waiting').hidden = true; return; } try { draw(await call('/shopify/api/session')); } catch {} }, 4000);
  } catch (x) { tab?.close(); say(x.message); }
};
$('#btnUnlink').onclick = async () => { say(); try { draw(await call('/shopify/api/unlink')); } catch (x) { say(x.message); } };
window.addEventListener('focus', () => { if (S && !S.workspace) call('/shopify/api/session').then(draw).catch(() => {}); });
call('/shopify/api/session').then(draw).catch((x) => { $('#loading').hidden = true; say(x.message); });
</script></body></html>`;
}
