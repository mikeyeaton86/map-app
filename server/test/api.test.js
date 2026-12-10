// API tests: run with `npm run test:server`. In-memory database, fake mailer, Stripe with stubbed calls.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import { openDb } from '../db.js';
import { createApp, parseDomains, hostAllowed } from '../app.js';

process.env.STRIPE_PRICE_PRO_MONTH = 'price_pro_m';
process.env.STRIPE_PRICE_PRO_YEAR = 'price_pro_y';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
const { PLANS } = await import('../plans.js');
PLANS.pro.prices = { month: 'price_pro_m', year: 'price_pro_y' }; // plans.js read env at import

const BASE = 'http://localhost:8787';
const sent = [];
const mailer = { enabled: true, async send(m) { sent.push(m); return { sent: true }; } };
const stripe = new Stripe('sk_test_dummy');
const subs = new Map(), created = [];
stripe.subscriptions.retrieve = async (id) => subs.get(id);
stripe.customers.create = async (p) => { created.push(['customer', p]); return { id: 'cus_1' }; };
stripe.checkout.sessions.create = async (p) => { created.push(['checkout', p]); return { url: 'https://checkout.stripe.test/s' }; };
stripe.billingPortal.sessions.create = async () => ({ url: 'https://billing.stripe.test/p' });
stripe.prices.retrieve = async (id) => ({ id, unit_amount: id.endsWith('y') ? 29000 : 2900, currency: 'usd' });

let db, app;
const html = '<!doctype html><html><head><title>Terrafold</title><script type="module" src="./assets/index.js"></script></head><body></body></html>';
before(() => { db = openDb(':memory:'); app = createApp({ db, stripe, mailer, appUrl: BASE, playerHtml: () => html, log: { info() {}, warn() {}, error: console.error } }); });

