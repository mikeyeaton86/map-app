// Paddle Billing (paddle.com) client. Paddle is the merchant of record: it sells the subscription to
// the customer and handles sales tax and VAT in every country. We only need four calls and webhook
// verification, so this talks to the REST API directly instead of pulling in an SDK.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const PADDLE_JS = 'https://cdn.paddle.com/paddle/v2/paddle.js';

export function makePaddle({ apiKey, env = 'sandbox', fetch = globalThis.fetch } = {}) {
  if (!apiKey) return null;
  const base = env === 'production' ? 'https://api.paddle.com' : 'https://sandbox-api.paddle.com';
  async function call(method, path, body) {
    const r = await fetch(base + path, {
      method,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Paddle-Version': '1' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j?.error?.detail || `Paddle ${r.status}`); e.status = r.status; e.code = j?.error?.code; throw e; }
    return j.data;
  }
  return {
    env,
    /** A draft transaction for one price; the browser opens it in Paddle's checkout overlay. */
    createTransaction: ({ priceId, customData, customerId }) => call('POST', '/transactions', {
      items: [{ price_id: priceId, quantity: 1 }], custom_data: customData, ...(customerId ? { customer_id: customerId } : {}),
    }),
    getSubscription: (id) => call('GET', `/subscriptions/${encodeURIComponent(id)}`),
    getPrice: (id) => call('GET', `/prices/${encodeURIComponent(id)}`),
    /** One-time link to Paddle's customer portal: change plan, card, invoices, cancel. */
    portalSession: (customerId, subscriptionIds = []) => call('POST', `/customers/${encodeURIComponent(customerId)}/portal-sessions`, { subscription_ids: subscriptionIds.filter(Boolean) }),
  };
}

/**
 * Checks the Paddle-Signature header ("ts=…;h1=…"): HMAC-SHA256 of `${ts}:${rawBody}` with the
 * notification destination's secret. Rejects old timestamps so a captured request can't be replayed.
 */
export function verifyWebhook(rawBody, header, secret, { toleranceSec = 300, now = Date.now() } = {}) {
  if (!header || !secret) return false;
  const parts = {};
  const h1s = [];
  for (const kv of String(header).split(';')) {
    const [k, v] = kv.split('=');
    if (k === 'ts') parts.ts = v; else if (k === 'h1' && v) h1s.push(v);
  }
  const ts = Number(parts.ts);
  if (!Number.isFinite(ts) || !h1s.length || Math.abs(now / 1000 - ts) > toleranceSec) return false;
  const want = createHmac('sha256', secret).update(`${parts.ts}:${rawBody}`).digest();
  return h1s.some((h) => { const got = Buffer.from(h, 'hex'); return got.length === want.length && timingSafeEqual(got, want); });
}

/** Test helper: a valid header for a body. */
export function signWebhook(rawBody, secret, ts = Math.floor(Date.now() / 1000)) {
  return `ts=${ts};h1=${createHmac('sha256', secret).update(`${ts}:${rawBody}`).digest('hex')}`;
}
