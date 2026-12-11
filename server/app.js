// The Terrafold API and embed server. createApp() takes its dependencies (database, Stripe, mailer,
// the built player page) so tests can run it in memory.
import { Hono } from 'hono';
import { getConnInfo } from '@hono/node-server/conninfo';
import { PLANS, effectivePlan, stripePlan, clientPlan, limitOf, can, planForPrice } from './plans.js';
import { hashPassword, checkPassword, startSession, endSession, loadSession, requireUser, requireWorkspace, requireRole, sameOrigin, validEmail, normEmail, token, sha } from './auth.js';
import { inviteEmail } from './mail.js';
import { cleanSiteUrl, cleanReturnUrl, connectPage } from './connect.js';
import { mountShopify, shopifyConfig } from './shopify.js';

const MAX_CONFIG_BYTES = 1_500_000;
const EVENT_TYPES = new Set(['view', 's', 'cta', 'call', 'book', 'dir', 'lead']);
const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const bad = (c, error, status = 400) => c.json({ error }, status);

/** Small fixed-window limiter, per key. Good enough for one server; swap for Redis when scaling out. */
function limiter(max, windowMs) {
  const hits = new Map();
  setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.reset < t) hits.delete(k); }, windowMs).unref?.();
  return (key) => {
    const t = Date.now(), h = hits.get(key);
    if (!h || h.reset < t) { hits.set(key, { n: 1, reset: t + windowMs }); return true; }
    return ++h.n <= max;
  };
}

/** "yourbrand.com, shop.yourbrand.com" → ['yourbrand.com', 'shop.yourbrand.com'] */
export function parseDomains(s) {
  return String(s || '').split(/[\s,]+/).map((d) => d.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/:].*$/, '').replace(/^\*\./, ''))
    .filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$|^localhost$/.test(d));
}
export const hostAllowed = (host, list) => !!host && list.some((d) => host === d || host.endsWith('.' + d));

/** The map as the public embed may see it. Only what the player needs; plan decided here, not by the browser. */
function publicConfig(map, plan) {
  const { cloudId, sheet, analytics, lead, domains, ...cfg } = map.config;
  const out = { ...cfg, plan: clientPlan(plan), mapId: map.id, cloudId: map.id, hosted: true };
  // The enquiry form posts from the visitor's browser, so its destination has to travel with the map.
  if (lead && plan !== 'lite') out.lead = lead;
  // A lapsed Pro map keeps working on Lite terms: the first Lite-sized batch of places.
  out.locations = plan === 'lite' ? (cfg.locations || []).slice(0, limitOf('lite', 'locations') ?? Infinity) : cfg.locations || [];
  return out;
}

