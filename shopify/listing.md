# Shopify App Store listing: Terrafold

Draft copy and checklist for the listing form (Partner Dashboard → Apps → Terrafold → Distribution → Manage listing).
Limits from Shopify's listing best practices. Don't put prices, statistics, reviews, "best/first/only" or Shopify's
logo in any text or image.

## Text

**App name** (max 30): `Terrafold: 3D Store Maps`

**App card subtitle**: `Show your stores, venues or tour stops on an animated 3D globe.`

**App introduction** (max 100):
> Put your locations on a beautiful 3D globe or map that shoppers can spin, tap and explore.

**App details** (max 500):
> Terrafold turns a list of places into an interactive 3D globe or flat map for your store: shops, stockists,
> venues, pop-ups or tour dates. Each place can be a tethered photo card, a die-cut sticker, a 3D building or a
> pin, with hours, a call button, directions and links. Routes between places animate. Make the map in the
> Terrafold editor, then add the Terrafold map block to any page in the theme editor. Changes you save go live
> on your store without editing the theme.

**Feature list** (max 80 each):
1. `Animated 3D globe or flat map, sized separately for phones and computers`
2. `Photo cards, stickers, 3D buildings or pins, with hours, calls and directions`
3. `Add the map to any page with a theme block; edits go live automatically`

**Search terms** (up to 5): store locator, store map, interactive map, tour dates map, 3D globe

**Category**: Store design → Store locator (confirm the closest category in the form).

**Requirements to tick**: "Merchant must have online store" (rule 4.3.1). Language: English only.

## Pricing (Shopify App Pricing, set up under Pricing content)

Use handles that contain the plan name so the server can tell them apart: `lite`, `pro`, `agency`.

| Plan | Handle | Price | What's in it |
| --- | --- | --- | --- |
| Lite | `lite` | Free | 1 map, up to 10 places, Terrafold badge |
| Pro | `pro` | $29 / month | 25 maps, unlimited places, no badge, analytics, full colour control, allowed websites, 3 seats |
| Agency | `agency` | $129 / month | Unlimited maps, 10 seats, everything in Pro |

Prices match the agreed web prices. A yearly option and a free trial are optional (set per plan). Each plan's
"welcome link" can stay empty (the app opens on its home page).

## Images

| Item | Size | Status |
| --- | --- | --- |
| App icon | 1200 × 1200 PNG, no text | Done: `listing-assets/app-icon-1200.png` |
| Feature media | 1600 × 900 image, or a 2–3 minute video | Use a re-cut of the promo video, keeping screen recordings to under a quarter of it |
| Desktop screenshots | 3–6 at 1600 × 900, each a different feature, real UI only, no browser frames | To make once a real dev store exists: map on a storefront, place card with hours, theme editor with the block, admin page, mobile storefront |

## Demo store, screencast and testing (needed for review)

- **Demo store**: a development store with the theme block on its home page and a "Stores" page.
- **Screencast** (English): install → Connect account (sign up) → open the editor → copy map ID → Add map block to
  theme → paste ID → save → storefront on desktop and phone → upgrade from the plan page.
- **Testing instructions**: a Terrafold test login with a few maps already made, with no 2FA, that keeps working
  after approval (rule 4.5.4/4.5.5). Tell reviewers that **Connect account** opens a new tab.
- **Emergency developer contact** in Partner account settings (rule 4.5.6).
- **Privacy policy URL**: required. Say that the app stores the store's name and domains and the map data the
  merchant creates, and no shopper personal data.

## Review checklist

- [ ] Hosted backend live on https, `shopify.app.toml` URLs filled in, `shopify app deploy` done.
- [ ] Install from a dev store: approval screen, then the app opens straight into the admin page (rule 2.3).
- [ ] App works in Chrome incognito (no third-party cookies) (rule 1.1.1).
- [ ] Uninstall and reinstall: approval shown again, store unlinked (rule 2.3.4).
- [ ] Theme block shows without errors in the theme editor and on the live store (rule 5.1.2).
- [ ] "Add map block to theme" deep link opens the theme editor with the block (rule 5.1.3).
- [ ] Plan page opens from Upgrade / Change plan; upgrade and downgrade without support (rule 1.2.3).
- [ ] Compliance webhooks answer 200, and 401 on a bad signature (Shopify's automated check).
- [ ] Listing text and images follow the rules above.

## Known review risk

Rule 2.2.2 asks that off-platform features be integrated into the Shopify admin. Map editing happens in the
Terrafold editor, opened in a new tab from the admin page (it uses its own sign-in, which can't run inside the
admin frame). Many connected-service apps work this way, but a reviewer may ask for more inside the admin. If so,
the next step is a "quick edit" panel in the admin page (rename places, hours, links) using the same session tokens.
