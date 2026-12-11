# Terrafold hosted backend

One Node server (`server/`) runs the API, the map-ID embed route and the built editor on a single port.
The editor still works without it (static hosting, the preview artifact): when `/api` isn't there, the
account panel stays hidden and everything is saved in the browser as before.

## Run it locally

```bash
npm install
cp .env.example .env      # optional: add Stripe test keys
npm run build             # the server serves dist/ and uses it for embeds
npm run server            # http://localhost:8787
```

For editor work with hot reload, run `npm run server` and `npm run dev` side by side: Vite forwards
`/api` and `/embed` to the server. Tests: `npm run test:server`.

## What it does

| Area | How |
| --- | --- |
| Accounts | Email and password (scrypt), 30-day http-only session cookie. Every account gets its own workspace. |
| Saved maps | The editor autosaves the open map to the workspace (debounced). If a teammate saved in between, the save is refused and the editor loads their version instead of overwriting it. |
| Embeds by map ID | `https://APP_URL/embed/<id>`. The server puts the map into the page, so saved changes go live on every site with no new embed code. |
| Server-side Pro check | The plan comes from the workspace's Stripe subscription, never from the browser. A lapsed subscription drops embeds to Lite (badge on, first 10 places). |
| Allowed websites | For Pro maps with sites listed, the embed is Pro only when the host page is on the list, and it is sent with `Content-Security-Policy: frame-ancestors <those sites>` so browsers refuse to show it anywhere else. Other sites get the Lite version. |
| Shared analytics | Embeds send views, place opens and button clicks to `/api/e`; counts are stored per map, day and place, and every teammate sees the same numbers. Pro only (Lite visits are still counted, so they show up after upgrading). |
| Team | Owners invite by email (Pro: 3 seats, Agency: 10). The invite link works for 7 days, only for that email. Roles: owner, can edit, can view. People can belong to several workspaces and switch between them. |
| Connected websites | The WordPress plugin sends an admin to `/connect` (sign in, pick workspace, Allow). The site gets a 10-minute one-time code, swaps it server to server at `POST /api/connect/token` for a token, and uses that token only for `GET /api/site/maps` (map names, and whether that site is on each map's allowed list). Sites are listed under Maps and team, where they can be disconnected. See `wordpress/README.md`. |
| Shopify app | Merchants install Terrafold from the Shopify App Store, link their store to a workspace through the same `/connect` page, and add the **Terrafold map** theme block. Plans bought in Shopify (Shopify App Pricing) apply to the linked workspace; a connected store counts as an allowed website. See `shopify/README.md`. |
| Billing | Stripe Checkout to subscribe, Stripe Customer Portal to change plan, card or cancel. Webhooks keep the plan in sync. |

Plan limits live in `server/plans.js`. **Prices are not in the code**: each paid plan points at Stripe
Price IDs from the environment, so prices, trials and coupons are changed in Stripe.

## Stripe setup

1. In Stripe, create products **Pro** (and **Agency** if wanted), each with a monthly and a yearly price.
   Put the price IDs in `STRIPE_PRICE_PRO_MONTH`, `STRIPE_PRICE_PRO_YEAR`, and so on.
2. Add a webhook endpoint `https://APP_URL/api/stripe/webhook` with the events
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` and
   `customer.subscription.deleted`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
3. Turn on the Customer Portal (Settings → Billing → Customer portal) and allow plan switching between
   your prices.
4. Locally, `stripe listen --forward-to localhost:8787/api/stripe/webhook` gives a test signing secret.

## Deploying

`Dockerfile` builds the editor and runs the server; mount a volume at `/data` for the SQLite database.
Any host that runs a container with a disk works (Fly.io, Railway, Render). Set the variables from
`.env.example`, with `APP_URL` on https and `TRUST_PROXY=1` behind the host's proxy. Back up the
database file (for example with Litestream). All SQL is in `server/db.js`, so moving to Postgres
later is a change to that one file.

## Not done yet

- Uploaded files (logos, photos, clips, your own 3D models) are still kept in the browser; hosted maps
  need links. Next step: object storage (S3 or R2) with upload URLs.
- Password reset and email verification (needs the email provider set up first).
- Enquiry form submissions still go straight from the visitor's browser to the email or webhook.
- A publish step (draft vs live) if customers want to edit without changing the live embed.