/** A browser: keeps its cookie, sends JSON from our own origin. */
function client() {
  let cookie = '';
  const call = async (method, path, body, headers = {}) => {
    const r = await app.request(path, { method, headers: { origin: BASE, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const text = await r.text(); let json; try { json = JSON.parse(text); } catch { json = text; }
    return { status: r.status, body: json, headers: r.headers };
  };
  return { get: (p, h) => call('GET', p, undefined, h), post: (p, b = {}, h) => call('POST', p, b, h), put: (p, b) => call('PUT', p, b), patch: (p, b) => call('PATCH', p, b), del: (p) => call('DELETE', p) };
}
const cfg = (n = 2, extra = {}) => ({ title: 'Tour', locations: Array.from({ length: n }, (_, i) => ({ id: `l${i}`, name: `Place ${i}`, lat: i, lon: i })), ...extra });
async function signedUp(email, name = 'Ann') { const c = client(); const r = await c.post('/api/auth/signup', { email, password: 'correct horse battery', name }); assert.equal(r.status, 201, JSON.stringify(r.body)); return c; }
function goPro(wsId, sub = 'sub_' + wsId) { db.setCustomer(wsId, 'cus_' + wsId); db.setSubscription(wsId, { plan: 'pro', subscriptionId: sub, status: 'active', periodEnd: Date.now() + 30 * 864e5 }); }
async function webhook(event) {
  const payload = JSON.stringify(event);
  const sig = stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_test' });
  return app.request('/api/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': sig, 'content-type': 'application/json' }, body: payload });
}

test('domain parsing', () => {
  assert.deepEqual(parseDomains('https://YourBrand.com/shop, shop.other.co  *.x.io junk'), ['yourbrand.com', 'shop.other.co', 'x.io']);
  assert.ok(hostAllowed('www.yourbrand.com', ['yourbrand.com']));
  assert.ok(!hostAllowed('evilyourbrand.com', ['yourbrand.com']));
});

test('sign up, me, log out, log in', async () => {
  const c = await signedUp('ann@example.com');
  let me = (await c.get('/api/me')).body;
  assert.equal(me.user.email, 'ann@example.com');
  assert.equal(me.workspace.plan, 'lite');
  assert.equal(me.workspace.role, 'owner');
  assert.equal((await c.post('/api/auth/signup', { email: 'ANN@example.com', password: 'xxxxxxxxxxxx' })).status, 409);
  await c.post('/api/auth/logout');
  assert.equal((await c.get('/api/me')).body.user, undefined);
  assert.equal((await c.post('/api/auth/login', { email: 'ann@example.com', password: 'wrong password!' })).status, 401);
  assert.equal((await c.post('/api/auth/login', { email: 'Ann@Example.com', password: 'correct horse battery' })).status, 200);
  assert.equal((await c.get('/api/me')).body.user.email, 'ann@example.com');
});

test('cross-site and non-JSON writes are refused', async () => {
  const c = await signedUp('csrf@example.com');
  assert.equal((await c.post('/api/maps', { config: cfg() }, { origin: 'https://evil.example' })).status, 403);
  const r = await app.request('/api/auth/login', { method: 'POST', headers: { origin: BASE, 'content-type': 'application/x-www-form-urlencoded' }, body: 'email=a' });
  assert.equal(r.status, 415);
});

test('maps: Lite limits, save, conflict, delete', async () => {
  const c = await signedUp('maps@example.com');
  assert.equal((await c.post('/api/maps', { config: cfg(11) })).status, 402, 'Lite caps locations');
  const m = await c.post('/api/maps', { config: cfg(3, { plan: 'pro' }) });
  assert.equal(m.status, 201);
  assert.equal(m.body.map.config.plan, undefined, 'plan is never stored from the browser');
  assert.equal((await c.post('/api/maps', { config: cfg() })).status, 402, 'Lite holds one map');
  const id = m.body.id, base = m.body.map.updated_at;
  await new Promise((r) => setTimeout(r, 5));
  const u = await c.put(`/api/maps/${id}`, { config: cfg(4, { title: 'Renamed' }), base });
  assert.equal(u.status, 200);
  assert.equal((await c.put(`/api/maps/${id}`, { config: cfg(5), base })).status, 409, 'stale copy is refused');
  assert.equal((await c.put(`/api/maps/${id}`, { config: cfg(5), base, force: true })).status, 200);
  assert.equal((await c.get('/api/maps')).body.maps[0].title, 'Tour');
  const other = await signedUp('nosy@example.com');
  assert.equal((await other.get(`/api/maps/${id}`)).status, 404, 'other workspaces cannot read it');
  assert.equal((await other.put(`/api/maps/${id}`, { config: cfg() })).status, 404);
  assert.equal((await c.del(`/api/maps/${id}`)).status, 200);
  assert.equal((await c.get('/api/maps')).body.maps.length, 0);
});

test('embed: plan comes from the server, allowed sites get Pro, others get Lite and the badge', async () => {
  const c = await signedUp('embed@example.com');
  const ws = (await c.get('/api/me')).body.workspace.id;
  goPro(ws);
  const id = (await c.post('/api/maps', { config: cfg(12, { domains: 'yourbrand.com', sheet: { url: 'secret' } }) })).body.id;
  const get = (referer) => app.request(`/embed/${id}`, { headers: referer ? { referer } : {} });
  const boot = async (r) => JSON.parse((await r.text()).match(/__TERRAFOLD__=(.*?)<\/script>/)[1]);

  let r = await get('https://shop.yourbrand.com/stores');
  let b = await boot(r);
  assert.equal(b.config.plan, 'pro');
  assert.equal(b.config.locations.length, 12);
  assert.equal(b.config.sheet, undefined, 'private settings stay on the server');
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'self' https:\/\/yourbrand\.com https:\/\/\*\.yourbrand\.com/);

  r = await get('https://copycat.example/');
  b = await boot(r);
  assert.equal(b.config.plan, 'lite');
  assert.equal(b.notice, 'unlicensed');
  assert.equal(b.config.locations.length, 10);
  assert.equal(r.headers.get('content-security-policy'), 'frame-ancestors *');

  assert.equal((await boot(await get(null))).config.plan, 'lite', 'no referer, no Pro');

  // Subscription lapses: the embed drops to Lite everywhere.
  db.setSubscription(ws, { plan: 'pro', subscriptionId: 'sub_' + ws, status: 'canceled', periodEnd: Date.now() });
  assert.equal((await boot(await get('https://yourbrand.com/'))).config.plan, 'lite');
  assert.equal((await app.request('/embed/nope123456')).status, 404);
});

