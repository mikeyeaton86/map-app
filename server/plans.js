// Plans and their limits. Prices are NOT set here: each paid plan points at Stripe Price IDs from the
// environment, so prices (and trials, currencies, coupons) are changed in the Stripe dashboard with no
// code change. Limits can be tuned here; null means unlimited.
export const PLANS = {
  lite: {
    name: 'Lite', paid: false,
    limits: { maps: 1, locations: 10, seats: 1 },
    features: { analytics: false, domains: false, team: false, unbranded: false },
  },
  pro: {
    name: 'Pro', paid: true,
    prices: { month: process.env.STRIPE_PRICE_PRO_MONTH, year: process.env.STRIPE_PRICE_PRO_YEAR },
    limits: { maps: 25, locations: null, seats: 3 },
    features: { analytics: true, domains: true, team: true, unbranded: true },
  },
  agency: {
    name: 'Agency', paid: true,
    prices: { month: process.env.STRIPE_PRICE_AGENCY_MONTH, year: process.env.STRIPE_PRICE_AGENCY_YEAR },
    limits: { maps: null, locations: null, seats: 10 },
    features: { analytics: true, domains: true, team: true, unbranded: true },
  },
};

/** Subscription states that keep paid features on. past_due keeps them while Stripe retries the card. */
export const ACTIVE = new Set(['active', 'trialing', 'past_due']);

const RANK = { lite: 0, pro: 1, agency: 2 };

/** The plan paid for through Stripe, only while that subscription is live. */
export function stripePlan(ws) {
  if (ws && ws.plan !== 'lite' && PLANS[ws.plan] && ACTIVE.has(ws.sub_status)) return ws.plan;
  return 'lite';
}

/**
 * The plan a workspace actually gets right now: the better of its Stripe plan and the plan bought through
 * the Shopify app by a store connected to it (ws.shop_plan, filled in by db.workspace()).
 */
export function effectivePlan(ws) {
  if (!ws) return 'lite';
  const a = stripePlan(ws), b = PLANS[ws.shop_plan] ? ws.shop_plan : 'lite';
  return RANK[b] > RANK[a] ? b : a;
}

/** "pro-monthly", "agency" … → the plan a Shopify App Pricing plan handle stands for. */
export function planForShopifyHandles(handles = []) {
  const hs = handles.map((h) => String(h || '').toLowerCase());
  if (hs.some((h) => h.includes('agency'))) return 'agency';
  if (hs.some((h) => h.includes('pro'))) return 'pro';
  return 'lite';
}

/** The plan a Stripe price belongs to, or null if the price isn't configured. */
export function planForPrice(priceId) {
  for (const [key, p] of Object.entries(PLANS)) {
    if (p.paid && Object.values(p.prices).includes(priceId) && priceId) return key;
  }
  return null;
}

export const limitOf = (plan, k) => PLANS[plan]?.limits[k] ?? null;
export const can = (plan, feature) => !!PLANS[plan]?.features[feature];
/** Paid features, as the editor's Lite/Pro split understands them. */
export const clientPlan = (plan) => (plan === 'lite' ? 'lite' : 'pro');
