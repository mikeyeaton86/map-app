# Terrafold hosted backend

One Node server (`server/`) runs the API, the map-ID embed route and the built editor on a single port.
The editor still works without it (static hosting, the preview artifact): when `/api` isn't there, the
account panel stays hidden and everything is saved in the browser as before.

## Run it locally

```bash
npm install
cp .env.example .env      # optional: add Paddle sandbox keys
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
| Server-side Pro check | The plan comes from the workspace's Paddle subscription, never from the browser. A paused or cancelled subscription drops embeds to Lite (badge on, first 10 places); a failed card (past due) keeps Pro while Paddle retries. |
| Allowed websites | For Pro maps with sites listed, the embed is Pro only when the host page is on the list, and it is sent with `Content-Security-Policy: frame-ancestors <those sites>` so browsers refuse to show it anywhere else. Other sites get the Lite version. |
| Shared analytics | Embeds send views, place opens and button clicks to `/api/e`; counts are stored per map, day and place, and every teammate sees the same numbers. Pro only (Lite visits are still counted, so they show up after upgrading). |
| Team | Owners invite by email (Pro: 3 seats, Agency: 10). The invite link works for 7 days, only for that email. Roles: owner, can edit, can view. People can belong to several workspaces and switch between them. |
| Connected websites | The WordPress plugin sends an admin to `/connect` (sign in, pick workspace, Allow). The site gets a 10-minute one-time code, swaps it server to server at `POST /api/connect/token` for a token, and uses that token only for `GET /api/site/maps` (map names, and whether that site is on each map's allowed list). Sites are listed under Maps and team, where they can be disconnected. See `wordpress/README.md`. |
| Billing | Paddle, as merchant of record: Paddle sells the subscription and collects and pays sales tax and VAT everywhere. The server creates the checkout (so the workspace can't be swapped), the editor opens Paddle's checkout overlay, and Paddle's signed webhooks keep the plan in sync. Owners manage card, invoices and cancellation in Paddle's customer portal. |

Plan limits live in `server/plans.js`. **Prices are not in the code**: each paid plan points at Paddle
price IDs from the environment (launch prices: Lite free, Pro $29/month, Agency $129/month), so prices,
trials and discounts are changed in Paddle. A plan with no price ID set simply doesn't show a button.

Shopify stores are billed by Shopify (App Store rule); that path is separate and unchanged.

## Paddle setup

Plain-language sign-up steps are in [paddle-setup.md](paddle-setup.md). The technical part:

| Paddle dashboard | Put in |
| --- | --- |
| Developer tools > Authentication > API key (permissions: transactions write, subscriptions read, prices read, customer portal sessions write) | `PADDLE_API_KEY` |
| Developer tools > Authentication > Client-side token | `PADDLE_CLIENT_TOKEN` |
| Developer tools > Notifications > new destination `https://APP_URL/api/paddle/webhook`, events `subscription.*` and `transaction.completed` | its secret key in `PADDLE_WEBHOOK_SECRET` |
| Catalog > Products > Pro and Agency, monthly (and yearly) prices | `PADDLE_PRICE_PRO_MONTH`, `PADDLE_PRICE_PRO_YEAR`, `PADDLE_PRICE_AGENCY_MONTH`, `PADDLE_PRICE_AGENCY_YEAR` |
| Checkout > Checkout settings > Default payment link: `https://APP_URL/` | (required before Paddle will create checkouts) |

`PADDLE_ENV=sandbox` talks to the test environment (sandbox-vendors.paddle.com, test cards); switch to
`production` with live keys once the account is approved. Webhooks are checked with HMAC-SHA256
(`Paddle-Signature`), rejected after 5 minutes, deduplicated by event id, and the server always re-reads
the subscription from Paddle, so out-of-order or repeated events are safe.

## Deploying (Render)

`render.yaml` is a Render Blueprint: in Render choose **New > Blueprint**, pick this repository, and
fill in the secrets it asks for. It creates one always-on web service on the paid **Starter** plan
(about $7/month; the free plan sleeps after 15 minutes and can't have a disk) with a 1 GB disk at
`/data` for the database (a few cents a month). Then point the domain at it in the service's
**Settings > Custom domains**, and set `APP_URL` to that https address.

A service with a disk runs as a single instance, so each deploy has a few seconds of downtime; fine at
launch. Back up the database (Render disk snapshots are automatic daily; Litestream to S3/R2 for
more). All SQL is in `server/db.js`, so moving to Postgres later is a change to that one file.
The `Dockerfile` also runs anywhere else that takes a container with a volume.

## Not done yet

- Uploaded files (logos, photos, clips, your own 3D models) are still kept in the browser; hosted maps
  need links. Next step: object storage (S3 or R2) with upload URLs.
- Password reset and email verification (needs the email provider set up first).
- Enquiry form submissions still go straight from the visitor's browser to the email or webhook.
- A publish step (draft vs live) if customers want to edit without changing the live embed.
