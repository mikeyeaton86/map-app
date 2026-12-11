# Setting up Paddle for Terrafold

Paddle is the company that will actually sell Terrafold subscriptions on the website. Because Paddle is
the "merchant of record", it charges the card, adds the right sales tax or VAT for each country, files
and pays that tax, handles refunds and chargebacks, and sends you the rest. You don't register for
tax in other countries. Its fee is 5% + 50¢ per sale.

Shopify stores keep paying through Shopify, so none of this touches the Shopify app.

There are two Paddle accounts. The **sandbox** is a practice copy with fake money and test cards. The
**live** account takes real payments and needs Paddle's approval. Set up the sandbox first so
everything can be tested before launch.

## Before you start

- **Your legal name and address.** You're signing up as a sole proprietor, so you use your own name.
  Paddle doesn't ask sole proprietors for business registration papers.
- **Government photo ID** for the identity check.
- **Your Canadian bank account details** for payouts.
- **The live website**, needed only for the live account (step 4): terrafold.app on https, with a
  pricing page, a short description of what Terrafold does, and links to Terms, Privacy and Refund
  policies. The Terms must name the seller: your brand name, ideally with your legal name.

## 1. Practice account (sandbox): about 15 minutes

1. Go to **sandbox-vendors.paddle.com** and sign up with your email. No approval is needed.
2. **Catalog > Products > New product**: name it "Terrafold Pro", tax category
   "Software as a service (SaaS)". Add a price: $29.00 USD, recurring monthly. Add a second price,
   recurring yearly, if you want a yearly option (for example $290, which is two months free).
3. Do the same for "Terrafold Agency": $129.00 USD a month.
4. Copy each price's ID (it starts with `pri_`) and send them to me. They're not secret.
5. **Checkout > Checkout settings**: set the default payment link to `https://terrafold.app/` (any
   address works in the sandbox for now).
6. **Developer tools > Authentication**: create an **API key** and a **client-side token**.
   Keep the API key private. It goes straight into Render, never into chat or email.
7. **Developer tools > Notifications > New destination**: URL `https://terrafold.app/api/paddle/webhook`,
   tick the **subscription** events and **transaction.completed**. Save, then copy its **secret key**.
   This one is also private and goes into Render.

## 2. Put the keys into Render

In Render, open the Terrafold service, go to **Environment**, and paste each key into the matching
field: `PADDLE_API_KEY`, `PADDLE_CLIENT_TOKEN`, `PADDLE_WEBHOOK_SECRET` and the four price IDs. Leave
`PADDLE_ENV` as `sandbox`. Render restarts the app by itself.

## 3. Test it

Sign in to Terrafold, open the **Pro** tab, and click **Upgrade to Pro**. Paddle's checkout opens.
Pay with Paddle's test card `4242 4242 4242 4242`, any future expiry date and any 3-digit code. A
few seconds later your account should say **Pro**, and **Manage billing** opens Paddle's customer
portal, where you can cancel the test subscription.

## 4. Live account: when the website is ready

1. Sign up at **vendors.paddle.com** (a separate account from the sandbox).
2. Paddle checks three things. **Website**: most sites are approved automatically; a manual review
   takes about 5 to 7 business days. **Identity**: upload your photo ID. **Business**: skipped for
   sole proprietors.
3. Add your bank account for payouts.
4. Repeat steps 2 to 7 from the sandbox in the live account. The IDs and keys are different.
5. In Render, replace the sandbox keys with the live ones and set `PADDLE_ENV` to `production`.

## Good to know

- Prices are set in Paddle, not in the code. To change a price later, add a new price in Paddle,
  send me its ID, and swap it in Render.
- Customers get receipts and invoices from Paddle. Paddle's name appears on card statements.
- A failed card renewal keeps Pro on while Paddle retries. If the subscription is paused or
  cancelled, maps drop to the free Lite version and keep working.
