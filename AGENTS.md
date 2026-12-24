# Agent Instructions

## Project State

- This repository is a greenfield GreatCakes project; implementation has not started.
- [PLAN.md](./PLAN.md) is the source of requirements and implementation order.
- Use the private `online_decals_shop_monorep` reference repository only for established engineering patterns, not its decal-specific product or visual design.
- The reference stack is Angular 20, Node.js 22, Express 5, TypeScript, PostgreSQL, and Prisma.
- There is currently no package manifest, build script, test suite, or application structure. Inspect the workspace and each dependency's local documentation before adding assumptions or tooling.

## Working Rules

- Investigate existing code and configuration before changing it.
- Read a file only when there is reasonable belief it is relevant to the current request; do not read files speculatively.
- Make the minimum complete change for the request. Do not refactor unrelated code.
- Add or update tests only for behavior introduced or changed.
- Keep comments rare and limited to logic that is not otherwise clear.
- Follow existing project conventions once they exist. Do not invent patterns when a relevant convention already exists in the reference or repository.
- Report uncertainty or missing decisions explicitly; do not silently choose a requirement with a major implementation effect.
- Preserve server-authoritative prices, totals, payment state, fulfillment state, and cutoff rules.
- Payments are cash (preferred, preselected at checkout) or PayPal (Orders v2). A cash order is confirmed when placed and an admin records the cash when it is handed over. For PayPal, the server creates and captures each PayPal order for the stored total. Never collect card data in this app; PayPal's buttons and windows handle it.
- Commit changes in small, logical steps: one coherent change per commit.
- Commit completed, verified changes without asking for confirmation.
- Never circumvent tests or hooks (e.g. `--no-verify`, skipping or weakening tests, disabling checks) without explicit permission.

## Frontend

- Prefer reusable components and extract repeated UI or behavior instead of duplicating it.
- Store a shared component in the closest shared parent directory used by all of its consumers; use a broader shared directory only when it is used across feature areas.

### Angular (v20)

Apply these to new and changed code. Do not refactor existing code to match them unless asked.

- Components, directives, and pipes are standalone by default; do not set `standalone: true`. Do not add NgModules.
- Set `changeDetection: ChangeDetectionStrategy.OnPush` on components.
- Use signals for component state: `signal()` for local state, `computed()` for derived state, and `set()`/`update()` to change it, never `mutate`. Avoid `effect()` for propagating state; reserve it for side effects that leave Angular (DOM APIs, storage, logging).
- Use `input()`, `input.required()`, `model()`, and `output()` instead of `@Input`/`@Output` decorators. Use `viewChild()`/`contentChild()` instead of query decorators.
- Mark Angular-initialized members (inputs, outputs, models, queries) and signals `readonly`. Make template-only members `protected`.
- Use `inject()` instead of constructor parameter injection. Provide singleton services with `providedIn: 'root'`.
- Put host bindings and listeners in the `host` object of `@Component`/`@Directive`, not `@HostBinding`/`@HostListener`.
- Use built-in control flow (`@if`, `@for` with `track`, `@switch`, `@defer`), not `*ngIf`/`*ngFor`/`*ngSwitch`.
- Use `[class.x]`/`[style.x]` bindings, not `NgClass`/`NgStyle`.
- Keep template logic simple: no arrow functions or complex expressions in templates; move logic into `computed()` or methods. Use the `async` pipe for observables.
- Lazy-load feature routes with `loadComponent`/`loadChildren`.
- Use `NgOptimizedImage` (`ngSrc`) for static and URL images; it does not support inline base64 data URLs.
- Name files after the class without type suffixes (`admin.ts`, `admin.html`, `admin.css`, `admin.spec.ts`), matching the v20 CLI and existing code. Keep templates and styles in separate files.
- Use `HttpClient` for requests and keep API calls in services, not components. `resource()`/`httpResource()` are experimental in v20; do not adopt them without approval, and never use them for mutations.
- Prefer reactive forms for new forms with validation. The admin dashboard currently uses template-driven `ngModel` forms; follow that within existing forms.
- Use strict typing: no `any`; use `unknown` when the type is uncertain, and rely on inference where the type is obvious.
- Translate all text through `@ngx-translate` (`TranslatePipe`/`TranslateService`); never hardcode user-facing strings, including `aria-*` labels.
- Use CSS custom-property color tokens from `src/styles.css`, never literal colors, and logical properties (`margin-inline-start`, `inset-inline`) for anything direction-dependent.
- Keep components accessible: semantic elements, label every control, visible `:focus-visible` states, and keyboard support for custom controls.

## Localization and Time

- Every user-facing string, error, button, label, and accessibility string needs English and Hebrew translations.
- Edit translations in `frontend/i18n/<lang>/<namespace>.json` (file name maps to the top-level key, e.g. `forgot-password.json` → `FORGOT_PASSWORD`). `public/assets/i18n/<lang>.json` are generated bundles; rebuild them with `npm run i18n:build`.
- Preserve RTL/LTR behavior and use logical CSS properties for mirrored layouts.
- Store bilingual admin-managed content as paired English/Hebrew fields.
- Use `Asia/Jerusalem` for Friday scheduling and Wednesday 23:59 cutoff enforcement.
- Use a maintained Hebrew calendar library/source for Hebrew dates and parashot; do not hardcode parashot.

## Domain Rules

- Prices use NIS.
- Each cake product has one fixed size and one recipe for one cake.
- Delivery is limited to Gilo; pickup is at a separately configured location.
- Guest checkout is supported.
- Count only non-cancelled orders that are paid, or confirmed cash orders awaiting payment at handover, in ingredient totals.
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
