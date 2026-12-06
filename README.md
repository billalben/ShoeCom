# ShoeCom

A full-stack shoe e-commerce application with a public storefront for shoppers and a private admin dashboard for the store owner.

## What is ShoeCom?

ShoeCom is an online shoe store built as a single web application. It has two sides:

- **Storefront** — the part shoppers see. Customers can browse the catalog, filter shoes by category (Men, Women, Kids, or All), open a product page with photos and a description, and add items to their shopping bag.
- **Admin dashboard** — the part the store owner sees. After signing in, the owner can add, edit, and delete products, manage homepage banners, and track store performance (total revenue, sales, products, and users, plus a 7-day revenue chart and recent sales).

## Features

### For shoppers

- Home page with hero banner, category shortcuts, and featured products
- Product catalog by category (`all`, `men`, `women`, `kids`) with search, sorting, and pagination
- Mobile navigation drawer, skip link, and keyboard-friendly image gallery
- Product detail pages with breadcrumbs, an image gallery, description, and related products
- Size and quantity picker with live stock, toast confirmations, and a shopping bag with quantity controls
- Checkout with contact and shipping details, a clearly labelled demo payment, and an order confirmation page
- Account sign-in/sign-up with a hosted login page
- Search-friendly pages: per-page titles and descriptions, Open Graph tags, product structured data (JSON-LD), `sitemap.xml`, `robots.txt` and a web manifest
- Accessibility checked with axe (WCAG 2.1 AA): labelled controls, one heading per page, sufficient contrast, and reduced motion when the OS asks for it

### For the store owner

- Dashboard overview with revenue, sales, product, and customer counts, a 7-day revenue chart, and recent sales
- Searchable, sortable, paginated tables for products, orders, and banners, with status filters
- Full product management: create, edit, delete, set price/category/status, sizes and stock, mark as featured
- Photo manager: upload more, reorder, set the cover, remove (removed files are deleted from UploadThing)
- Order detail with guarded status changes; banner management for the homepage
- Toast confirmation after every change
- All dashboard routes are protected — only the admin email can access them

## Tech stack