test('analytics: beacon counts, Pro sees shared stats', async () => {
  const c = await signedUp('stats@example.com');
  const ws = (await c.get('/api/me')).body.workspace.id;
  const id = (await c.post('/api/maps', { config: cfg() })).body.id;
  const beacon = (b) => app.request('/api/e', { method: 'POST', headers: { 'content-type': 'text/plain', origin: 'https://anysite.example' }, body: JSON.stringify(b) });
  for (let i = 0; i < 3; i++) assert.equal((await beacon({ m: id, t: 'view' })).status, 204);
  await beacon({ m: id, t: 's', l: 'l1' }); await beacon({ m: id, t: 's', l: 'l1' }); await beacon({ m: id, t: 'cta', l: 'l1' });
  await beacon({ m: id, t: 'drop table', l: 'x' }); await beacon({ m: 'nope', t: 'view' });
  assert.equal((await c.get(`/api/maps/${id}/stats`)).status, 402, 'Lite has no analytics');
  goPro(ws);
  const s = (await c.get(`/api/maps/${id}/stats?days=7`)).body.days;
  const d = Object.values(s)[0];
  assert.deepEqual(d, { v: 3, s: { l1: 2 }, cta: { l1: 1 } });
});

test('team: invite by email, accept, roles, seats, removal', async () => {
  const owner = await signedUp('owner@example.com', 'Olive');
  const ws = (await owner.get('/api/me')).body.workspace.id;
  assert.equal((await owner.post('/api/team/invites', { email: 'ed@example.com' })).status, 402, 'Lite has no team');
  goPro(ws);
  const inv = await owner.post('/api/team/invites', { email: 'Ed@Example.com', role: 'viewer' });
  assert.equal(inv.status, 201);
  assert.equal(inv.body.emailed, true);
  assert.equal(sent.at(-1).to, 'ed@example.com');
  const tok = new URL(inv.body.link).searchParams.get('invite');
  assert.equal((await client().get(`/api/invites/${tok}`)).body.workspace, "Olive's maps");

  // Wrong person can't take it.
  const eve = await signedUp('eve@example.com');
  assert.equal((await eve.post(`/api/invites/${tok}/accept`)).status, 400);

  // New user signs up through the link and lands in the team workspace as a viewer.
  const ed = client();
  assert.equal((await ed.post('/api/auth/signup', { email: 'ed@example.com', password: 'correct horse battery', invite: tok })).status, 201);
  const me = (await ed.get('/api/me')).body;
  assert.equal(me.workspace.id, ws);
  assert.equal(me.workspace.role, 'viewer');
  assert.equal(me.workspace.plan, 'pro', 'team members share the Pro plan');
  assert.equal(me.workspaces.length, 2);
  assert.equal((await ed.post('/api/maps', { config: cfg() })).status, 403, 'viewers cannot edit');
  assert.equal((await client().get(`/api/invites/${tok}`)).status, 404, 'invite is single-use');

  // Seats: Pro has 3 (owner + ed + one more).
  assert.equal((await owner.post('/api/team/invites', { email: 'third@example.com' })).status, 201);
  assert.equal((await owner.post('/api/team/invites', { email: 'fourth@example.com' })).status, 402);
  const t = (await owner.get('/api/team')).body;
  assert.equal(t.members.length, 2); assert.equal(t.invites.length, 1); assert.deepEqual(t.seats, { used: 3, max: 3 });
  await owner.del(`/api/team/invites/${t.invites[0].id}`);
  assert.equal((await owner.post('/api/team/invites', { email: 'fourth@example.com' })).status, 201);

  // Promote, then remove; removed member falls back to their own workspace.
  const edId = t.members.find((m) => m.email === 'ed@example.com').id;
  assert.equal((await owner.patch(`/api/team/members/${edId}`, { role: 'editor' })).status, 200);
  assert.equal((await ed.post('/api/maps', { config: cfg() })).status, 201);
  assert.equal((await ed.del(`/api/team/members/${(await owner.get('/api/me')).body.user.id}`)).status, 403);
  assert.equal((await owner.del(`/api/team/members/${edId}`)).status, 200);
  assert.notEqual((await ed.get('/api/me')).body.workspace.id, ws);
});