export function createApp({ db, stripe = null, mailer, appUrl = 'http://localhost:8787', playerHtml = () => null, trustProxy = false, extraOrigins = [], log = console, shopify = shopifyConfig(), shopifyFetch = globalThis.fetch }) {
  const app = new Hono();
  const loginLimit = limiter(10, 15 * 60e3), signupLimit = limiter(20, 60 * 60e3), eventLimit = limiter(120, 60e3), connectLimit = limiter(30, 15 * 60e3);
  const ipOf = (c) => (trustProxy && c.req.header('x-forwarded-for')?.split(',')[0].trim()) || (() => { try { return getConnInfo(c).remote.address; } catch { return null; } })() || '?';

  app.use('*', async (c, next) => {
    c.set('secure', appUrl.startsWith('https://'));
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  });

  // ------------------------------------------------------------- Public: health, plans, analytics beacon, webhook
  app.get('/api/health', (c) => c.json({ ok: true }));

  let priceCache = { at: 0, data: null };
  app.get('/api/plans', async (c) => {
    if (!priceCache.data || Date.now() - priceCache.at > 10 * 60e3) {
      const out = {};
      for (const [key, p] of Object.entries(PLANS)) {
        out[key] = { name: p.name, paid: p.paid, limits: p.limits, features: p.features, prices: {} };
        if (!p.paid || !stripe) continue;
        for (const [interval, id] of Object.entries(p.prices)) {
          if (!id) continue;
          try { const pr = await stripe.prices.retrieve(id); out[key].prices[interval] = { amount: pr.unit_amount, currency: pr.currency }; }
          catch (e) { log.warn?.(`[plans] price ${id}: ${e.message}`); }
        }
      }
      priceCache = { at: Date.now(), data: out };
    }
    return c.json({ plans: priceCache.data, billing: !!stripe });
  });

  // Embeds send events with navigator.sendBeacon (text/plain, cross-site), so this route sits outside the CSRF guard.
  app.post('/api/e', async (c) => {
    let b; try { b = JSON.parse(await c.req.text()); } catch { return c.body(null, 204); }
    const id = String(b?.m || ''), type = String(b?.t || ''), loc = String(b?.l || '').slice(0, 40);
    if (!EVENT_TYPES.has(type) || !/^[A-Za-z0-9]{6,16}$/.test(id)) return c.body(null, 204);
    if (!eventLimit(`${ipOf(c)}|${id}`)) return c.body(null, 204);
    try { if (db.map(id)) db.bump(id, day(), type, type === 'view' ? '' : loc); } catch (e) { log.warn?.(`[e] ${e.message}`); }
    return c.body(null, 204);
  });

  app.post('/api/stripe/webhook', async (c) => {
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return bad(c, 'Billing is not set up.', 503);
    const raw = await c.req.text();
    let event;
    try { event = stripe.webhooks.constructEvent(raw, c.req.header('stripe-signature') || '', process.env.STRIPE_WEBHOOK_SECRET); }
    catch (e) { return bad(c, `Bad signature: ${e.message}`); }
    if (db.seenStripeEvent(event.id)) return c.json({ ok: true, duplicate: true });
    try { await handleStripeEvent(event); }
    catch (e) { db.raw.prepare('DELETE FROM stripe_events WHERE id = ?').run(event.id); log.error?.(`[stripe] ${event.type}: ${e.message}`); return bad(c, 'Webhook failed.', 500); }
    return c.json({ ok: true });
  });

  async function handleStripeEvent(event) {
    const o = event.data.object;
    let subId = null;
    if (event.type === 'checkout.session.completed' && o.mode === 'subscription') {
      subId = o.subscription;
      if (o.client_reference_id && o.customer && db.workspace(o.client_reference_id) && !db.workspace(o.client_reference_id).stripe_customer_id) db.setCustomer(o.client_reference_id, o.customer);
    } else if (event.type.startsWith('customer.subscription.')) subId = o.id;
    else return;
    // Always read the subscription fresh: webhooks can arrive out of order.
    const sub = await stripe.subscriptions.retrieve(typeof subId === 'string' ? subId : subId.id);
    const ws = (sub.metadata?.workspace_id && db.workspace(sub.metadata.workspace_id)) || db.workspaceByCustomer(typeof sub.customer === 'string' ? sub.customer : sub.customer?.id);
    if (!ws) { log.warn?.(`[stripe] no workspace for subscription ${sub.id}`); return; }
    // A workspace has one subscription; ignore stale events about an older one it replaced.
    if (ws.stripe_subscription_id && ws.stripe_subscription_id !== sub.id && sub.status === 'canceled') return;
    const item = sub.items?.data?.[0];
    const plan = planForPrice(item?.price?.id) || 'lite';
    db.setSubscription(ws.id, { plan, subscriptionId: sub.id, status: sub.status, periodEnd: (sub.current_period_end ?? item?.current_period_end ?? null) && (sub.current_period_end ?? item.current_period_end) * 1000 });
  }

  // ------------------------------------------------------------- Embed: map by ID, plan and allowed sites checked here
  app.get('/embed/:id', (c) => {
    const tpl = playerHtml();
    if (!tpl) return c.text('The player is not built yet. Run npm run build.', 503);
    const map = db.map(c.req.param('id'));
    if (!map) return c.html('<!doctype html><meta charset="utf-8"><title>Map not found</title><body style="font:15px system-ui;display:grid;place-items:center;height:100vh;margin:0;color:#666">This map no longer exists.</body>', 404);
    let plan = effectivePlan(db.workspace(map.workspace_id));
    const domains = can(plan, 'domains') ? parseDomains(map.config.domains) : [];
    let frame = '*';
    if (domains.length) {
      // The iframe request carries the host page as its Referer. If it's an allowed site, serve the paid
      // version and tell the browser to refuse framing anywhere else (so a copied page can't reuse it).
      let host = ''; try { host = new URL(c.req.header('referer') || '').hostname.toLowerCase(); } catch {}
      const self = new URL(appUrl).hostname;
      // A Shopify store connected to this workspace counts as allowed under both its addresses, so the map
      // also shows in full in Shopify's theme editor (which previews the store inside admin.shopify.com).
      const shops = db.shopsFor(map.workspace_id).flatMap((s) => [s.shop, s.primary_host].filter(Boolean));
      const all = [...domains, ...shops];
      if (hostAllowed(host, all) || host === self) {
        frame = ["'self'", ...all.flatMap((d) => [`https://${d}`, `https://*.${d}`, ...(d === 'localhost' ? ['http://localhost:*'] : [])]), ...(shops.length ? ['https://admin.shopify.com'] : [])].join(' ');
      } else plan = 'lite';
    }
    const cfg = publicConfig(map, plan);
    const boot = JSON.stringify({ embed: true, api: '', config: cfg, notice: plan === 'lite' && domains.length ? 'unlicensed' : null }).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, (ch) => '\\u' + ch.charCodeAt(0).toString(16));
    const html = tpl.replace('<head>', `<head><base href="/"><script>window.__TERRAFOLD__=${boot}</script>`).replace(/<title>[^<]*<\/title>/, `<title>${(cfg.title || 'Map').replace(/[<&]/g, '')}</title>`);
    c.header('Content-Security-Policy', `frame-ancestors ${frame}`);
    c.header('Cache-Control', 'no-store');
    return c.html(html);
  });

  // ------------------------------------------------------------- Shopify app (admin page, its API, webhooks)
  const shopifyRoutes = mountShopify(app, { db, appUrl, config: shopify, fetchFn: shopifyFetch, log, connectLimit, ipOf });

  // ------------------------------------------------------------- Connect a website (WordPress plugin, Shopify app)
  app.get('/connect', loadSession(db), (c) => {
    c.header('Content-Security-Policy', "frame-ancestors 'none'"); // consent pages must never be framed
    c.header('Cache-Control', 'no-store');
    const user = c.get('user');
    if (c.req.query('shopify')) {
      // Coming from the Shopify app: the store was proven by its admin session when this link was made.
      const link = shopifyRoutes.pendingLink(c.req.query('shopify'));
      if (!link) return c.html(connectPage({ site: { host: '', url: '' }, ret: null, state: '', kind: 'shopify', error: 'This link has expired. Go back to Terrafold in your Shopify admin and press Connect account again.' }), 400);
      const shop = db.shop(link.shop);
      return c.html(connectPage({ site: { host: shop?.name ? `${shop.name} (${link.shop})` : link.shop, url: `https://${link.shop}` }, ret: null, state: String(c.req.query('shopify')).slice(0, 128), kind: 'shopify', user, workspaces: user ? db.workspacesFor(user.id) : [], current: c.get('ws')?.id }));
    }
    const site = cleanSiteUrl(c.req.query('site'));
    const ret = site && cleanReturnUrl(c.req.query('return'), site);
    const state = String(c.req.query('state') || '').slice(0, 128);
    if (!site || !ret || !state) {
      return c.html(connectPage({ site: { host: '', url: '' }, ret: new URL(appUrl), state: '', error: 'The link from your website is incomplete or uses an address we can’t accept. Real sites need https. Go back to WordPress and press Connect again.' }), 400);
    }
    return c.html(connectPage({ site, ret, state, user, workspaces: user ? db.workspacesFor(user.id) : [], current: c.get('ws')?.id }));
  });

  /** The connected site behind an "Authorization: Bearer <token>" header. */
  const siteOf = (c) => {
    const m = /^Bearer\s+(\S+)$/i.exec(c.req.header('authorization') || '');
    return m ? db.siteByToken(sha(m[1])) : null;
  };

  // ------------------------------------------------------------- Authenticated API
  const api = new Hono();
  api.use('*', sameOrigin([new URL(appUrl).origin, ...extraOrigins]), loadSession(db));

  const me = (c) => {
    const ws = c.get('ws'), plan = effectivePlan(ws);
    return {
      user: c.get('user'),
      workspace: ws && {
        id: ws.id, name: ws.name, role: c.get('role'), plan, clientPlan: clientPlan(plan), limits: PLANS[plan].limits, features: PLANS[plan].features,
        billing: { status: ws.sub_status, periodEnd: ws.period_end, customer: !!ws.stripe_customer_id, subscribedPlan: ws.plan, viaShopify: plan !== 'lite' && stripePlan(ws) !== plan },
      },
      workspaces: c.get('user') ? db.workspacesFor(c.get('user').id).map((w) => ({ id: w.id, name: w.name, role: w.role, plan: effectivePlan(db.workspace(w.id)) })) : [],
      billing: !!stripe, mail: !!mailer?.enabled,
    };
  };

  api.get('/me', (c) => c.json(me(c)));

  api.post('/auth/signup', async (c) => {
    const b = await c.req.json().catch(() => ({}));
    const email = normEmail(b.email), pw = String(b.password || ''), name = String(b.name || '').trim().slice(0, 80);
    if (!signupLimit(ipOf(c))) return bad(c, 'Too many sign-ups from here. Try again later.', 429);
    if (!validEmail(email)) return bad(c, 'Enter a valid email address.');
    if (pw.length < 10 || pw.length > 200) return bad(c, 'Use a password of at least 10 characters.');
    if (db.userByEmail(email)) return bad(c, 'An account with that email already exists. Sign in instead.', 409);
    const userId = db.createUser({ email, name, pwHash: hashPassword(pw) });
    let wsId = db.createWorkspace(name ? `${name}'s maps` : 'My maps', userId);
    if (b.invite) { const j = joinInvite(String(b.invite), userId, email); if (j.ok) wsId = j.wsId; }
    startSession(c, db, userId, wsId);
    return c.json({ ok: true }, 201);
  });

  api.post('/auth/login', async (c) => {
    const b = await c.req.json().catch(() => ({}));
    const email = normEmail(b.email);
    if (!loginLimit(`${ipOf(c)}|${email}`)) return bad(c, 'Too many attempts. Wait 15 minutes and try again.', 429);
    const u = db.userByEmail(email);
    if (!u || !checkPassword(String(b.password || ''), u.pw_hash)) return bad(c, 'That email and password don’t match.', 401);
    let wsId = db.workspacesFor(u.id)[0]?.id;
    if (b.invite) { const j = joinInvite(String(b.invite), u.id, email); if (j.ok) wsId = j.wsId; }
    startSession(c, db, u.id, wsId);
    return c.json({ ok: true });
  });

  api.post('/auth/logout', (c) => { endSession(c, db); return c.json({ ok: true }); });

  api.post('/workspaces/switch', requireUser, async (c) => {
    const { id } = await c.req.json().catch(() => ({}));
    if (!db.membership(String(id), c.get('user').id)) return bad(c, 'Not a member of that workspace.', 404);
    db.setSessionWorkspace(c.get('tokenHash'), id);
    return c.json({ ok: true });
  });

  // ---- Maps
  const planOf = (c) => effectivePlan(c.get('ws'));
  const ownMap = (c) => { const m = db.map(c.req.param('id')); return m && m.workspace_id === c.get('ws').id ? m : null; };
  function cleanConfig(cfg) {
    if (!cfg || typeof cfg !== 'object' || !Array.isArray(cfg.locations)) throw new Error('A map needs a locations list.');
    const { plan, cloudId, cloudAt, hosted, mapId, ...rest } = cfg;
    if (JSON.stringify(rest).length > MAX_CONFIG_BYTES) throw new Error('This map is too large to save. Use links for logos and photos instead of uploads.');
    return rest;
  }
  function checkLimits(c, cfg) {
    const max = limitOf(planOf(c), 'locations');
    if (max != null && cfg.locations.length > max) return `Lite maps hold up to ${max} locations. Upgrade to Pro for unlimited.`;
    return null;
  }

  api.get('/maps', requireWorkspace, (c) => c.json({ maps: db.maps(c.get('ws').id) }));
  api.post('/maps', requireRole('editor'), async (c) => {
    const b = await c.req.json().catch(() => ({}));
    let cfg; try { cfg = cleanConfig(b.config); } catch (e) { return bad(c, e.message); }
    const max = limitOf(planOf(c), 'maps');
    if (max != null && db.mapCount(c.get('ws').id) >= max) return bad(c, `Your plan holds ${max} map${max === 1 ? '' : 's'}. Upgrade for more.`, 402);
    const lim = checkLimits(c, cfg); if (lim) return bad(c, lim, 402);
    const id = db.createMap(c.get('ws').id, c.get('user').id, cfg);
    return c.json({ id, map: db.map(id) }, 201);
  });
  api.get('/maps/:id', requireWorkspace, (c) => { const m = ownMap(c); return m ? c.json({ map: m }) : bad(c, 'Map not found.', 404); });
  api.put('/maps/:id', requireRole('editor'), async (c) => {
    const m = ownMap(c); if (!m) return bad(c, 'Map not found.', 404);
    const b = await c.req.json().catch(() => ({}));
    let cfg; try { cfg = cleanConfig(b.config); } catch (e) { return bad(c, e.message); }
    const lim = checkLimits(c, cfg); if (lim) return bad(c, lim, 402);
    // Optimistic concurrency: if a teammate saved since this copy was loaded, don't silently overwrite.
    if (b.base && m.updated_at > b.base && !b.force) return c.json({ error: 'A teammate changed this map since you opened it.', conflict: true, map: m }, 409);
    db.updateMap(m.id, cfg);
    return c.json({ ok: true, updated_at: db.map(m.id).updated_at });
  });
  api.delete('/maps/:id', requireRole('editor'), (c) => { const m = ownMap(c); if (!m) return bad(c, 'Map not found.', 404); db.deleteMap(m.id); return c.json({ ok: true }); });

  // ---- Shared analytics
  api.get('/maps/:id/stats', requireWorkspace, (c) => {
    const m = ownMap(c); if (!m) return bad(c, 'Map not found.', 404);
    if (!can(planOf(c), 'analytics')) return bad(c, 'Analytics are part of Pro.', 402);
    const days = Math.min(365, Math.max(1, +c.req.query('days') || 30));
    const out = {};
    for (const r of db.events(m.id, day(Date.now() - (days - 1) * 864e5))) {
      const d = (out[r.day] ||= { v: 0 });
      if (r.type === 'view') d.v += r.n; else ((d[r.type] ||= {})[r.loc] = r.n);
    }
    return c.json({ days: out });
  });
  api.delete('/maps/:id/stats', requireRole('editor'), (c) => { const m = ownMap(c); if (!m) return bad(c, 'Map not found.', 404); db.clearEvents(m.id); return c.json({ ok: true }); });

  // ---- Team
  function joinInvite(raw, userId, email) {
    const inv = db.inviteByToken(sha(raw));
    if (!inv) return { ok: false, error: 'This invite has expired or was already used.' };
    if (normEmail(inv.email) !== normEmail(email)) return { ok: false, error: `This invite is for ${inv.email}. Sign in with that email to accept it.` };
    db.tx(() => { db.addMember(inv.workspace_id, userId, inv.role); db.acceptInvite(inv.id); });
    return { ok: true, wsId: inv.workspace_id };
  }
  api.get('/team', requireWorkspace, (c) => {
    const ws = c.get('ws');
    return c.json({ members: db.members(ws.id), invites: ['owner', 'editor'].includes(c.get('role')) ? db.invites(ws.id) : [], seats: { used: db.seatCount(ws.id), max: limitOf(planOf(c), 'seats') } });
  });
  api.post('/team/invites', requireRole('owner'), async (c) => {
    const ws = c.get('ws'), b = await c.req.json().catch(() => ({}));
    if (!can(planOf(c), 'team')) return bad(c, 'Team members are part of Pro.', 402);
    const email = normEmail(b.email), role = b.role === 'viewer' ? 'viewer' : 'editor';
    if (!validEmail(email)) return bad(c, 'Enter a valid email address.');
    if (db.members(ws.id).some((m) => m.email === email)) return bad(c, 'They’re already on the team.', 409);
    const max = limitOf(planOf(c), 'seats');
    const pending = db.invites(ws.id).some((i) => i.email === email);
    if (max != null && db.seatCount(ws.id) - (pending ? 1 : 0) >= max) return bad(c, `Your plan has ${max} seats, and they’re all taken.`, 402);
    const raw = token();
    db.createInvite({ wsId: ws.id, email, role, tokenHash: sha(raw), invitedBy: c.get('user').id, ttlMs: 7 * 864e5 });
    const link = `${appUrl}/?invite=${raw}`;
    const msg = inviteEmail({ inviter: c.get('user').name || c.get('user').email, workspace: ws.name, link, role });
    let emailed = false;
    try { emailed = (await mailer.send({ to: email, ...msg })).sent; } catch (e) { log.warn?.(`[invite] ${e.message}`); }
    return c.json({ ok: true, emailed, link }, 201);
  });
  api.delete('/team/invites/:id', requireRole('owner'), (c) => { db.deleteInvite(c.get('ws').id, c.req.param('id')); return c.json({ ok: true }); });
  api.patch('/team/members/:uid', requireRole('owner'), async (c) => {
    const { role } = await c.req.json().catch(() => ({}));
    if (!['editor', 'viewer'].includes(role)) return bad(c, 'Role must be editor or viewer.');
    const r = db.setRole(c.get('ws').id, c.req.param('uid'), role);
    return r.changes ? c.json({ ok: true }) : bad(c, 'Member not found.', 404);
  });
  api.delete('/team/members/:uid', requireWorkspace, (c) => {
    const uid = c.req.param('uid'), self = uid === c.get('user').id;
    if (!self && c.get('role') !== 'owner') return bad(c, 'Only the workspace owner can remove people.', 403);
    const r = db.removeMember(c.get('ws').id, uid);
    return r.changes ? c.json({ ok: true }) : bad(c, self ? 'The owner can’t leave their own workspace.' : 'Member not found.', 404);
  });
  api.get('/invites/:token', (c) => {
    const inv = db.inviteByToken(sha(c.req.param('token')));
    return inv ? c.json({ email: inv.email, workspace: inv.workspace_name, role: inv.role }) : bad(c, 'This invite has expired or was already used.', 404);
  });
  api.post('/invites/:token/accept', requireUser, (c) => {
    const j = joinInvite(c.req.param('token'), c.get('user').id, c.get('user').email);
    if (!j.ok) return bad(c, j.error, 400);
    db.setSessionWorkspace(c.get('tokenHash'), j.wsId);
    return c.json({ ok: true });
  });

  // ---- Connected websites. The browser approves on /connect; the site's server swaps the code for a token.
  api.post('/connect/approve', requireUser, async (c) => {
    const b = await c.req.json().catch(() => ({}));
    if (b.shopify) {
      const wsId = String(b.workspace || '');
      if (!db.membership(wsId, c.get('user').id)) return bad(c, 'Not a member of that workspace.', 404);
      const shop = shopifyRoutes.approveLink(b.shopify, wsId, c.get('user').id);
      return shop ? c.json({ ok: true, shop }) : bad(c, 'This link has expired. Go back to Shopify and press Connect account again.', 400);
    }
    const site = cleanSiteUrl(b.site);
    if (!site) return bad(c, 'That website address can’t be connected.');
    const wsId = String(b.workspace || '');
    if (!db.membership(wsId, c.get('user').id)) return bad(c, 'Not a member of that workspace.', 404);
    const code = token();
    db.createConnectCode({ codeHash: sha(code), wsId, userId: c.get('user').id, url: site.url, ttlMs: 10 * 60e3 });
    return c.json({ code });
  });
  api.post('/connect/token', async (c) => {
    if (!connectLimit(ipOf(c))) return bad(c, 'Too many attempts. Try again later.', 429);
    const b = await c.req.json().catch(() => ({}));
    const site = cleanSiteUrl(b.site);
    const row = site && b.code && db.takeConnectCode(sha(String(b.code)));
    if (!row || row.url !== site.url) return bad(c, 'This connection code has expired or doesn’t match this site. Press Connect again.', 400);
    const raw = token();
    db.createSite({ wsId: row.workspace_id, userId: row.user_id, url: site.url, host: site.host, tokenHash: sha(raw) });
    const ws = db.workspace(row.workspace_id);
    return c.json({ token: raw, workspace: { name: ws.name, plan: effectivePlan(ws) } }, 201);
  });
  // What a connected site may see: its workspace's map names, and whether each map will show in full on this site.
  api.get('/site/maps', (c) => {
    const s = siteOf(c); if (!s) return bad(c, 'This site is not connected, or was disconnected.', 401);
    const ws = db.workspace(s.workspace_id), plan = effectivePlan(ws);
    const maps = db.maps(ws.id).map((m) => {
      const domains = can(plan, 'domains') ? parseDomains(db.map(m.id).config.domains) : [];
      return { id: m.id, title: m.title || 'Untitled map', places: m.n_locations, updated_at: m.updated_at, embed: `${appUrl}/embed/${m.id}`, siteAllowed: domains.length ? hostAllowed(s.host, domains) : null };
    });
    return c.json({ workspace: { name: ws.name, plan }, site: { host: s.host }, maps });
  });
  api.delete('/site', (c) => { const s = siteOf(c); if (s) db.deleteSite(s.workspace_id, s.id); return c.json({ ok: true }); });
  api.get('/sites', requireWorkspace, (c) => c.json({ sites: db.sites(c.get('ws').id) }));
  api.delete('/sites/:id', requireRole('editor'), (c) => { db.deleteSite(c.get('ws').id, c.req.param('id')); return c.json({ ok: true }); });

  // ---- Billing (Stripe Checkout and Customer Portal)
  api.post('/billing/checkout', requireRole('owner'), async (c) => {
    if (!stripe) return bad(c, 'Billing is not set up yet.', 503);
    const ws = c.get('ws'), b = await c.req.json().catch(() => ({}));
    const planKey = PLANS[b.plan]?.paid ? b.plan : 'pro', interval = b.interval === 'year' ? 'year' : 'month';
    const price = PLANS[planKey].prices[interval];
    if (!price) return bad(c, `No ${interval}ly price is set for ${PLANS[planKey].name}.`, 503);
    if (effectivePlan(ws) !== 'lite' && ws.stripe_subscription_id) return bad(c, 'You already have a subscription. Use Manage billing to change it.', 409);
    if (ws.shop_plan) return bad(c, 'This workspace is on a plan billed through Shopify. Change it from Apps → Terrafold in your Shopify admin.', 409);
    let customer = ws.stripe_customer_id;
    if (!customer) {
      customer = (await stripe.customers.create({ email: c.get('user').email, name: ws.name, metadata: { workspace_id: ws.id } })).id;
      db.setCustomer(ws.id, customer);
    }
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription', customer, client_reference_id: ws.id,
      line_items: [{ price, quantity: 1 }],
      subscription_data: { metadata: { workspace_id: ws.id } },
      allow_promotion_codes: true,
      success_url: `${appUrl}/?billing=success`, cancel_url: `${appUrl}/?billing=cancel`,
    });
    return c.json({ url: session.url });
  });
  api.post('/billing/portal', requireRole('owner'), async (c) => {
    if (!stripe) return bad(c, 'Billing is not set up yet.', 503);
    const ws = c.get('ws');
    if (!ws.stripe_customer_id) return bad(c, 'No billing account yet. Upgrade first.', 404);
    const s = await stripe.billingPortal.sessions.create({ customer: ws.stripe_customer_id, return_url: `${appUrl}/` });
    return c.json({ url: s.url });
  });

  app.route('/api', api);
  app.onError((e, c) => { log.error?.(e); return bad(c, 'Something went wrong on our side.', 500); });
  return app;
}
