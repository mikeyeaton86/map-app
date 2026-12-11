# Terrafold for Shopify

Merchants install Terrafold from the Shopify App Store, link their store to a Terrafold workspace, and add the
**Terrafold map** block to any page of their theme. The map is the same hosted embed as everywhere else
(`APP_URL/embed/<map id>`), so saved changes in the editor go live on the store with no theme change.

```
shopify/
  shopify.app.toml                      app config for the Shopify CLI (URLs, scopes, webhooks)
  extensions/terrafold-map/             theme app extension
    blocks/map.liquid                   the "Terrafold map" app block (map ID, shape per device, size, corners, spacing)
    assets/terrafold.css
    locales/en.default.json
  listing.md                            App Store listing copy, images, testing notes, review checklist
server/shopify.js                       embedded admin page (/shopify), its API, webhooks
```

## How it works

| Part | How |
| --- | --- |
| Install | Shopify managed installation: Shopify asks the merchant to approve, then opens `/shopify` inside the admin. No scopes are requested. |
| Admin page | `/shopify`, loaded in the Shopify admin. It loads App Bridge first; every call to `/shopify/api/*` carries an App Bridge session token (a JWT signed with the app secret), so it needs no cookies and works with third-party cookies blocked. |
| Access token | The first call swaps the session token for an **expiring** offline token (token exchange, `expiring=1`) and refreshes it with the refresh token later. It's used to read the store's ID and domains and to save our address in an app metafield (`terrafold.app_url`) that the theme block reads. |
| Linking a workspace | Same consent page as the WordPress plugin: **Connect account** opens `/connect?shopify=<one-time link>` in a new tab. The merchant signs in (or creates a free account right there) and presses **Allow**. The store then shows under Connected websites in the editor; disconnecting there or in Shopify unlinks it. |
| Theme block | The merchant pastes a map ID (or embed link) into the block. Shape per device (16:10 / 4:5 by default) or fixed heights, max width or full width, corners, spacing, lazy loading. In the theme editor an unfinished block explains what's missing; shoppers see nothing. |
| Plans | Shopify App Store rule 1.2: apps charge through Shopify. We use **Shopify App Pricing** (plans set up in the Partner Dashboard, Shopify hosts the plan page). Plan handles containing `pro` / `agency` map to those plans. The plan is read from the Partner API (`activeSubscription`) when `app_subscriptions/update` arrives and when the admin page opens, and applies to the linked workspace. A workspace gets the better of its Stripe plan and its stores' Shopify plans. |
| Allowed websites | A connected store counts as allowed under its `myshopify.com` address and its primary domain, and Pro embeds also allow framing from `admin.shopify.com`, so the map shows in full in the theme editor preview. |
| Webhooks | `/shopify/webhooks`, HMAC checked. `app/uninstalled` unlinks the store and drops its token; `app_subscriptions/update` refreshes the plan; `customers/data_request` and `customers/redact` have nothing to do (we keep no shopper data); `shop/redact` deletes the store's row. |

## Server settings

Set on the hosted server (see `.env.example`): `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `SHOPIFY_APP_HANDLE`,
and for exact plan sync `SHOPIFY_PARTNER_ORG_ID`, `SHOPIFY_PARTNER_TOKEN`, `SHOPIFY_APP_ID`. Without the Partner
API settings the plan is taken from the webhook itself, which can be briefly wrong around scheduled downgrades.

## Deploy the app config and theme block

Needs the hosted backend live on https first (the app URL can't be localhost for review).

1. In `shopify.app.toml`, replace `REPLACE-WITH-CLIENT-ID` with the Client ID and every `YOUR-TERRAFOLD-ADDRESS` with the
   hosted address (the same as `APP_URL`).
2. `cd shopify && npm install && npx shopify app deploy` (signs in to the Partner account in the browser the first time).
   This uploads the config, webhooks and the theme block as a new app version.
3. Set the server variables above and restart.

Check the block with Theme Check: `npm run theme-check` (also run in CI by Shopify on deploy).

## Local testing

`npm run test:server` covers session tokens, token exchange and refresh, linking through `/connect`, Shopify plans,
the embed on a store and all webhooks against a fake Shopify. To try it in a real store: create a free development
store in the Partner Dashboard, deploy as above to a test copy of the app, and install it from the app's
**Test your app** page. `shopify app dev` also works but needs a public tunnel to the server.