| Technology                                                                       | Role                                                                                           |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [Next.js 16](https://nextjs.org/) (App Router, webpack)                          | Web framework: pages, server components, server actions, API routes                            |
| React 19 + TypeScript 5.9                                                        | UI and type-safe code                                                                          |
| [Prisma 7](https://www.prisma.io/) + PostgreSQL                                  | Database ORM (driver adapter, generated client in `lib/generated/prisma`)                      |
| [Upstash Redis](https://upstash.com/)                                            | Fast serverless cache used to store each user's shopping bag                                   |
| [Better Auth](https://www.better-auth.com/)                                      | Self-hosted authentication: email + password, email verification, password reset, sessions     |
| [Resend](https://resend.com/)                                                    | Transactional email (verification and password-reset links) in production                      |
| [UploadThing](https://uploadthing.com/)                                          | Image uploads for products and banners                                                         |
| [Tailwind CSS 4](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) | Styling (CSS-first config in `app/globals.css`) and UI components (Base UI, `base-nova` style) |
| [Zod](https://zod.dev/) + [Conform](https://conform.guide/)                      | Form validation for product and banner forms                                                   |
| [Recharts](https://recharts.org/)                                                | Dashboard revenue chart                                                                        |

## Architecture

### App structure

```
app/                       # Routes only
├── (storefront)/          # Public shop: home, product list, product detail, bag
│   ├── page.tsx
│   ├── products/[name]/   # Catalog filtered by category
│   ├── product/[id]/      # Product detail page
│   ├── bag/               # Shopping bag
│   └── (auth)/            # sign-in, sign-up, forgot/reset password, verify-email
├── dashboard/             # Admin area (users with role = admin)
│   ├── page.tsx           # Stats, revenue chart, recent sales
│   ├── products/          # Product create/edit/delete
│   ├── banner/            # Banner create/delete
│   └── orders/
├── api/                   # Route handlers (Better Auth, UploadThing)
└── actions.ts             # Server actions (mutations, cart logic)

components/                # Reusable UI
├── ui/                    # shadcn/ui primitives
├── auth/                  # Auth forms and sign-out button
├── storefront/            # Navbar, Hero, ProductCard, ...
└── dashboard/             # Chart, DashboardNavigation, EditForm, ...

lib/                       # Server + shared helpers
├── auth.ts                # Better Auth server config
├── auth-client.ts         # Better Auth React client
├── session.ts             # getCurrentUser / requireUser / requireAdmin
├── email.ts               # Resend (console in dev) + email templates
├── env.ts                 # Zod-validated server environment
├── db.ts                  # Prisma client
├── redis.ts               # Upstash client (cart storage)
├── schemas.ts             # Zod schemas
├── types.ts               # Shared types
├── uploadthing.ts         # UploadThing client helpers
└── utils.ts               # cn() and small utilities
```

### How the pieces work together

- **Pages are React Server Components** that query the database directly with Prisma, so most data is fetched and rendered on the server for speed and simplicity.
- **Caching** uses Next 16 Cache Components (`cacheComponents` in `next.config.mjs`). Product and banner queries in `lib/catalog.ts` are cached with `"use cache"` and tagged (`lib/cache-tags.ts`), so the home, category and product pages ship as a prerendered shell; the parts that need the session (account menu, bag count) stream in behind `<Suspense>`. Admin edits expire the `products`/`banners` tags with `updateTag`, and checkout or a cancelled order expires only the affected `product:<id>` pages. The dashboard, bag and checkout render per request.
- **Images** go through the Next image optimizer (AVIF, then WebP) at the size each layout needs.
- **Mutations** (create/edit/delete products and banners, add/remove cart items) are handled by Server Actions in `app/actions.ts`, which validate input with Zod before writing to the database.
- **Authentication** is self-hosted with Better Auth: users, sessions and accounts live in Postgres, and `app/api/auth/[...all]` serves the auth endpoints. `proxy.ts` gives signed-out visitors a fast redirect to `/sign-in` for `/dashboard` and `/bag`; the real check happens on the server via `lib/session.ts`.
- **Admin access control** is role-based. `requireAdmin()` runs in the dashboard layout, in every admin server action and in the upload routes, and denies access unless `user.role` is `admin`. Grant it with `pnpm admin:promote <email>`.
- **The shopping bag** lives in Upstash Redis as two hashes per user (`cart:<userId>:qty` and `cart:<userId>:price`, keyed by size/variant). Every write runs one Lua script, so updates are atomic; bags expire after 30 idle days. Prices are always read from Postgres; the stored price only flags changes to the shopper (`lib/cart.ts`).
- **Checkout** (`app/checkout-actions.ts`) rechecks the bag, then in one transaction decrements stock with conditional updates (so concurrent orders can't oversell) and creates the order and its line items. Each checkout page view carries an idempotency key, so a double submit returns the same order. Payment is a mock: orders are created as paid. Totals come from `lib/pricing.ts` (flat $9.99 shipping, free from $150, no tax).
- **Orders** can be moved pending → paid → fulfilled, or cancelled, from the dashboard; cancelling returns the items to stock.

### Data model

The Prisma schema defines these models:

- **User** — accounts (name, unique email, `emailVerified`, `role`: `customer`/`admin`)
- **Session / Account / Verification / RateLimit** — Better Auth tables (password hashes live in `Account`)
- **Product** — unique `slug` (used in `/product/<slug>`), optional SKU, name, description, price and optional compare-at price (in cents), currency, images, category (`men`/`women`/`kids`), status (`draft`/`published`/`archived`), and an `isFeatured` flag
- **ProductVariant** — one size of a product with its stock (and optional colour and SKU)
- **Banner** — homepage banner title, image, optional link, `isActive` and `sortOrder`
- **Order** — total (in cents), currency, `OrderStatus` (`pending`/`paid`/`fulfilled`/`cancelled`), shipping address, payment reference, and an optional link to a user
- **OrderItem** — an order line with snapshots of the product name, size, quantity and prices

## Getting started

### Prerequisites

- Node.js 24+ and [pnpm](https://pnpm.io/) 12 (the exact version is pinned in `package.json` via `packageManager`, so `corepack enable` is enough)
- A PostgreSQL database (local or hosted)
- Accounts/keys for [Upstash Redis](https://upstash.com/) and [UploadThing](https://uploadthing.com/), plus [Resend](https://resend.com/) for production email

### Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy `.env.example` to `.env` and fill in your credentials:

   ```bash
   cp .env.example .env
   ```

3. Create the database tables (fresh database only — see the migration note below):

   ```bash
   pnpm db:migrate
   ```

   Optionally load a demo catalog (4 shoes with sizes and stock, 2 banners). Set `SEED_USER_PASSWORD` first to also get test admin/customer accounts and sample orders:

   ```bash
   pnpm db:seed
   ```

4. Start the development server:

   ```bash
   pnpm dev
   ```

5. Open [http://localhost:3000](http://localhost:3000), create an account, and click the verification link printed in the dev-server terminal.

6. Make yourself an admin:

   ```bash
   pnpm admin:promote you@example.com
   ```

### Environment variables

| Variable                   | Purpose                                                                                   |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `DATABASE_URL`             | PostgreSQL connection string for Prisma                                                   |
| `UPSTASH_REDIS_REST_URL`   | Upstash Redis REST endpoint (cart storage)                                                |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token                                                                  |
| `BETTER_AUTH_SECRET`       | Signing secret, at least 32 chars (`openssl rand -base64 32`)                             |
| `BETTER_AUTH_URL`          | Public base URL of the app, e.g. `http://localhost:3000`                                  |
| `UPLOADTHING_TOKEN`        | UploadThing V7 API token (image uploads)                                                  |
| `RESEND_API_KEY`           | Resend API key. Needed for real email; in development, links print to the console instead |
| `EMAIL_FROM`               | Sender, e.g. `ShoeCom <noreply@yourdomain.com>`. Needed with `RESEND_API_KEY`             |
| `SEED_USER_PASSWORD`       | Optional, seed only: creates test admin/customer accounts and sample orders               |

All server variables are validated at startup by `lib/env.ts`.

## Scripts

| Command                                 | Description                                                   |
| --------------------------------------- | ------------------------------------------------------------- |
| `pnpm dev`                              | Start the development server                                  |
| `pnpm build`                            | Build the app for production                                  |
| `pnpm start`                            | Run the production build                                      |
| `pnpm lint`                             | Run ESLint                                                    |
| `pnpm typecheck`                        | Type-check the project with `tsc --noEmit`                    |
| `pnpm db:migrate`                       | Create/apply migrations in development (`prisma migrate dev`) |
| `pnpm db:seed`                          | Seed the catalog (products with sizes, banners); idempotent   |
| `pnpm db:generate`                      | Regenerate the Prisma client into `lib/generated/prisma`      |
| `pnpm db:studio`                        | Browse/edit the database visually                             |
| `pnpm admin:promote <email> [--revoke]` | Grant or revoke the admin role                                |

> The repo is pinned to pnpm 12.4.1 (see `packageManager` in `package.json`). Use `pnpm install --frozen-lockfile` in CI and deployments so the committed `pnpm-lock.yaml` is authoritative.

## Deployment

The app is built to deploy easily on [Vercel](https://vercel.com/). Connect your repo, set the environment variables above, and Vercel will run the build automatically — it detects pnpm from `pnpm-lock.yaml` and the `packageManager` field, so no install-command override is needed. Remember to point your PostgreSQL, Upstash, UploadThing and Resend services to production credentials, set `BETTER_AUTH_URL` to the production URL (it is also the base for canonical links, the sitemap and Open Graph URLs), and generate a fresh `BETTER_AUTH_SECRET`.

## Notes

### Why webpack instead of Turbopack

Next.js 16 makes Turbopack the default bundler, but the UploadThing packages currently fail to compile under it — Turbopack tries to parse their `.d.cts` type declaration files as CommonJS and aborts the build ([uploadthing#1242](https://github.com/pingdotgg/uploadthing/issues/1242)). Until that is fixed upstream, `dev` and `build` pass `--webpack` explicitly. Remove those flags once the issue is resolved.

### Prisma 7 notes

- `prisma.config.ts` is the source of truth for the schema path, migrations folder, seed command, and database URL. `.env` is loaded explicitly via `dotenv/config`.
- The client is generated to `lib/generated/prisma` (git-ignored) by the `postinstall` script — import it from `@/lib/generated/prisma/client`, not `@prisma/client`.
- `prisma migrate dev` / `db push` no longer generate the client, and seeds are never run automatically. Use `pnpm db:generate` and `pnpm db:seed`.
- `prisma/migrations/0_init` is the baseline for the existing database. On an environment that already has these tables, mark it as applied with `pnpm prisma migrate resolve --applied 0_init` — never run `migrate dev` against production.
- The project is ESM (`"type": "module"`), which Prisma 7 requires.
