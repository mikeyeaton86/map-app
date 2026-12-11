// Terrafold accounts: talks to the hosted backend (server/) when the editor is served by it.
// On a plain static host (like the preview artifact) /api isn't there, so everything here stays off
// and the editor keeps working on this browser's storage alone.
const $ = (s, r = document) => r.querySelector(s);

export const cloud = { on: false, me: null };
export const signedIn = () => !!cloud.me?.user;
export const ws = () => cloud.me?.workspace || null;
export const canEdit = () => ['owner', 'editor'].includes(ws()?.role);
export const isOwner = () => ws()?.role === 'owner';
export const boot = typeof window !== 'undefined' ? window.__TERRAFOLD__ || null : null;

export async function api(method, path, body) {
  const r = await fetch(`/api${path}`, {
    method, credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null; try { data = await r.json(); } catch {}
  if (!r.ok) { const e = new Error(data?.error || `HTTP ${r.status}`); e.status = r.status; e.data = data; throw e; }
  return data;
}

/** Is there a backend, and who is signed in? */
export async function refresh() {
  try {
    const r = await fetch('/api/me', { credentials: 'same-origin' });
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) { cloud.on = false; cloud.me = null; return cloud; }
    cloud.me = await r.json(); cloud.on = true;
  } catch { cloud.on = false; cloud.me = null; }
  return cloud;
}

// ---------------------------------------------------------------- Maps
let saveT = null, saving = null, warned = '';
const pending = new Map(); // map state object -> callbacks (one entry per open/just-closed map)
/**
 * Save the open map to the account (debounced). Creates it on first save. Returns quietly when signed
 * out or view-only. onConflict gets the teammate's newer copy.
 */
export function queueSave(S, cbs = {}) {
  if (!signedIn() || !canEdit()) return;
  pending.set(S, cbs);
  clearTimeout(saveT); saveT = setTimeout(flush, 1200);
}
/** Send every queued save now. */
export async function flush() {
  clearTimeout(saveT);
  if (saving) await saving;
  if (!pending.size) return;
  const batch = [...pending]; pending.clear();
  saving = (async () => { for (const [S, cbs] of batch) await saveOne(S, cbs); })().finally(() => { saving = null; });
  return saving;
}
async function saveOne(S, { onSaved, onConflict, onError } = {}) {
  const { plan, cloudId, cloudAt, hosted, mapId, ...config } = S;
  try {
    if (cloudId) {
      const r = await api('PUT', `/maps/${cloudId}`, { config, base: cloudAt });
      S.cloudAt = r.updated_at;
    } else {
      const r = await api('POST', '/maps', { config });
      S.cloudId = S.mapId = r.id; S.cloudAt = r.map.updated_at;
    }
    warned = ''; onSaved?.(S);
  } catch (e) {
    if (e.status === 409 && e.data?.map) onConflict?.(e.data.map);
    else if (e.status === 404 && cloudId) { delete S.cloudId; delete S.cloudAt; return saveOne(S, { onSaved, onConflict, onError }); }
    else if (warned !== e.message) { warned = e.message; onError?.(e); }
  }
}
export const listMaps = async () => (await api('GET', '/maps')).maps;
export async function loadMap(id) {
  const { map } = await api('GET', `/maps/${id}`);
  return { ...map.config, cloudId: map.id, mapId: map.id, cloudAt: map.updated_at };
}
export const deleteMap = (id) => api('DELETE', `/maps/${id}`);
export async function copyMap(id) {
  const st = await loadMap(id); const { cloudId, cloudAt, mapId, ...config } = st;
  return (await api('POST', '/maps', { config: { ...config, title: `${config.title || 'Untitled map'} (copy)` } })).id;
}

// ---------------------------------------------------------------- Analytics
/** Count an embed event on the server (views, opens, clicks). Fire-and-forget. */
export function beacon(mapId, type, loc) {
  const body = JSON.stringify({ m: mapId, t: type, l: loc || '' });
  try { if (!navigator.sendBeacon?.('/api/e', new Blob([body], { type: 'text/plain' }))) fetch('/api/e', { method: 'POST', body, keepalive: true }); } catch {}
}
export const stats = async (id, days) => (await api('GET', `/maps/${id}/stats?days=${days}`)).days;
export const resetStats = (id) => api('DELETE', `/maps/${id}/stats`);

// ---------------------------------------------------------------- Team
export const team = () => api('GET', '/team');
export const invite = (email, role) => api('POST', '/team/invites', { email, role });
export const cancelInvite = (id) => api('DELETE', `/team/invites/${id}`);
export const removeMember = (id) => api('DELETE', `/team/members/${id}`);
export const setRole = (id, role) => api('PATCH', `/team/members/${id}`, { role });
export const sites = () => api('GET', '/sites');
export const removeSite = (id) => api('DELETE', `/sites/${id}`);

// ---------------------------------------------------------------- Account panel
const inviteTok = new URLSearchParams(location.search).get('invite');
let mode = 'in', ctxRef = null;

// ---------------------------------------------------------------- Paddle checkout
// Paddle (the merchant of record) runs the payment page in an overlay; Paddle.js loads only when needed.
let paddleJs = null;
function loadPaddle(billing) {
  if (!billing?.token) return Promise.reject(new Error('Billing is not set up yet.'));
  return (paddleJs ||= new Promise((resolve, reject) => {
    const s = Object.assign(document.createElement('script'), { src: 'https://cdn.paddle.com/paddle/v2/paddle.js', async: true });
    s.onload = () => {
      const P = window.Paddle;
      if (billing.env !== 'production') P.Environment.set('sandbox');
      P.Initialize({ token: billing.token, eventCallback: (e) => { if (e?.name === 'checkout.completed') afterPayment(); } });
      resolve(P);
    };
    s.onerror = () => { paddleJs = null; reject(new Error('Couldn’t load the payment page. Check your connection and try again.')); };
    document.head.appendChild(s);
  }));
}
/** Paddle confirms by webhook a moment after the checkout says it's done: wait for the plan to flip. */
async function afterPayment() {
  for (let i = 0; i < 10 && ws()?.plan === 'lite'; i++) { await new Promise((r) => setTimeout(r, 1500)); await refresh(); }
  draw();
  ctxRef?.toast(ws()?.plan !== 'lite' ? 'Welcome to Pro. Your embeds are upgraded.' : 'Payment received. Pro switches on in a moment; reload if it hasn’t.');
  ctxRef?.onAccount('plan');
}
/**
 * Wires the "Your account" section. ctx: { onAccount(kind) } is called after sign in/out, workspace
 * switch or plan change so the editor can reload maps and plan.
 */
export async function initAccount(ctx) {
  const box = $('#acct'); if (!box) return;
  await refresh();
  if (!cloud.on) return; // static host: no accounts
  box.hidden = false;
  const note = (m) => { $('#acNote').textContent = m || ''; };

  if (inviteTok) {
    try {
      const inv = await api('GET', `/invites/${inviteTok}`);
      const el = $('#acInvite'); el.hidden = false;
      el.textContent = `You're invited to ${inv.workspace} (${inv.role === 'viewer' ? 'can view' : 'can edit'}). ${signedIn() ? '' : `Sign in or create an account with ${inv.email} to join.`}`;
      if (signedIn()) {
        try { await api('POST', `/invites/${inviteTok}/accept`); await refresh(); el.textContent = `You joined ${inv.workspace}.`; ctx.onAccount('switch'); }
        catch (e) { el.textContent = e.message; }
      } else { $('#acEmail').value = inv.email; setMode('up'); }
    } catch (e) { const el = $('#acInvite'); el.hidden = false; el.textContent = e.message; }
    history.replaceState(null, '', location.pathname + location.hash);
    ctx.openPane?.();
  }
  ctxRef = ctx;

  function setMode(m) {
    mode = m;
    $('#acName').hidden = m !== 'up';
    $('#acGo').textContent = m === 'up' ? 'Create account' : 'Sign in';
    $('#acSwap').textContent = m === 'up' ? 'Have an account? Sign in' : 'New here? Create an account';
    $('#acPw').autocomplete = m === 'up' ? 'new-password' : 'current-password';
  }
  $('#acSwap').onclick = () => setMode(mode === 'up' ? 'in' : 'up');
  $('#acForm').addEventListener('submit', async (e) => {
    e.preventDefault(); note('');
    const body = { email: $('#acEmail').value.trim(), password: $('#acPw').value, name: $('#acName').value.trim(), invite: inviteTok || undefined };
    $('#acGo').disabled = true;
    try {
      await api('POST', mode === 'up' ? '/auth/signup' : '/auth/login', body);
      $('#acPw').value = ''; $('#acInvite').hidden = true;
      await refresh(); draw(); ctx.onAccount('in');
    } catch (err) { note(err.message); }
    finally { $('#acGo').disabled = false; }
  });
  $('#acOut').onclick = async () => { await flush(); await api('POST', '/auth/logout').catch(() => {}); await refresh(); draw(); ctx.onAccount('out'); };
  $('#acWs').onchange = async (e) => { await flush(); await api('POST', '/workspaces/switch', { id: e.target.value }); await refresh(); draw(); ctx.onAccount('switch'); };
  $('#acBuy').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-buy]'); if (!b) return;
    b.disabled = true;
    try {
      await flush();
      const [{ transactionId }, Paddle] = await Promise.all([api('POST', '/billing/checkout', { plan: b.dataset.plan || 'pro', interval: b.dataset.buy }), loadPaddle(cloud.me.billing)]);
      Paddle.Checkout.open({ transactionId, settings: { displayMode: 'overlay', theme: 'light', allowLogout: false } });
    } catch (err) { note(err.message); }
    finally { b.disabled = false; }
  });
  $('#acPortal').onclick = async () => { try { location.href = (await api('POST', '/billing/portal', {})).url; } catch (err) { note(err.message); } };
  draw();
}