test('billing: checkout, signed webhooks switch the plan, bad signatures rejected', async () => {
  const c = await signedUp('pay@example.com');
  const ws = (await c.get('/api/me')).body.workspace.id;
  const co = await c.post('/api/billing/checkout', { plan: 'pro', interval: 'year' });
  assert.equal(co.body.url, 'https://checkout.stripe.test/s');
  const session = created.findLast(([k]) => k === 'checkout')[1];
  assert.equal(session.line_items[0].price, 'price_pro_y');
  assert.equal(session.client_reference_id, ws);

  subs.set('sub_9', { id: 'sub_9', customer: 'cus_1', status: 'active', metadata: { workspace_id: ws }, items: { data: [{ price: { id: 'price_pro_y' }, current_period_end: 1900000000 }] } });
  assert.equal((await webhook({ id: 'evt_1', type: 'checkout.session.completed', data: { object: { mode: 'subscription', subscription: 'sub_9', customer: 'cus_1', client_reference_id: ws } } })).status, 200);
  let me = (await c.get('/api/me')).body.workspace;
  assert.equal(me.plan, 'pro');
  assert.equal(me.billing.periodEnd, 1900000000 * 1000);
  assert.equal((await webhook({ id: 'evt_1', type: 'checkout.session.completed', data: { object: {} } })).status, 200, 'replays are ignored');
  assert.equal((await c.post('/api/billing/checkout', {})).status, 409, 'no double subscriptions');
  assert.equal((await c.post('/api/billing/portal', {})).body.url, 'https://billing.stripe.test/p');

  subs.get('sub_9').status = 'canceled';
  await webhook({ id: 'evt_2', type: 'customer.subscription.deleted', data: { object: { id: 'sub_9' } } });
  assert.equal((await c.get('/api/me')).body.workspace.plan, 'lite');

  const forged = await app.request('/api/stripe/webhook', { method: 'POST', headers: { 'stripe-signature': 't=1,v1=abc' }, body: JSON.stringify({ id: 'evt_x', type: 'customer.subscription.updated', data: { object: { id: 'sub_9' } } }) });
  assert.equal(forged.status, 400);

  const plans = (await client().get('/api/plans')).body;
  assert.deepEqual(plans.plans.pro.prices.month, { amount: 2900, currency: 'usd' });
});

test('editors cannot buy or invite; only owners', async () => {
  const c = await signedUp('solo@example.com');
  const ws = (await c.get('/api/me')).body.workspace.id; goPro(ws);
  const tok = new URL((await c.post('/api/team/invites', { email: 'helper@example.com', role: 'editor' })).body.link).searchParams.get('invite');
  const h = client(); await h.post('/api/auth/signup', { email: 'helper@example.com', password: 'correct horse battery', invite: tok });
  assert.equal((await h.post('/api/billing/checkout', {})).status, 403);
  assert.equal((await h.post('/api/team/invites', { email: 'x@example.com' })).status, 403);
});

