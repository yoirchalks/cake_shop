# GreatCakes Website Plan

## Reference and Conventions

Use the private reference project, [`online_decals_shop_monorep`](https://github.com/yoirchalks/online_decals_shop_monorep), as the implementation pattern:

- **Stack:** Angular 20 frontend; Node.js 22, Express 5, and TypeScript backend; PostgreSQL with Prisma.
- **Frontend organization:** standalone Angular features with lazy-loaded routes, shared models/services, component-scoped CSS, and PrimeNG where appropriate.
- **Translations:** use `@ngx-translate/core` and the existing English/Hebrew dictionary and i18n-check patterns. Every user-facing label, error, button, and accessibility string gets translated in both languages.
- **Language and direction:** follow the `LanguageService` pattern for `en`/`he`, update the document's `lang` and `dir`, persist a signed-in user's preferred locale, and use CSS logical properties so layouts mirror correctly in Hebrew.
- **Bilingual data:** store product and other admin-managed content in paired English/Hebrew fields; expose both as `{ en, he }` in API DTOs and display the active language. Admin forms should make it clear when either translation is missing.
- **Auth and admin:** follow the reference's sign-up/login, OTP, refresh-cookie, and role-guard patterns. Validate API input on the server and keep order totals and cutoff enforcement server-authoritative.
- **Email:** use a separate English and Hebrew template for customer emails, selected using the customer's saved locale.

The reference UI notes describe a decal shop, so reuse its engineering and localization conventions—not its product-specific visual design.

Reference guides: [UI.md](https://github.com/yoirchalks/online_decals_shop_monorep/blob/main/UI.md), [CLAUDE.md](https://github.com/yoirchalks/online_decals_shop_monorep/blob/main/CLAUDE.md), [DATA_MODEL.md](https://github.com/yoirchalks/online_decals_shop_monorep/blob/main/docs/DATA_MODEL.md), and [API.md](https://github.com/yoirchalks/online_decals_shop_monorep/blob/main/docs/API.md).

## 1. Establish the GreatCakes Domain

- Each cake product has one fixed size; record its size and define one recipe per product, with ingredient quantities for one cake.
- Offer delivery only in Gilo and pickup at a separately configured location. Validate delivery addresses against the Gilo service area.
- Use NIS for prices.
- Take payment in cash (preferred and preselected; confirmed when placed, recorded as paid by an admin at handover) or through PayPal: the server creates a PayPal order for the stored total and captures it after the buyer approves. Use a PayPal sandbox app outside production; production requires live PayPal credentials.
- Calculate prices and validate payment and fulfillment state on the server.

## 2. Build the Storefront

- Create a mobile-friendly cake catalog with bilingual names and descriptions, photos, prices, each cake's fixed size, and any flavor/customization options.
- Include ingredient and allergen information in both languages.
- Add product browsing, cart, checkout, and clear order confirmation.
- Keep checkout concise and show the selected Friday, order cutoff, and final price before submission.

## 3. Add Friday Scheduling and Hebrew Calendar Details

- Offer available Friday dates and enforce the ordering deadline using the `Asia/Jerusalem` timezone.
- Orders for a Friday close Wednesday at 23:59 Israel time. After the cutoff, offer the next available Friday.
- Show the deadline to customers and re-check it on the server when creating or changing an order.
- Do not allow admins to bypass the cutoff.
- Display both the Hebrew date and that week's *parasha* (for example, פרשת ויחי), with localized presentation in English and Hebrew.
- Use a maintained Hebrew calendar source/library that accounts for holidays and weeks without a regular parasha reading; do not hardcode parashot by Gregorian date.

## 4. Add Customer Sign-In and Order Access

- Allow guest checkout; an account is not required to place an order.
- Support optional registration, sign-in, sign-out, and account recovery using the reference auth/session patterns.
- Let signed-in customers view their orders and statuses. Protect guest order lookup using the reference's ownership safeguards.
- Store each customer's preferred language so order confirmations use the right locale.

## 5. Build the Protected Admin Page

- Provide a role-protected admin area where admins can add, edit, and deactivate bilingual cake products, manage recipes, and review orders.
- Let admins define each recipe as ingredient quantities and units for one cake of that product's fixed size.
- For a selected Friday, multiply each recipe by the number of ordered cakes and combine matching ingredients into a production/shopping list. Keep units explicit and convert compatible units before adding totals.
- Count orders with approved payment, and confirmed cash orders whose cash is collected at handover, that are not cancelled; exclude unpaid PayPal orders and cancelled orders. Do not add a waste/safety buffer.
- Recalculate totals when eligible orders or quantities change.
- Show each order's items and options, customer contact details, selected Friday, Hebrew date/parasha, payment state, and fulfillment status.
- Support filtering by Friday and status, and allow only valid status transitions.
- Allow the ingredient list to be printed or exported.
- Use separate payment and order statuses. Suggested order flow: `awaiting_payment` → `confirmed` → `preparing` → `ready` → `completed`; delivery orders pass through `out_for_delivery` after `ready`. Allow cancellation where appropriate. A completed PayPal capture approves an order; a declined payment remains retryable.

## 6. Verify and Launch

- Test that English and Hebrew translation keys stay in sync and that Hebrew pages set RTL correctly.
- Test ordering just before and after the Wednesday cutoff, including Israel timezone behavior and rejection of late orders.
- Test PayPal payment success, retry after a decline, the cutoff, and refunds when an order changes during payment, using the PayPal sandbox.
- Test ingredient totals across products, ordered cake quantities, unit conversions, unpaid orders, and cancelled orders.
- Test the full order/payment flow, customer access controls, and admin role restrictions.
- Run the frontend build, lint/i18n checks, and backend lint/tests using the reference repo's established patterns.
- Deploy with database backups, error reporting, and operational instructions for managing products and orders.

## Decisions to Settle Before Implementation

- What pickup address and pickup hours should customers see?
- Payment provider: PayPal (decided 2026-12-22).
