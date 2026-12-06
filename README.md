# ShoeCom

A full-stack shoe e-commerce application with a public storefront for shoppers and a private admin dashboard for the store owner.

## What is ShoeCom?

ShoeCom is an online shoe store built as a single web application. It has two sides:

- **Storefront** — the part shoppers see. Customers can browse the catalog, filter shoes by category (Men, Women, Kids, or All), open a product page with photos and a description, and add items to their shopping bag.
- **Admin dashboard** — the part the store owner sees. After signing in, the owner can add, edit, and delete products, manage homepage banners, and track store performance (total revenue, sales, products, and users, plus a 7-day revenue chart and recent sales).

## Features

### For shoppers

- Home page with hero banner, category shortcuts, and featured products
- Product catalog filtered by category (`all`, `men`, `women`, `kids`)
- Product detail pages with an image gallery and description
- Shopping bag (cart) that remembers items for signed-in users
- Account sign-in/sign-up with a hosted login page

### For the store owner

- Dashboard overview with revenue, sales, product, and user counts
- 7-day revenue chart and recent sales list
- Full product management: create, edit, delete, set price/category/status, mark as featured
- Banner management for the homepage
- All dashboard routes are protected — only the admin email can access them

## Tech stack

| Technology                                                                       | Role                                                                                           |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [Next.js 16](https://nextjs.org/) (App Router, webpack)                          | Web framework: pages, server components, server actions, API routes                            |
| React 19 + TypeScript 5.9                                                        | UI and type-safe code                                                                          |
| [Prisma 7](https://www.prisma.io/) + PostgreSQL                                  | Database ORM (driver adapter, generated client in `lib/generated/prisma`)                      |
| [Upstash Redis](https://upstash.com/)                                            | Fast serverless cache used to store each user's shopping bag                                   |
| [Kinde](https://kinde.com/)                                                      | Authentication (login, sign-up, user sessions)                                                 |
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
│   └── bag/               # Shopping bag
├── dashboard/             # Admin area (protected by admin email)
│   ├── page.tsx           # Stats, revenue chart, recent sales
│   ├── products/          # Product create/edit/delete
│   ├── banner/            # Banner create/delete
│   └── orders/
├── api/                   # Route handlers (Kinde auth, UploadThing)
└── actions.ts             # Server actions (mutations, cart logic)

components/                # Reusable UI
├── ui/                    # shadcn/ui primitives
├── storefront/            # Navbar, Hero, ProductCard, ...
└── dashboard/             # Chart, DashboardNavigation, EditForm, ...

lib/                       # Server + shared helpers
├── db.ts                  # Prisma client
├── redis.ts               # Upstash client (cart storage)
├── schemas.ts             # Zod schemas
├── types.ts               # Shared types
├── uploadthing.ts         # UploadThing client helpers
└── utils.ts               # cn() and small utilities
```

### How the pieces work together

- **Pages are React Server Components** that query the database directly with Prisma, so most data is fetched and rendered on the server for speed and simplicity.
- **Mutations** (create/edit/delete products and banners, add/remove cart items) are handled by Server Actions in `app/actions.ts`, which validate input with Zod before writing to the database.
- **Admin access control** is enforced in the dashboard layout and in every server action: if the signed-in user's email doesn't match the `ADMIN_USER_DASHBOARD` env variable, they're redirected home.
- **The shopping bag** is stored per-user in Upstash Redis under the key `cart-<userId>`, keeping carts fast and separate from the main database.

### Data model

The Prisma schema defines four models:

- **User** — shopper accounts synced from Kinde on first login
- **Product** — name, description, price (in cents), images, category (`men`/`women`/`kids`), status (`draft`/`published`/`archived`), and a `isFeatured` flag
- **Banner** — homepage banner title + image
- **Order** — amount (in cents), status, and an optional link to a user

## Getting started

### Prerequisites

- Node.js 24+ and [pnpm](https://pnpm.io/) 12 (the exact version is pinned in `package.json` via `packageManager`, so `corepack enable` is enough)
- A PostgreSQL database (local or hosted)
- Accounts/keys for: [Kinde](https://kinde.com/), [Upstash Redis](https://upstash.com/), and [UploadThing](https://uploadthing.com/)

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

4. Start the development server:

   ```bash
   pnpm dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable                         | Purpose                                                 |
| -------------------------------- | ------------------------------------------------------- |
| `DATABASE_URL`                   | PostgreSQL connection string for Prisma                 |
| `KINDE_CLIENT_ID`                | Kinde application client ID                             |
| `KINDE_CLIENT_SECRET`            | Kinde application client secret                         |
| `KINDE_ISSUER_URL`               | Kinde issuer/tenant URL                                 |
| `KINDE_SITE_URL`                 | Public site URL used by Kinde                           |
| `KINDE_POST_LOGIN_REDIRECT_URL`  | Where users land after login                            |
| `KINDE_POST_LOGOUT_REDIRECT_URL` | Where users land after logout                           |
| `UPSTASH_REDIS_REST_URL`         | Upstash Redis REST endpoint (cart storage)              |
| `UPSTASH_REDIS_REST_TOKEN`       | Upstash Redis REST token                                |
| `UPLOADTHING_TOKEN`              | UploadThing V7 API token (image uploads)                |
| `ADMIN_USER_DASHBOARD`           | Email of the user allowed to access the admin dashboard |

## Scripts

| Command            | Description                                                   |
| ------------------ | ------------------------------------------------------------- |
| `pnpm dev`         | Start the development server                                  |
| `pnpm build`       | Build the app for production                                  |
| `pnpm start`       | Run the production build                                      |
| `pnpm lint`        | Run ESLint                                                    |
| `pnpm typecheck`   | Type-check the project with `tsc --noEmit`                    |
| `pnpm db:migrate`  | Create/apply migrations in development (`prisma migrate dev`) |
| `pnpm db:seed`     | Run the seed script defined in `prisma.config.ts`             |
| `pnpm db:generate` | Regenerate the Prisma client into `lib/generated/prisma`      |
| `pnpm db:studio`   | Browse/edit the database visually                             |

> The repo is pinned to pnpm 12.4.1 (see `packageManager` in `package.json`). Use `pnpm install --frozen-lockfile` in CI and deployments so the committed `pnpm-lock.yaml` is authoritative.

## Deployment

The app is built to deploy easily on [Vercel](https://vercel.com/). Connect your repo, set the environment variables above, and Vercel will run the build automatically — it detects pnpm from `pnpm-lock.yaml` and the `packageManager` field, so no install-command override is needed. Remember to point your PostgreSQL, Kinde, Upstash, and UploadThing services to production credentials.

## Notes

### Why webpack instead of Turbopack

Next.js 16 makes Turbopack the default bundler, but the UploadThing packages currently fail to compile under it — Turbopack tries to parse their `.d.cts` type declaration files as CommonJS and aborts the build ([uploadthing#1242](https://github.com/pingdotgg/uploadthing/issues/1242)). Until that is fixed upstream, `dev` and `build` pass `--webpack` explicitly. Remove those flags once the issue is resolved.

### Prisma 7 notes

- `prisma.config.ts` is the source of truth for the schema path, migrations folder, seed command, and database URL. `.env` is loaded explicitly via `dotenv/config`.
- The client is generated to `lib/generated/prisma` (git-ignored) by the `postinstall` script — import it from `@/lib/generated/prisma/client`, not `@prisma/client`.
- `prisma migrate dev` / `db push` no longer generate the client, and seeds are never run automatically. Use `pnpm db:generate` and `pnpm db:seed`.
- `prisma/migrations/0_init` is the baseline for the existing database. On an environment that already has these tables, mark it as applied with `pnpm prisma migrate resolve --applied 0_init` — never run `migrate dev` against production.
- The project is ESM (`"type": "module"`), which Prisma 7 requires.
