// Shopify app tests: session tokens, token exchange, linking a store through /connect, Shopify billing,
// the embed on a store, and webhooks. Shopify itself is a stubbed fetch.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { openDb } from '../db.js';
import { createApp } from '../app.js';
import { verifySessionToken, verifyWebhook } from '../shopify.js';

const BASE = 'http://localhost:8787';
const KEY = 'test-api-key', SECRET = 'test-api-secret', SHOP = 'demo-store.myshopify.com';
const config = { apiKey: KEY, secret: SECRET, appHandle: 'terrafold', blockHandle: 'map', partner: { orgId: '123', token: 'prtapi_x', appId: '999', version: '2026-10' } };

// ---- Fake Shopify
const calls = [];
let activeSub = null;
async function fakeFetch(url, init = {}) {
  const u = new URL(url); const body = init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : init.body ? JSON.parse(init.body) : {};
  calls.push({ url: u.href, body, headers: init.headers });
  const ok = (j) => new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
  if (u.pathname === '/admin/oauth/access_token') {
    if (body.grant_type === 'urn:ietf:params:oauth:grant-type:token-exchange') {
      assert.equal(body.expiring, '1'); assert.equal(body.client_secret, SECRET);
      return ok({ access_token: 'shpat_1', scope: '', expires_in: 3600, refresh_token: 'shprt_1', refresh_token_expires_in: 7776000 });
    }
    if (body.grant_type === 'refresh_token') return ok({ access_token: 'shpat_2', expires_in: 3600, refresh_token: 'shprt_2', refresh_token_expires_in: 7776000 });
  }
  if (u.pathname.endsWith('/graphql.json') && u.hostname === SHOP) {
    assert.ok(init.headers['x-shopify-access-token'].startsWith('shpat_'));
    if (body.query.includes('metafieldsSet')) { assert.equal(body.variables.m[0].value, BASE); return ok({ data: { metafieldsSet: { userErrors: [] } } }); }
    return ok({ data: { shop: { id: 'gid://shopify/Shop/5678', name: 'Demo Store', myshopifyDomain: SHOP, primaryDomain: { host: 'demostore.com' } }, currentAppInstallation: { id: 'gid://shopify/AppInstallation/1' } } });
  }
  if (u.hostname === 'partners.shopify.com') {
    assert.equal(body.variables.shopId, 'gid://shopify/Shop/5678'); assert.equal(body.variables.appId, 'gid://shopify/App/999');
    return ok({ data: { activeSubscription: activeSub } });
  }
  return new Response('not found', { status: 404 });
}

function sessionToken(over = {}) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const t = Math.floor(Date.now() / 1000);
  const h = enc({ alg: 'HS256', typ: 'JWT' }), p = enc({ iss: `https://${SHOP}/admin`, dest: `https://${SHOP}`, aud: KEY, sub: '42', exp: t + 60, nbf: t - 5, iat: t - 5, jti: 'x', sid: 's', ...over });
  return `${h}.${p}.${createHmac('sha256', over.__secret || SECRET).update(`${h}.${p}`).digest('base64url')}`;
}

let db, app;
before(() => { db = openDb(':memory:'); app = createApp({ db, mailer: { enabled: false }, appUrl: BASE, playerHtml: () => '<!doctype html><html><head><title>T</title></head><body></body></html>', log: { info() {}, warn() {}, error() {} }, shopify: config, shopifyFetch: fakeFetch }); });

