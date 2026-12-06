# ShoeCom — Improvement Plan

A phase-by-phase plan for improving code quality, security, data model, storefront UX, admin UX, performance, SEO, accessibility, and operations.

This file is the source of truth for the work. Each phase is independently shippable and has explicit acceptance criteria. Update the checkboxes and the progress log as work lands.

---

## How to use this file

1. Work phases in order unless a phase is explicitly marked as reorderable.
2. Do not start a phase until the previous phase's acceptance criteria pass.
3. Keep each phase as a reviewable PR (or a small series of PRs).
4. After each phase, run `pnpm lint`, `pnpm typecheck`, `pnpm build`, and the tests added so far.
5. Record decisions and progress at the bottom of this file.

---

## Current snapshot

Checks run during the initial audit:

| Check               | Result                                                                       |
| ------------------- | ---------------------------------------------------------------------------- |
| `pnpm lint`         | Passes with 3 warnings (unused `Skeleton`, `User2`, `UserIcon`)              |
| `npx tsc --noEmit`  | Passes                                                                       |
| `pnpm audit --prod` | 1 high-severity transitive vulnerability: `effect <3.20.0` via `uploadthing` |
| Production build    | Not run (requires env/DB)                                                    |
| Runtime/E2E         | Not run                                                                      |

**Stack:** Next.js 16.4.3 (App Router, webpack), React 19, TypeScript 5.9, Prisma 7 + PostgreSQL, Upstash Redis, Kinde auth, UploadThing, Tailwind CSS 4, Base UI/shadcn, Zod + Conform, Recharts.

---

## What is already solid

- Clear separation between `app/` routes, `components/`, `lib/`, and `prisma/`.
- Server-side Zod validation on product and banner mutations.
- Admin mutations re-check authorization server-side, not only in the layout.
- Dashboard access is gated in `app/dashboard/layout.tsx`.
- Good use of React Server Components and route-level loading skeletons.
- Product and category data are queried on the server; no unnecessary client data fetching.
- README and MIGRATION documentation are detailed and accurate.
- `.env` is git-ignored; only `.env.example` is tracked.
- Prisma 7 driver adapter and generated-client setup are modern.

---

## Findings by severity

### Critical

- [ ] **Checkout is non-functional.** `CheckoutButton` renders `type="submit"` but is not inside a `<form>` and has no action (`app/(storefront)/bag/page.tsx:79`, `components/SubmitButtons.tsx:72`). There is no order-creation flow, no `OrderItem` model, and no payment step.
- [ ] **Money units are inconsistent.** The schema/README imply cents (`DashboardStats`, `RecentSales`, `OrdersPage` divide by 100), but `app/(storefront)/product/[id]/page.tsx:48`, `components/storefront/ProductCard.tsx:49`, and `app/(storefront)/bag/page.tsx:61` render raw integers. The admin price placeholder is `$55`, which encourages entering dollars. Standardize on integer cents and format centrally.
- [ ] **Draft/archived products are public.** `app/(storefront)/product/[id]/page.tsx` queries by ID without a status filter, and `addItem` in `app/actions.ts` does not check status. Direct links can view or add unpublished products.
- [x] **Admin guard can fail open.** Authorization is duplicated in 7 places and compares `user.email !== process.env.ADMIN_USER_DASHBOARD`. If the env var is missing and the user object has no email, the check can pass. Centralize a fail-closed `requireAdmin()`.
- [x] **Auth creation route is fragile.** `app/api/auth/creation/route.ts` hardcodes localhost and `https://shoe-billal.vercel.app`, mutates on GET, races on concurrent first login, never updates changed profile data, and throws a generic error.
- [ ] **Mobile storefront navigation is missing.** `NavbarLinks` is `hidden md:flex` and there is no hamburger menu, so mobile users cannot reach category pages.

### High

- [ ] **Upload hygiene.** Submitted image URLs are not allowlisted, uploaded files are not deleted when a product/banner is deleted, and `app/api/uploadthing/core.ts` still logs to `console`.
- [ ] **Cart integrity.** `app/actions.ts` uses Redis read-modify-write (lost updates under concurrency), has no TTL, no quantity update, no stock check, and no rate limit. `Navbar` calls Redis with `cart-undefined` for signed-out visitors.
- [ ] **No security headers.** No CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, or `Permissions-Policy`. `poweredByHeader` is on.
- [x] **No environment validation.** `DATABASE_URL!` and Redis env vars are assumed present; missing values fail at runtime rather than build time.
- [x] **Known dependency vulnerability.** `effect <3.20.0` (high) through `uploadthing`. Upgrade or pin a patched version.
- [ ] **Bag empty state is mispositioned.** `app/(storefront)/bag/page.tsx:27` uses absolute positioning without a positioned ancestor and can overlap the navbar.
- [ ] **Data model incomplete for commerce.** No product slug, SKU, sizes/colors, inventory, currency, `updatedAt`, order line items, address, or payment reference.
- [ ] **No DB indexes** for the common filters: product status/category/featured/createdAt and order user/createdAt.

