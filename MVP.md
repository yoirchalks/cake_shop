# MVP Checklist

Checked items exist in the codebase; unchecked items are still needed for launch. See [PLAN.md](./PLAN.md) for full requirements.

## Decisions (blocking launch)

- [ ] Pickup address and hours (set `PICKUP_ADDRESS_*` / `PICKUP_HOURS_*`; they default to empty)
- [x] Payment provider: PayPal
- [ ] Hosting, domain, and outbound email provider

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
- [ ] Decide whether flavor/customization options are in MVP (no model for them yet)
- [ ] Mobile pass on every storefront page in both languages

## Accounts

- [x] Sign-up, log in, log out, refresh sessions
- [x] Signed-in customers see their orders
- [x] Preferred locale stored for emails
- [ ] Account recovery screens (backend password-reset OTP exists; no frontend page)

## Payments

- [x] PayPal checkout: server-side create and capture, retry after a decline, refund if the order changed mid-payment
- [x] Production refuses to start without PayPal credentials
- [ ] Create PayPal sandbox and live REST apps; set `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_ENVIRONMENT`
- [ ] Confirm the PayPal business account can receive ILS payments live in Israel
- [ ] End-to-end payment test in the PayPal sandbox
- [ ] Decide whether to add a PayPal webhook for captures left pending review (logged only for now)

## Admin

- [x] Role-protected admin with login and guard
- [x] Bilingual product CRUD with image upload, deactivate, and delete
- [x] Recipes, ingredients, and densities; recipe photo scanning
- [x] Orders tab with filters, details, and status changes
- [x] Production ingredient list per Friday (paid, non-cancelled only), print and CSV export
- [x] Receipt scanning and accounting (beyond MVP scope)

## Emails

- [x] Order confirmation, login OTP, and password-reset OTP templates in English and Hebrew
- [ ] Verify real delivery through the chosen email provider

## Verification

- [x] Backend `npm run check` passes (lint + tests)
- [x] Frontend `npm run check`, `lint:i18n`, `lint:colors`, and `build` pass (landing CSS is over its 4 kB budget: warning only)
- [ ] Manual check just before and after the Wednesday cutoff
- [ ] Manual end-to-end in the PayPal sandbox: guest order, signed-in order, declined then retried payment, cancellation
- [ ] Access control: customers cannot see others' orders; non-admins blocked from admin API
- [ ] Ingredient totals across products, quantities, unit conversions, unpaid and cancelled orders

## Launch

- [ ] Production config (`NODE_ENV=production`, `COOKIE_SECURE=true`, secrets, CORS origin, live PayPal credentials)
- [x] Frontend API URL set per build in `frontend/src/environments/` (production: same-origin `/api`)
- [ ] Serve the API under `/api` on the frontend's domain, or change the production `apiBaseUrl`
- [ ] Set up an end-to-end test suite (none exists yet)
- [ ] Deployment setup for frontend, backend, and Postgres (only local `docker-compose.yml` today)
- [x] Product images stored in Cloudinary (local disk only when Cloudinary is unset); production requires it
- [ ] Set `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET` for the cake shop's Cloudinary account
- [ ] Re-upload any product images created locally before Cloudinary was set
- [ ] Database backups
- [ ] Error reporting/monitoring
- [ ] Ollama availability in production, or disable scanning features
- [ ] Create the first admin with `npm run create-admin`
- [ ] Short operations guide for managing products and orders