const shop = async (path, tok = sessionToken()) => { const r = await app.request(path, { method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: '{}' }); return { status: r.status, body: await r.json() }; };
function client() {
  let cookie = '';
  const call = async (method, path, body) => {
    const r = await app.request(path, { method, headers: { origin: BASE, ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
    return { status: r.status, body: j, headers: r.headers };
  };
  return { get: (p) => call('GET', p), post: (p, b = {}) => call('POST', p, b), del: (p) => call('DELETE', p), put: (p, b) => call('PUT', p, b) };
}
const hook = (topic, payload, secret = SECRET) => {
  const raw = JSON.stringify(payload);
  return app.request('/shopify/webhooks', { method: 'POST', headers: { 'content-type': 'application/json', 'x-shopify-topic': topic, 'x-shopify-shop-domain': SHOP, 'x-shopify-hmac-sha256': createHmac('sha256', secret).update(raw).digest('base64') }, body: raw });
};

test('session tokens: only ours, unexpired, for this app and a real store', () => {
  assert.equal(verifySessionToken(sessionToken(), config)?.shop, SHOP);
  assert.equal(verifySessionToken(sessionToken({ __secret: 'nope' }), config), null);
  assert.equal(verifySessionToken(sessionToken({ exp: 1 }), config), null);
  assert.equal(verifySessionToken(sessionToken({ aud: 'other-app' }), config), null);
  assert.equal(verifySessionToken(sessionToken({ dest: 'https://evil.com', iss: 'https://evil.com/admin' }), config), null);
  assert.equal(verifySessionToken(sessionToken({ iss: 'https://other.myshopify.com/admin' }), config), null);
  assert.ok(verifyWebhook('{"a":1}', createHmac('sha256', SECRET).update('{"a":1}').digest('base64'), SECRET));
  assert.ok(!verifyWebhook('{"a":1}', 'bad', SECRET));
});

test('admin page: framed only by the store admin, loads App Bridge first', async () => {
  const r = await app.request(`/shopify?shop=${SHOP}&host=x&embedded=1`);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-security-policy'), `frame-ancestors https://${SHOP} https://admin.shopify.com`);
  const html = await r.text();
  assert.ok(html.indexOf('app-bridge.js') < html.indexOf('<script>'), 'App Bridge must be the first script');
  assert.ok(html.includes(`content="${KEY}"`));
  assert.equal((await shop('/shopify/api/session', 'garbage')).status, 401);
});

test('first open: token exchange, store info, app metafield; then link through /connect', async () => {
  let s = await shop('/shopify/api/session');
  assert.equal(s.status, 200);
  assert.equal(s.body.workspace, null);
  assert.equal(s.body.name, 'Demo Store');
  assert.equal(s.body.pricingUrl, 'https://admin.shopify.com/store/demo-store/charges/terrafold/pricing_plans');
  assert.ok(s.body.addBlockUrl.includes(`addAppBlockId=${KEY}/map`));
  assert.ok(calls.some((c) => c.body?.query?.includes('metafieldsSet')));
  assert.equal(db.shop(SHOP).access_token, 'shpat_1');

  const { body: { url } } = await shop('/shopify/api/link');
  const path = url.replace(BASE, '');
  const ann = client();
  let page = await ann.get(path);
  assert.equal(page.status, 200);
  assert.match(page.body, /Sign in to connect/);
  assert.match(page.body, /Create free account/);
  assert.equal((await ann.post('/api/auth/signup', { email: 'ann@shop.test', password: 'correct horse battery', name: 'Ann' })).status, 201);
  page = await ann.get(path);
  assert.match(page.body, /Connect <b>Demo Store/);
  const me = (await ann.get('/api/me')).body;
  const map = (await ann.post('/api/maps', { config: { title: 'Our stores', locations: [{ id: 'a', name: 'A', lat: 1, lon: 1 }], domains: 'demostore.com' } })).body;
  assert.ok(map.id, JSON.stringify(map));

  // Someone else's workspace can't be picked.
  const bob = client(); await bob.post('/api/auth/signup', { email: 'bob@x.test', password: 'correct horse battery' });
  const state = new URL(url).searchParams.get('shopify');
  assert.equal((await bob.post('/api/connect/approve', { shopify: state, workspace: me.workspace.id })).status, 404);

  assert.equal((await ann.post('/api/connect/approve', { shopify: state, workspace: me.workspace.id })).status, 200);
  assert.equal((await ann.post('/api/connect/approve', { shopify: state, workspace: me.workspace.id })).status, 400, 'one use only');

  s = await shop('/shopify/api/session');
  assert.equal(s.body.workspace.name, me.workspace.name);
  assert.equal(s.body.workspace.plan, 'lite');
  assert.equal(s.body.maps.length, 1);
  // The store is listed under Connected websites in the editor.
  assert.deepEqual((await ann.get('/api/sites')).body.sites.map((x) => x.host), [SHOP]);
});

test('Shopify billing sets the linked workspace plan; the store counts as an allowed website', async () => {
  activeSub = { trialEndsAt: null, cancelAtEndOfCycle: false, items: [{ handle: 'pro-monthly' }] };
  const r = await hook('app_subscriptions/update', { app_subscription: { status: 'ACTIVE', name: 'Pro' } });
  assert.equal(r.status, 200);
  const s = await shop('/shopify/api/session');
  assert.equal(s.body.workspace.plan, 'pro');
  assert.equal(s.body.workspace.via, 'shopify');

  const ann = client(); await ann.post('/api/auth/login', { email: 'ann@shop.test', password: 'correct horse battery' });
  const me = (await ann.get('/api/me')).body;
  assert.equal(me.workspace.plan, 'pro');
  assert.equal(me.workspace.billing.viaShopify, true);

  // Embed on the store: full version, and framing allowed for the theme editor inside admin.shopify.com.
  const id = s.body.maps[0].id;
  const e = await app.request(`/embed/${id}`, { headers: { referer: `https://${SHOP}/pages/stores` } });
  const csp = e.headers.get('content-security-policy');
  assert.ok(csp.includes('https://admin.shopify.com') && csp.includes(`https://${SHOP}`) && csp.includes('https://demostore.com'), csp);
  assert.match(await e.text(), /"plan":"pro"/);
  const other = await app.request(`/embed/${id}`, { headers: { referer: 'https://copycat.example/' } });
  assert.match(await other.text(), /"plan":"lite"/);

  activeSub = null;
  await hook('app_subscriptions/update', { app_subscription: { status: 'CANCELLED' } });
  assert.equal((await shop('/shopify/api/session')).body.workspace.plan, 'lite');
});

test('webhooks: signature checked, compliance topics answered, uninstall unlinks', async () => {
  assert.equal((await hook('customers/data_request', { shop_domain: SHOP }, 'wrong')).status, 401);
  assert.equal((await hook('customers/data_request', { shop_domain: SHOP, customer: { id: 1 } })).status, 200);
  assert.equal((await hook('customers/redact', { shop_domain: SHOP, customer: { id: 1 } })).status, 200);

  activeSub = { items: [{ handle: 'agency' }] };
  await hook('app_subscriptions/update', {});
  assert.equal(db.shop(SHOP).plan, 'agency');
  assert.equal((await hook('app/uninstalled', { domain: SHOP })).status, 200);
  const row = db.shop(SHOP);
  assert.equal(row.workspace_id, null); assert.equal(row.access_token, null); assert.equal(row.plan, 'lite');
  const ann = client(); await ann.post('/api/auth/login', { email: 'ann@shop.test', password: 'correct horse battery' });
  assert.equal((await ann.get('/api/me')).body.workspace.plan, 'lite');
  assert.deepEqual((await ann.get('/api/sites')).body.sites, []);

  assert.equal((await hook('shop/redact', { shop_domain: SHOP })).status, 200);
  assert.equal(db.shop(SHOP), undefined);
});

test('disconnecting the store from Terrafold unlinks it in Shopify too', async () => {
  activeSub = null;
  await shop('/shopify/api/session'); // reinstall
  const { body: { url } } = await shop('/shopify/api/link');
  const ann = client(); await ann.post('/api/auth/login', { email: 'ann@shop.test', password: 'correct horse battery' });
  const ws = (await ann.get('/api/me')).body.workspace.id;
  await ann.post('/api/connect/approve', { shopify: new URL(url).searchParams.get('shopify'), workspace: ws });
  const site = (await ann.get('/api/sites')).body.sites[0];
  assert.equal(site.host, SHOP);
  assert.equal((await ann.del(`/api/sites/${site.id}`)).status, 200);
  assert.equal((await shop('/shopify/api/session')).body.workspace, null);
});

test('expired access token is refreshed with the refresh token', async () => {
  db.setShopTokens(SHOP, { accessToken: 'shpat_old', accessExpiresAt: Date.now() - 1000, refreshToken: 'shprt_1', refreshExpiresAt: Date.now() + 864e5 });
  db.setShopInfo(SHOP, { gid: null, name: '', primaryHost: null }); // forces a store sync
  await shop('/shopify/api/session');
  assert.equal(db.shop(SHOP).access_token, 'shpat_2');
});