export function draw() {
  if (!cloud.on) return;
  const me = cloud.me, w = me?.workspace;
  $('#acForm').hidden = !!me?.user; $('#acIn').hidden = !me?.user;
  if (!me?.user) return;
  $('#acWho').textContent = me.user.name || me.user.email;
  const until = w.billing?.periodEnd ? ` · renews ${new Date(w.billing.periodEnd).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : '';
  const role = w.role === 'owner' ? '' : w.role === 'editor' ? ' · you can edit' : ' · view only';
  $('#acPlan').textContent = `${w.name} · ${w.plan === 'lite' ? 'Lite (free)' : w.plan[0].toUpperCase() + w.plan.slice(1)}${w.billing?.status === 'past_due' ? ' · payment due' : w.plan !== 'lite' ? until : ''}${role}`;
  $('#acWsRow').hidden = me.workspaces.length < 2;
  $('#acWs').innerHTML = me.workspaces.map((x) => `<option value="${x.id}"${x.id === w.id ? ' selected' : ''}></option>`).join('');
  [...$('#acWs').options].forEach((o, i) => { o.textContent = `${me.workspaces[i].name}${me.workspaces[i].role === 'owner' ? '' : ' (shared with you)'}`; });
  $('#acBuy').hidden = $('#acTax').hidden = !(me.billing && w.role === 'owner' && w.plan === 'lite');
  if (!$('#acBuy').hidden) priceLabels();
  $('#acPortal').hidden = !(me.billing && w.role === 'owner' && w.billing?.customer);
}
// Button labels with the live prices from Paddle ("Upgrade to Pro · $29/mo"); hides plans with no price set.
let plansP = null;
async function priceLabels() {
  let plans; try { plans = (await (plansP ||= api('GET', '/plans'))).plans; } catch { return; }
  const fmt = (p, per) => p ? ` · ${new Intl.NumberFormat(undefined, { style: 'currency', currency: p.currency.toUpperCase(), minimumFractionDigits: p.amount % 100 ? 2 : 0 }).format(p.amount / 100)}/${per}` : '';
  for (const b of document.querySelectorAll('#acBuy [data-plan]')) {
    const p = plans?.[b.dataset.plan]?.prices?.[b.dataset.buy];
    const base = b.dataset.plan === 'agency' ? 'Agency' : b.dataset.buy === 'year' ? 'Pro yearly' : 'Upgrade to Pro';
    b.textContent = base + fmt(p, b.dataset.buy === 'year' ? 'yr' : 'mo');
    if (b.dataset.plan !== 'pro' || b.dataset.buy !== 'month') b.hidden = !p;
  }
}
export const savedNote = (m) => { const el = $('#acSaved'); if (el) el.textContent = m; };