test('connect a website: consent page, one-time code, token, map list, disconnect', async () => {
  const c = await signedUp('wp@example.com', 'Wren');
  const me = (await c.get('/api/me')).body;
  const a = (await c.post('/api/maps', { config: cfg(2, { title: 'Stores' }) })).body.id;
  const site = 'https://shop.example.com/blog/', ret = 'https://shop.example.com/blog/wp-admin/admin-post.php?action=terrafold_connect';

  // The page refuses odd addresses, a return address on another site, and plain http on a public host.
  const page = (q) => app.request('/connect?' + new URLSearchParams(q));
  assert.equal((await page({ site, return: 'https://evil.example/x', state: 's' })).status, 400);
  assert.equal((await page({ site: 'http://shop.example.com', return: 'http://shop.example.com/x', state: 's' })).status, 400);
  const anon = await page({ site, return: ret, state: 'abc' });
  assert.equal(anon.status, 200);
  assert.match(anon.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.match(await anon.text(), /Sign in to connect/);
  const signedIn = await c.get('/connect?' + new URLSearchParams({ site, return: ret, state: 'abc' }));
  assert.match(signedIn.body, /Connect <b>shop\.example\.com<\/b>/);

  // Approving needs the signed-in browser on our own origin; it gives a code for that site only.
  assert.equal((await client().post('/api/connect/approve', { site, workspace: me.workspace.id })).status, 401);
  assert.equal((await c.post('/api/connect/approve', { site, workspace: me.workspace.id }, { origin: 'https://shop.example.com' })).status, 403);
  const { code } = (await c.post('/api/connect/approve', { site, workspace: me.workspace.id })).body;
  assert.ok(code);

  // The site's server (no cookie, no Origin) swaps the code once, and only for the same site.
  const server = (method, path, body, tok) => app.request(path, { method, headers: { 'content-type': 'application/json', ...(tok ? { authorization: `Bearer ${tok}` } : {}) }, body: body && JSON.stringify(body) });
  assert.equal((await server('POST', '/api/connect/token', { code, site: 'https://other.example.com' })).status, 400, 'code is spent on a mismatch too');
  const { code: code2 } = (await c.post('/api/connect/approve', { site, workspace: me.workspace.id })).body;
  const t = await server('POST', '/api/connect/token', { code: code2, site: 'https://shop.example.com/blog' });
  assert.equal(t.status, 201);
  const { token: tok, workspace } = await t.json();
  assert.equal(workspace.name, "Wren's maps");
  assert.equal((await server('POST', '/api/connect/token', { code: code2, site })).status, 400, 'codes are one-time');

  let list = await (await server('GET', '/api/site/maps', null, tok)).json();
  assert.deepEqual(list.maps.map((m) => [m.id, m.title, m.siteAllowed]), [[a, 'Stores', null]]);
  assert.equal(list.maps[0].embed, `${BASE}/embed/${a}`);
  assert.equal(list.maps[0].config, undefined, 'never sends the map itself');
  assert.equal((await server('GET', '/api/site/maps', null, 'nope')).status, 401);

  // Pro with an allowed-sites list: the plugin learns whether this site is on it.
  goPro(me.workspace.id);
  await c.put(`/api/maps/${a}`, { config: cfg(2, { title: 'Stores', domains: 'example.com' }) });
  const b = (await c.post('/api/maps', { config: cfg(1, { title: 'Tour', domains: 'other.co' }) })).body.id;
  list = await (await server('GET', '/api/site/maps', null, tok)).json();
  assert.deepEqual(Object.fromEntries(list.maps.map((m) => [m.id, m.siteAllowed])), { [a]: true, [b]: false });

  // The owner sees the connected site and can remove it; the site can also disconnect itself.
  const sites = (await c.get('/api/sites')).body.sites;
  assert.deepEqual(sites.map((s) => s.host), ['shop.example.com']);
  assert.equal((await server('DELETE', '/api/site', null, tok)).status, 200);
  assert.equal((await server('GET', '/api/site/maps', null, tok)).status, 401);
  assert.equal((await c.get('/api/sites')).body.sites.length, 0);
});