### Medium

- [ ] **Broad revalidation.** `revalidatePath("/", "layout")` runs after every mutation, invalidating the whole app.
- [ ] **Unhandled action errors.** `idSchema.parse` and Prisma errors (for example deleting a missing ID) surface as 500s instead of form errors or 404s.
- [ ] **Duplicated action code.** `app/actions.ts` is 259 lines with repeated admin checks, validation, revalidation, and redirects.
- [ ] **Form value reset after server validation.** `EditForm.tsx` uses `defaultValue={data.*}` instead of `fields.*.initialValue`; keyed fields can reset to stale DB values after a failed submit.
- [ ] **Missing error/404 pages.** No `error.tsx`, `not-found.tsx`, or `global-error.tsx`.
- [ ] **No tests or CI.** No unit, integration, or E2E tests and no GitHub Actions workflow.
- [x] **No `format` scripts** despite Prettier being installed.
- [x] **TypeScript 2017 target and `allowJs: true`** are unnecessary for this codebase.
- [x] **Typo in filename** `lib/uplaodthing.ts` should be `lib/uploadthing.ts`.
- [x] **Unused dependency** `cn` (the package, not the local `cn()` helper).
- [x] **Copy and layout bugs:** delete-banner page says “Delete Product”; `md:gp-8` typo in `app/dashboard/page.tsx`; banner table image alt says “Product Image”.
- [ ] **Dashboard stats are inefficient and hardcoded.** All orders are loaded to compute sums; “Based on 100 Charges” is static.
- [ ] **No pagination** for dashboard products, orders, or the catalog.
- [x] **`AGENTS.md` and `MIGRATION.md` are untracked.**

### Low / polish

- [ ] **Accessibility:** labels lack `htmlFor`/`id`; errors lack `role="alert"` and `aria-describedby`; icon-only buttons lack accessible names; gallery thumbnails are clickable `<div>`s; multiple `<h1>`s; generic alt text; low-contrast gray text.
- [ ] **SEO:** root metadata says “Create Next App”; no per-page metadata, canonical URLs, sitemap, robots, manifest, OG images, or JSON-LD.
- [ ] **UX polish:** no toasts, no optimistic cart feedback, no empty states in dashboard tables, no search/sort/filter, no quantity controls, no size picker, no related products, no breadcrumbs.
- [ ] **Fake rating:** product page always renders 5 stars without rating data.
- [ ] **Performance:** `images.unoptimized: true`; no `sizes`/`priority`; large local assets; UploadThing SSR plugin and CSS loaded on every route; anonymous Redis round-trip per request.
- [ ] **Dark mode tokens exist but there is no toggle.**
- [x] **Unused assets** `public/vercel.svg` and `public/next.svg`.
- [ ] **Category grid** omits Kids while the nav includes it.
- [ ] **Hero has no fallback** when there are zero banners (empty carousel with controls).
- [ ] **UploadThing dropzone only appears when all images are removed**; cannot append more images to an existing product.
- [ ] **Duplicate TypeScript types** in components instead of Prisma-derived types; several `as` casts.
- [ ] **No observability** (Sentry/OTel) or structured logging.

---

## Phase 0 — Guardrails and hygiene

**Goal:** Make the repo safe to change and establish a reliable verification loop. No user-facing behavior changes.

**Depends on:** none.

### Tasks

- [x] Fix the 3 lint warnings (`Skeleton` in product page, `User2` in banner page, `UserIcon` in products page).
- [x] Add scripts: `format`, `format:check`, `test` (placeholder until Phase 8), `check` (`lint && typecheck`).
- [x] Add `.node-version` (or `.nvmrc`) matching `engines.node`.
- [x] Update `tsconfig.json`: target `ES2022`, remove `allowJs`.
- [x] Rename `lib/uplaodthing.ts` to `lib/uploadthing.ts` and update imports.
- [x] Remove the unused `cn` npm dependency.
- [x] Remove unused `public/vercel.svg` and `public/next.svg`.
- [x] Fix `md:gp-8` in `app/dashboard/page.tsx`, the delete-banner button copy, and banner image alt text.
- [x] Add `import "server-only"` to `lib/db.ts` and `lib/redis.ts`.
- [x] Add a Zod env module (`lib/env.ts`) validating all server env vars at startup; replace `!` assertions.
- [x] Add `.github/workflows/ci.yml`: pnpm install with cache, `lint`, `typecheck`, `format:check`, `build`.
- [x] Decide whether to commit `AGENTS.md` and `MIGRATION.md` (committed; `AGENTS.md` is Prettier-ignored because `next dev` regenerates it).
- [x] Add `.prettierignore` (generated Prisma client, `.next`, lockfile).

