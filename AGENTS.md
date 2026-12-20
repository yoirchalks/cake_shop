# Agent Instructions

## Project State

- This repository is a greenfield cake shop project; implementation has not started.
- [PLAN.md](./PLAN.md) is the source of requirements and implementation order.
- Use the private `online_decals_shop_monorep` reference repository only for established engineering patterns, not its decal-specific product or visual design.
- The reference stack is Angular 20, Node.js 22, Express 5, TypeScript, PostgreSQL, and Prisma.
- There is currently no package manifest, build script, test suite, or application structure. Inspect the workspace and each dependency's local documentation before adding assumptions or tooling.

## Working Rules

- Investigate existing code and configuration before changing it.
- Make the minimum complete change for the request. Do not refactor unrelated code.
- Add or update tests only for behavior introduced or changed.
- Keep comments rare and limited to logic that is not otherwise clear.
- Follow existing project conventions once they exist. Do not invent patterns when a relevant convention already exists in the reference or repository.
- Report uncertainty or missing decisions explicitly; do not silently choose a requirement with a major implementation effect.
- Preserve server-authoritative prices, totals, payment state, fulfillment state, and cutoff rules.
- Never collect or process real payment data in the mock checkout flow.
- Commit changes in small, logical steps: one coherent change per commit.
- Commit completed, verified changes without asking for confirmation.
- Never circumvent tests or hooks (e.g. `--no-verify`, skipping or weakening tests, disabling checks) without explicit permission.

## Frontend

- Prefer reusable components and extract repeated UI or behavior instead of duplicating it.
- Store a shared component in the closest shared parent directory used by all of its consumers; use a broader shared directory only when it is used across feature areas.

## Localization and Time

- Every user-facing string, error, button, label, and accessibility string needs English and Hebrew translations.
- Preserve RTL/LTR behavior and use logical CSS properties for mirrored layouts.
- Store bilingual admin-managed content as paired English/Hebrew fields.
- Use `Asia/Jerusalem` for Friday scheduling and Wednesday 23:59 cutoff enforcement.
- Use a maintained Hebrew calendar library/source for Hebrew dates and parashot; do not hardcode parashot.

## Domain Rules

- Prices use NIS.
- Each cake product has one fixed size and one recipe for one cake.
- Delivery is limited to Gilo; pickup is at a separately configured location.
- Guest checkout is supported.
- Count only paid, approved, non-cancelled orders in ingredient totals.
- Convert compatible units before combining matching recipe ingredients.
- Do not add waste or safety buffers.
- Keep payment and order status as separate state machines.

## Validation

- Run the smallest relevant build, lint, type-check, or test command.
- Do not build and launch headless browsers (including browser-based test runners such as `ng test`) without specific permission. The user keeps a browser open, so ask them to check UI changes there instead.
- For localization changes, verify English/Hebrew key parity and Hebrew RTL.
- For scheduling changes, verify just-before and just-after the Wednesday cutoff in `Asia/Jerusalem`.
- For checkout or admin changes, verify payment, access-control, cancellation, and status-transition edge cases.

## Current Decisions Still Needed

- Pickup address and pickup hours.
- Real payment provider to replace the mock flow.
