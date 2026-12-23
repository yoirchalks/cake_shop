# MVP Checklist

Checked items exist in the codebase; unchecked items are still needed for launch. See [PLAN.md](./PLAN.md) for full requirements.

## Decisions (blocking launch)

- [ ] Pickup address and hours (set `PICKUP_ADDRESS_*` / `PICKUP_HOURS_*`; they default to empty)
- [x] Payment provider: PayPal
- [x] Hosting: Railway (backend, frontend, and Postgres in `us-west2`)
- [x] Storefront at https://greatcakes.home-decals.com (CNAME in home-decals.com's Squarespace DNS); the backend stays on its `*.up.railway.app` URL
- [x] Outbound email: Brevo API (free plan, 300 emails a day), sent from `no-reply@mail.greatcakes.home-decals.com` (domain authenticated with DKIM and DMARC)

## Domain

- [x] Products with one fixed pan size and one recipe per cake
- [x] Prices in NIS, calculated on the server
- [x] Delivery limited to Gilo streets; pickup option
- [x] Separate payment and order status state machines with valid transitions only
- [x] Unit conversion (kitchen/imperial units, density-based volume to grams)
- [x] Allergens deduced from recipe ingredients, with per-product override

## Scheduling and Hebrew Calendar

- [x] Friday dates with Wednesday 23:59 `Asia/Jerusalem` cutoff, re-checked on the server
- [x] Hebrew date and parasha from `@hebcal/core`
- [x] Friday, cutoff, and Hebrew date shown at checkout and on orders

## Storefront

- [x] Landing page and filterable shop catalog
- [x] Cart, checkout, and order confirmation
- [x] Guest checkout and guest order lookup
- [x] English/Hebrew with RTL, dark mode
- [x] Decide whether flavor/customization options are in MVP (no model for them yet)

## Accounts

- [x] Sign-up, log in, log out, refresh sessions
- [x] Signed-in customers see their orders
- [x] Preferred locale stored for emails
- [x] Account recovery screens (forgot-password page: email code, then new password)

## Payments

- [x] PayPal checkout: server-side create and capture, retry after a decline, refund if the order changed mid-payment
- [x] Production refuses to start without PayPal credentials
- [x] Create PayPal sandbox and live REST apps; set `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENVIRONMENT`
- [x] Confirm the PayPal business account can receive ILS payments live in Israel
- [x] End-to-end payment test in the PayPal sandbox
- [x] Decide whether to add a PayPal webhook for captures left pending review (logged only for now)

## Admin

- [x] Role-protected admin with login and guard
- [x] Bilingual product CRUD with image upload, deactivate, and delete
- [x] Recipes, ingredients, and densities; recipe photo scanning (`qwen3-vl:8b-instruct` through Ollama)
- [x] Orders tab with filters, details, and status changes
- [x] Production ingredient list per Friday (paid, non-cancelled only), print and CSV export
- [x] Receipt scanning and accounting (beyond MVP scope)

## Emails

- [x] Order confirmation, login OTP, and password-reset OTP templates in English and Hebrew
- [x] Verified real delivery through Brevo (password reset on the live site)

## Verification

- [x] Backend `npm run check` passes (lint + tests)
- [x] Frontend `npm run check`, `lint:i18n`, `lint:colors`, and `build` pass (landing CSS is over its 4 kB budget: warning only)
- [ ] Manual check just before and after the Wednesday cutoff
- [ ] Manual end-to-end in the PayPal sandbox: guest order, signed-in order, declined then retried payment, cancellation
- [ ] Access control: customers cannot see others' orders; non-admins blocked from admin API
- [ ] Ingredient totals across products, quantities, unit conversions, unpaid and cancelled orders

## Launch

- [x] Production config on Railway (`NODE_ENV`, cookies, secrets, CORS origin, PayPal credentials)
- [x] Frontend API URL set per build in `frontend/src/environments/` (production: the Railway backend URL)
- [ ] Set up an end-to-end test suite (none exists yet)
- [x] Railway deployment as code in [.railway/railway.ts](./.railway/railway.ts): builds from `main`, runs `prisma migrate deploy` before each deploy, health check on `/api/health`
- [ ] Use `railway config plan` / `apply` for infrastructure changes instead of the Railway dashboard, so the file stays the source of truth
- [x] Product images stored in Cloudinary (local disk only when Cloudinary is unset); production requires it
- [x] `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` set on Railway
- [ ] Re-upload any product images created locally before Cloudinary was set
- [x] Database backups: daily, weekly, and monthly Railway volume backups of Postgres
- [ ] Test restoring a backup
- [ ] Error reporting/monitoring
- [x] Production reaches a local Ollama through an ngrok tunnel guarded by a bearer token (`scripts/ollama-tunnel.sh`, `OLLAMA_API_KEY`)
- [ ] Make Ollama reliable in production: scanning works only while the local machine and tunnel are running, and the free ngrok URL hard-coded as `OLLAMA_URL` in `.railway/railway.ts` changes when the tunnel restarts (use a reserved ngrok domain, host Ollama, or disable scanning)
- [ ] Create the first admin with `npm run create-admin`
- [ ] Short operations guide for managing products and orders
