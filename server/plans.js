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

/** The plan a workspace actually gets right now: its paid plan only while the subscription is live. */
export function effectivePlan(ws) {
  if (!ws) return 'lite';
  if (ws.plan !== 'lite' && PLANS[ws.plan] && ACTIVE.has(ws.sub_status)) return ws.plan;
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