### Acceptance criteria

- `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, and `pnpm build` pass locally.
- CI runs on pull requests and is green.
- Missing env vars produce a clear, actionable error before the app starts.
- No unused dependencies or lint warnings.

---

## Phase 1a — Replace Kinde with Better Auth

**Goal:** Own authentication end to end: users, sessions and roles live in our Postgres, with no hosted auth vendor. Admin access comes from a `role` column instead of an env-var email.

**Depends on:** Phase 0. **Blocks:** the rest of Phase 1 (`requireAdmin()`), Phase 3 (checkout user).

**Decisions:** Better Auth 1.7 (self-hosted library). Email + password with email verification and password reset. Database sessions. Role stored as a server-only `user.additionalFields.role` (`customer` | `admin`, `input: false`), not the admin plugin: we don't need ban or impersonation. Verification and reset emails are sent with Resend when `RESEND_API_KEY`/`EMAIL_FROM` are set; otherwise logged to the console in development and skipped (with an error log) in production, so tokens never reach production logs. Auth rate limiting uses Better Auth's built-in limiter with `storage: "database"`. Google/GitHub sign-in is deferred.

### Tasks

- [x] Install `better-auth` (+ `resend`); remove `@kinde-oss/kinde-auth-nextjs`.
- [x] Schema: reshape `User` to Better Auth's model (`name`, unique `email`, `emailVerified`, `image`, `updatedAt`, `role`), add `Session`, `Account`, `Verification`, `RateLimit` (generate with `npx auth@latest generate`, then hand-merge). Rename the `Order.User` relation to `user`. One Prisma migration that maps existing columns (`firstName`+`lastName` → `name`, `profileImage` → `image`) and handles legacy Kinde users (see open question).
- [x] `lib/auth.ts`: the `betterAuth()` instance (Prisma adapter, email/password, verification, reset, rate-limit rules for sign-in/sign-up/reset, `nextCookies()` last).
- [x] `lib/session.ts` (server-only, wrapped in React `cache`): `getCurrentUser()`, `requireUser()`, `requireAdmin()`. Both `require*` helpers fail closed.
- [x] `lib/auth-client.ts`: `createAuthClient` from `better-auth/react`.
- [x] `lib/email.ts`: `sendEmail()` (Resend, or the console in dev) plus verification and reset templates.
- [x] Route handler `app/api/auth/[...all]/route.ts`; delete `app/api/auth/[kindeAuth]` and `app/api/auth/creation`.
- [x] Pages under `app/(auth)/`: `sign-in`, `sign-up`, `forgot-password`, `reset-password`, `verify-email` (the "check your inbox" screen). Client forms with Zod validation, accessible labels and errors.
- [x] Replace every Kinde call: `app/actions.ts` (admin actions → `requireAdmin()`, cart actions → `requireUser()`), `app/dashboard/layout.tsx`, `app/(storefront)/bag/page.tsx`, `app/api/uploadthing/core.ts`, `components/storefront/Navbar.tsx` (also skip the Redis lookup when signed out), `components/storefront/UserDropdown.tsx` (client `SignOutButton`).
- [x] `proxy.ts`: optimistic redirect to `/sign-in?next=…` for `/dashboard` and `/bag` using `getSessionCookie`; the real check stays in layouts/actions.
- [x] `scripts/make-admin.ts` + `pnpm admin:promote <email>` to grant the admin role.
- [x] Env: drop `KINDE_*` and `ADMIN_USER_DASHBOARD`; add `BETTER_AUTH_SECRET` (≥32 chars), `BETTER_AUTH_URL`, `RESEND_API_KEY` and `EMAIL_FROM` (required in production only). Update `lib/env.ts`, `.env.example`, the CI workflow, and README.

### Acceptance criteria

- Sign up → verification link → signed in; sign out; sign in; forgot/reset password all work locally.
- A signed-in non-admin is redirected away from `/dashboard`, and admin server actions/uploads reject them.
- `pnpm admin:promote` grants dashboard access; there is no email-based admin check left in the code.
- Repeated failed sign-ins are rate limited.
- No `kinde` references remain; lint, typecheck, format and build pass.

---

## Phase 1 — Security and correctness

**Goal:** Fix bugs that expose data, break the store, or leave the admin surface weak.

**Depends on:** Phase 0.

### Tasks

- [x] ~~Create `lib/auth.ts` with `getCurrentUser()` and `requireAdmin()`~~ → done in Phase 1a (`lib/session.ts`, role-based).
- [x] Replace every inline admin check (`app/actions.ts`, `app/dashboard/layout.tsx`, `app/api/uploadthing/core.ts`).
- [x] Filter product reads by `status: published` on the product detail page; return `notFound()` for other statuses.
- [x] Reject adding non-published products to the cart.
- [x] Standardize money as integer cents; add `lib/format.ts` with `formatCurrency(cents)` and use it everywhere.
- [x] Fix the admin price input to accept dollars and convert to cents (or clearly label the field as cents).
- [x] ~~Harden `app/api/auth/creation/route.ts`~~ → route is deleted in Phase 1a.
- [x] Add an image URL allowlist (UploadThing hosts only) to `productSchema` and `bannerSchema`.
- [x] Fix the bag empty-state positioning with flex centering.
- [x] Add security headers in `next.config.mjs` or `proxy.ts`: HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, frame protection; set `poweredByHeader: false`.
- [x] Add rate limiting with `@upstash/ratelimit` for cart mutations and admin writes.
- [x] Resolve the `effect` advisory (upgrade `uploadthing`, or add a pnpm override to `>=3.20.0`).
- [x] Handle Prisma `P2025` and Zod parse failures in actions with typed form errors or `notFound()` instead of 500s.
- [x] Add `error.tsx`, `global-error.tsx`, and `not-found.tsx` for storefront and dashboard.
- [x] Remove `console.log` from UploadThing handlers (removed; a structured logger is left for Phase 8 observability).

### Acceptance criteria

- A draft product returns 404 and cannot be added to the cart.
- A non-admin (or missing role) denies dashboard and mutation access.
- All prices render consistently as currency (for example `$129.99`).
- `pnpm audit --prod` reports no high/critical issues.
- Security headers are present on responses.
- Failed mutations render form errors, never unhandled 500s.

---

## Phase 2 — Data model foundations

**Goal:** Make the database capable of representing a real shoe store.

**Depends on:** Phase 1.

### Tasks

- [x] Add `Product.slug` (unique), `sku`, `updatedAt`, `currency`, and optional `compareAtPrice`.
- [x] Add product variants: `ProductVariant` with `size`, `color`, `stock`, and optional `sku`.
- [x] Add `OrderItem` with product/variant references, quantity, unit price, and line total.
- [x] Extend `Order` with `currency`, shipping address fields, payment reference, and an `OrderStatus` enum.
- [x] Add `User.role` (or rely on Kinde roles) and make `email` unique. (Done in Phase 1a.)
- [x] Add `Banner.isActive`, `sortOrder`, and optional `linkUrl`.
- [x] Add `@@index` entries for product status/category/featured/createdAt and order user/createdAt.
- [x] Rename the capitalized `User` relation field on `Order` to `user`. (Done in Phase 1a.)
- [x] Create a migration and apply it in development.
- [x] Expand `prisma/seed.ts` with realistic products, variants, banners, and users.
- [x] Update queries and forms to use the new fields; add slug-based product URLs with redirects from old IDs if needed.

### Acceptance criteria

- Migrations apply cleanly on a fresh database and on the existing dev database.
- Seed creates a browsable catalog with sizes and stock.
- Storefront and dashboard still build and render with the new schema.
- Common dashboard queries use indexes.

---

## Phase 3 — Commerce core

**Goal:** Complete the purchase flow from cart to order.

**Depends on:** Phase 2.

### Tasks

- [x] Add cart quantity increment/decrement and remove-line actions with stock validation.
- [x] Make cart writes atomic (Redis hash/Lua or a transaction) and add a TTL.
- [x] Store enough cart data to detect stale prices; revalidate against the DB at checkout.
- [x] Calculate subtotal, shipping, tax, and total in one shared server helper.
- [x] Add a checkout form: contact details, shipping address, and order review.
- [x] Create orders transactionally: validate stock, decrement inventory, create `Order` + `OrderItem`s, clear the cart.
- [x] Add an order confirmation page with a clear order number.
- [x] Add admin order detail and status transitions (pending → paid → fulfilled → cancelled).
- [x] Implement payment: Stripe test mode, or an explicitly labeled mock payment for demo purposes.
- [x] Add idempotency for checkout submission (double-click protection).
- [x] Add rate limiting to checkout.

### Acceptance criteria

- A signed-in user can add items, change quantities, check out, and see a confirmation.
- The order appears in the dashboard with line items and the correct total.
- Stock cannot go negative under concurrent checkout.
- Cart is cleared only after a successful order.
- Cancelling an unpaid order restores stock.

---

## Phase 4 — Storefront UX

**Goal:** Make the store pleasant and usable on mobile and desktop.

**Depends on:** Phase 2 (variants), can run alongside Phase 3.

### Tasks

- [x] Add a mobile navigation drawer with all categories, account, and bag.
- [x] Add product search, sort (newest, price), and category filters.
- [x] Add pagination or infinite scroll to the catalog.
- [x] Add size and color selection, quantity picker, and stock feedback on product pages. (Each product has one colour, so it is shown, not picked.)
- [x] Add breadcrumbs, category links, and related products by category.
- [x] Replace the fake 5-star rating with real review data or remove it. (Removed.)
- [x] Add a global toast system for add-to-cart and errors.
- [x] Add empty states for featured products, catalog, and bag.
- [x] Add homepage fallbacks when there are no banners or featured products.
- [x] Add Kids to the category grid.
- [x] Add image `alt` text from product names and `sizes`/`priority` where appropriate.
- [x] Add a skip link, focus states, and keyboard support for gallery thumbnails.
- [x] Make dashboard tables responsive (cards on small screens) if not handled in Phase 5. **Done in Phase 5:** less important columns hide on small screens.
- [x] Decide whether to implement a dark-mode toggle or remove unused dark tokens. (No toggle; tokens kept, see open decision 6.)

### Acceptance criteria

- The storefront is fully usable at 375 px width.
- Search, sort, filter, and pagination work without full-page reloads.
- A product cannot be added without selecting an available size when variants exist.
- All interactive elements are reachable and operable by keyboard.
- Every list has a designed empty and loading state.

---

## Phase 5 — Admin UX

**Goal:** Make the dashboard efficient for day-to-day store management.

**Depends on:** Phase 3 for orders.

### Tasks

- [x] Add search, sort, and pagination to the products, banners, and orders tables.
- [x] Add status badges and consistent date/currency formatting.
- [x] Add toast feedback for create, edit, delete, and order updates.
- [x] Add confirm dialogs instead of dedicated delete pages, or keep pages but add existence checks. (Kept the pages; they already 404 for missing records.)
- [x] Add image management: append uploads, reorder, delete, and cleanup from UploadThing. (Photos uploaded but never saved are not cleaned up yet.)
- [x] Add an order detail view with customer, items, totals, and status actions. (Built in Phase 3.)
- [x] Replace in-memory dashboard stats with `aggregate`/`count` queries.
- [x] Remove the hardcoded “Based on 100 Charges” copy.
- [x] Add empty states to every table.
- [x] Add `loading.tsx` and `Suspense` boundaries for dashboard routes.
- [x] Associate every label with its input and surface field errors accessibly.

### Acceptance criteria

- The admin can find, edit, and delete a product without scanning the full table.
- Order status can be changed from the dashboard.
- Dashboard initial load does not fetch all orders to compute totals.
- Every mutation gives visible success/error feedback.

---

## Phase 6 — Performance and caching

**Goal:** Improve Core Web Vitals and reduce database/Redis work.

**Depends on:** Phases 2–4.

### Tasks

- [x] Enable Next image optimization; configure `formats` and allowed qualities; keep the UploadThing remote allowlist.
- [x] Add `sizes` to all responsive images and `priority` to the hero/LCP image. (`priority` is deprecated in Next 16: the LCP image uses `loading="eager"` + `fetchPriority="high"`.)
- [x] Convert large local JPEGs to WebP/AVIF where appropriate. (Category tiles to WebP, 1.0 MB → 0.5 MB; seed photos are served as AVIF by the optimizer.)
- [x] Lazy-load dashboard-only client code (UploadThing dropzone, Recharts).
- [x] Move the UploadThing SSR plugin and CSS out of the root layout if possible. (Plugin moved to the dashboard layout. The CSS import stays: it only adds the dropzone classes to the one Tailwind build.)
- [x] Skip the Redis cart lookup for signed-out visitors in `Navbar` (done in Phase 1a).
- [x] Add `Suspense` boundaries around dashboard stats, recent sales, hero, and featured products. (Hero and featured products are cached into the static shell instead; the navbar session parts stream behind Suspense.)
- [x] Use `select` projections and `aggregate`/`count` instead of loading full rows. (Done in Phase 5.)
- [x] Add pagination at the query level. (Done in Phases 4–5.)
- [x] Replace broad `revalidatePath("/", "layout")` with targeted paths or cache tags.
- [x] Evaluate Next 16 `cacheComponents` + `use cache` + `cacheTag`/`revalidateTag` for the storefront; keep dashboard and session-dependent routes dynamic. **Adopted.**
- [x] Add `optimizePackageImports` for icon/chart packages where useful. (`lucide-react` and `recharts` are already in Next's default list; nothing to add.)
- [x] Measure before/after with Lighthouse and Next build output.

### Acceptance criteria

- Storefront LCP and CLS meet a reasonable target (for example LCP < 2.5 s on a mid-tier mobile profile).
- Stored images are served in a modern format at the right size.
- Dashboard stats use database aggregates, not full-table reads.
- Catalog and dashboard lists are paginated.
- No signed-out request performs a Redis cart lookup.

---

## Phase 7 — SEO and accessibility

**Goal:** Make the store discoverable and usable by everyone.

**Depends on:** Phase 4 for page structure.

### Tasks

- [x] Set `metadataBase`, a title template, description, Open Graph, and Twitter metadata in the root layout.
- [x] Add `generateMetadata` for product and category pages (title, description, canonical, OG image).
- [x] Add `sitemap.ts`, `robots.ts`, and `manifest.ts`.
- [x] Add JSON-LD `Product`/`Offer` and `BreadcrumbList` structured data.
- [x] Fix heading hierarchy: one `<h1>` per page; card titles become `<h3>`. Home gets a visually hidden `<h1>`; card titles are `<h3>` (`<h2>` on the catalog, where they sit directly under the page `<h1>`).
- [x] Associate labels and inputs; add `aria-invalid`, `aria-describedby`, and `role="alert"` for errors. Done for admin forms in Phase 5; auth and checkout forms verified.
- [x] Give every icon-only button an accessible name.
- [x] Convert gallery thumbnails to buttons and add arrow-key support. Done in Phase 4.
- [x] Add visible focus styles and a skip link. Skip link added in Phase 4.
- [x] Audit color contrast and fix low-contrast text. Price badge, struck-through price, avatar initials.
- [x] Respect `prefers-reduced-motion` for carousels and transitions. Global CSS rule; hover zooms are `motion-safe`.
- [x] Ensure the admin area is `noindex`.

### Acceptance criteria

- Every page has a unique title and description.
- `sitemap.xml`, `robots.txt`, and the manifest are served correctly.
- axe DevTools reports no serious/critical issues on the main routes.
- All primary flows are completable with the keyboard alone.
- Product pages expose valid structured data.

---

## Phase 8 — Quality and operations

**Goal:** Keep the app healthy after launch.

**Depends on:** all previous phases.

### Tasks

- [ ] Add Vitest for pure logic: schemas, currency formatting, cart totals, order state transitions.
- [ ] Add React Testing Library tests for critical forms and components.
- [ ] Add Playwright E2E tests: browse → product → add to cart → checkout; admin login → create/edit/delete product; admin order update.
- [ ] Run lint, typecheck, tests, and build in CI.
- [ ] Add Sentry or OpenTelemetry for error and performance monitoring.
- [ ] Add structured server logging with request/action context; never log secrets or full PII.
- [ ] Add Dependabot or Renovate for dependency updates.
- [ ] Add a database backup/restore runbook and document the migration strategy for production.
- [ ] Add a health check route.
- [ ] Document preview/production environment setup in the README.
- [ ] Run a final `pnpm audit` and record the result.

### Acceptance criteria

- CI blocks merges when lint, types, tests, or build fail.
- Critical flows are covered by E2E tests.
- Errors in production are visible in a monitoring tool.
- Backup and migration procedures are documented and tested.
- No high/critical vulnerabilities remain.

---

## Phase status

| Phase                      | Status      | Started    | Completed  | Notes                                                                         |
| -------------------------- | ----------- | ---------- | ---------- | ----------------------------------------------------------------------------- |
| 0 — Guardrails             | Done        | 2026-12-06 | 2026-12-06 | CI added; first green run pending on PR                                       |
| 1a — Better Auth           | Done        | 2026-12-06 | 2026-12-06 | Verified in the browser; also fixed Base UI dropdown crash                    |
| 1 — Security & correctness | Done        | 2026-12-06 | 2026-12-06 | Prices migrated to cents on Neon; admin forms not browser-tested              |
| 2 — Data model             | Done        | 2026-12-06 | 2026-12-06 | Applied to Neon; product create not browser-tested (needs an upload)          |
| 3 — Commerce core          | Done        | 2026-12-06 | 2026-12-06 | Mock payment; verified on a throwaway DB                                      |
| 4 — Storefront UX          | Done        | 2026-12-06 | 2026-12-06 | Dashboard tables done in Phase 5                                              |
| 5 — Admin UX               | Done        | 2026-12-06 | 2026-12-06 | Delete pages kept; orphan uploads not cleaned                                 |
| 6 — Performance & caching  | Done        | 2026-12-06 | 2026-12-06 | Cache Components adopted; no Lighthouse run (local Performance API instead)   |
| 7 — SEO & accessibility    | Done        | 2026-12-06 | 2026-12-06 | axe clean on main routes; keyboard checked on key flows, no screen-reader run |
| 8 — Quality & operations   | Not started |            |            |                                                                               |

---

## Open decisions

1. **Commerce scope:** real payments (Stripe test mode) or a mock/demo order flow? **Decided 2026-12-06:** clearly labelled mock payment (orders are created as paid); flat $9.99 shipping, free from $150; no tax (`lib/pricing.ts`).
2. **Admin access:** Kinde roles/permissions or a hardened `ADMIN_USER_DASHBOARD` email list? **Decided 2026-12-06:** drop Kinde, self-host Better Auth, role column in our DB (Phase 1a).
3. **Schema scope:** are product variants, inventory, and order line items in scope? They are required for Phases 2–3. **Done in Phase 2.**
4. **Currency:** USD only, or configurable currency/locale?
5. **Caching:** adopt Next 16 `cacheComponents`, or stay with `revalidatePath` and targeted ISR? **Decided 2026-12-06:** adopt Cache Components (`"use cache"` + `cacheTag`, `updateTag` on mutations, `partialPrefetching`).
6. **Dark mode:** implement a toggle or remove the unused dark tokens? **Decided 2026-12-06:** no toggle for now; the shadcn dark tokens stay so one can be added later.
7. **Reviews:** build real reviews in this plan, or remove the rating UI for now? **Decided 2026-12-06:** fake stars removed; real reviews are out of scope.

---

## Progress log

| Date       | Phase | Work                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-25 | Audit | Initial static review, lint, typecheck, audit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 3 lint warnings, 1 high advisory, no tests/CI                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-12-06 | 0     | Re-audit, dependency patches, hygiene, env validation, CI, Prettier                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Audit had grown to 13 advisories (1 critical: cross-spawn; high: effect; moderate: next 16.4.4). Patched via next 16.4.5 + pnpm overrides; `pnpm audit --prod` clean, 2 moderate dev-only (minimatch). lint/typecheck/format/build pass                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-12-06 | 1a    | Replaced Kinde with Better Auth; migration applied to Neon (baselined `0_init`, dropped Kinde test users); fixed dropdown `MenuGroupContext` crash from the Base UI migration                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Build passes. Browser-tested: proxy redirect, sign-up validation, unverified sign-in blocked, email verification, customer denied `/dashboard`, `role` not settable via API, `admin:promote`, sign-out, forgot/reset password, `next` redirect, `//` open-redirect blocked, sign-in rate limit (429 after 5)                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-12-06 | 1     | Draft/archived hidden; prices in cents (`formatCurrency`, migration `20261206150000_product_price_cents` applied); security headers; error/404/global-error pages; safe id parsing + P2025 → 404; delete-page existence checks; UploadThing URL allowlist; upload logs removed; Upstash rate limits (30/min) on cart and admin writes; bag empty state centred                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | lint/typecheck/build pass. Checked: headers on `/`, prices render `$210.00`, draft product 404s and leaves the catalog, unknown product/route show 404 page, allowlist rejects non-UploadThing/`http:` URLs and all 22 stored URLs pass. Admin forms and rate-limit responses not exercised in the browser                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-12-06 | 2     | Product slug/SKU/compare-at/currency/updatedAt; `ProductVariant` (size, stock); `OrderItem`; `OrderStatus` enum + shipping/payment fields on `Order`; banner link/active/sort; indexes. Hand-edited migration backfills slugs and converts status in place. `/product/<slug>` with 308 from old id URLs. Admin sizes/stock editor, SKU, compare-at; banner link/order/active toggle. Idempotent seed (users/orders only with `SEED_USER_PASSWORD`)                                                                                                                                                                                                                                                                                                                                                                                                                                           | Migration tested on a throwaway Postgres with legacy rows (duplicate names, unknown status) and from empty; no drift. Seed run twice on a fresh DB: 4 products, 37 sizes, 7 orders, no duplicates. Applied + seeded (sizes only) on Neon. Browser: seeded admin sign-in, edit product (compare-at validation, size removed, stock change, variant rows kept), struck-through price, hidden banner leaves the hero, dashboard/orders render. Not done: product create in the browser; index usage not measured (tables too small)                                                                                                                                                                                                                |
| 2026-12-06 | 3     | Size picker; bag in Redis hashes per variant, all writes via one Lua script (atomic, 30-day TTL, capped at stock and 10/line); quantity steppers; price-at-add snapshot to flag changes; `lib/pricing.ts` totals; checkout form (contact, address, demo payment); order placed in one transaction with conditional stock decrements, cart cleared after commit; idempotency key per checkout view; 5/min checkout limit; confirmation page `SC-000123`; admin order detail with guarded status transitions, cancel restores stock; revenue counts paid/fulfilled only. Migration `20261206190000_checkout_fields` applied to Neon                                                                                                                                                                                                                                                            | On a throwaway DB in the browser: add-to-bag capped at stock, price change flagged in bag and blocks the first checkout submit (address kept), double `requestSubmit` created one order, stock 2 → 0, bag emptied, confirmation shown, other users get 404, admin cancel set stock back to 2. Script: 10 concurrent decrements on stock 3 → 3 succeed, stock 0. Found and fixed: React form reset after actions wiped the chosen size and the checkout address. Not done: customer order history page; seeded pending orders never took stock, so cancelling them adds stock                                                                                                                                                                    |
| 2026-12-06 | 4     | Mobile drawer nav; catalog search (name/description), sort (newest, price) and category chips via `next/form` GET, 9 per page with pagination; breadcrumbs, colour, related products by category; quantity picker on add-to-bag; sonner toasts; empty states (featured, catalog, bag) and loading skeletons (catalog, bag); hero fallback with no banners; Kids tile; alt text, `sizes`, `priority`; skip link, `aria-current`, gallery thumbnails as buttons with arrow keys; fake stars removed                                                                                                                                                                                                                                                                                                                                                                                            | lint/typecheck/build pass. Browser on Neon: search + sort + chip keep params with no full reload, empty result state, pagination (tested with page size 2), 375 px no horizontal overflow, drawer opens and closes on navigation, gallery click and arrow keys, skip link visible on Tab. On a throwaway DB signed in: quantity 2 added with toast, badge 2, size and quantity kept, over-stock add refused with a message. Not done: axe audit (Phase 7), dashboard tables (Phase 5)                                                                                                                                                                                                                                                           |
| 2026-12-06 | 5     | Search, status filter, sort and pagination (10/page) on products, orders and banners via URL params; status badges and `formatDate`; table empty states; columns hide on small screens; mutations redirect with an allow-listed `?notice=` shown as a toast (product/banner create, edit, delete, banner show/hide, order status, including a "changed by someone else" error); stats via `count`/`aggregate`, chart summed per day in SQL with empty days filled; Suspense skeletons on the overview and a dashboard `loading.tsx`; create and edit merged into one `ProductForm` with labels tied to inputs, `aria-invalid`/`aria-describedby` and hints; image manager (append uploads, move earlier/later, remove, max 10, no duplicates); removed images deleted from UploadThing after commit with `after()` unless still in use; seed orders now have subtotal/shipping/contact email | lint/typecheck/build pass. Browser on a throwaway DB as admin: overview totals ($900 from 4 paid/fulfilled orders) and 7-day chart; orders filtered by status and found by `SC-000002`; marking an order fulfilled shows a toast and clears the param; products search + sort + archived empty state; name error is linked to the input; reordering photos changed the cover and saved with a toast; banner hide toast; delete with toast; at 375 px no sideways scroll. Not done: UploadThing deletion not exercised (seed images are local files), uploads never saved stay in UploadThing                                                                                                                                                    |
| 2026-12-06 | 6     | Image optimizer on (AVIF/WebP, `qualities: [75]`, 30-day TTL); deprecated `priority` replaced; category tiles converted to WebP; Recharts and the UploadThing dropzone lazy-loaded with `next/dynamic`; UploadThing SSR plugin moved to the dashboard layout; Cache Components + Partial Prefetching: cached, tagged catalog/product/banner queries, `generateStaticParams` for categories and products (placeholder when the catalog is empty), navbar session and bag count behind Suspense, cached footer, loading boundaries for checkout and auth pages, dashboard layout `instant = false` (blocking admin gate); `revalidatePath("/", "layout")` replaced with `updateTag` (`products`, `banners`, `product:<id>` on stock changes) and `refresh()` for the bag                                                                                                                       | Production build, local, warm, measured with the Performance API (no Lighthouse). Before → after: TTFB home 65 → 6 ms, catalog 492 → 13 ms, product 78 → 5 ms; LCP catalog 884 → 380 ms, product 460 → 60 ms; every image was the 1728 px original (up to 19× its display size), now AVIF at display size; CLS ≤ 0.001; JS unchanged (~870 KB raw / 279 KB gzip, mostly the framework). Storefront routes went from all dynamic (ƒ) to partial prerender (◐). On a production build against a throwaway DB: bag badge updates after add, checkout and cancel change "Only N left" on the product page, admin price edit shows at once in the catalog and product page, hidden banner leaves the homepage. Build also passes against an empty DB |
| 2026-12-06 | 7     | Site metadata (`metadataBase`, title template, Open Graph, Twitter) from `lib/site.ts`; per-page titles, including every admin page; `generateMetadata` with canonical and OG image for product and category pages; Product/Offer and BreadcrumbList JSON-LD; `sitemap.ts`, `robots.ts`, `manifest.ts`; admin `noindex`; 404 title; one `<h1>` per page; carousel, size radio, account menu, bag remove and banner toggle names; contrast fixes; inline links underlined; `prefers-reduced-motion`. Also fixed a Phase 6 regression: the session read now calls `connection()` first, because Better Auth uses crypto and the clock, which Cache Components refused while prerendering signed-in pages                                                                                                                                                                                       | typecheck/lint/format/build pass. axe-core 4.14 (WCAG 2.1 AA + best practice) reports 0 violations on home, catalog, product, sign-up (with errors shown), bag, checkout (with errors shown), dashboard, orders, products, banners and both create forms (signed-in pages on a throwaway DB). sitemap.xml, robots.txt and the manifest served; product JSON-LD parses with price, currency and availability; skip link is the first Tab stop. Not done: screen-reader run, Rich Results Test (needs a public URL); missing pages stream with status 200 plus `noindex` in dev                                                                                                                                                                   |
