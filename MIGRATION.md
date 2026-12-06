# ShoeCom — Major Upgrade & Refactor Plan

> Repo: `shoe-billal-nextjs`
> Purpose: upgrade the whole stack (Next.js, React, Tailwind, shadcn/Radix → shadcn/Base UI), switch npm → pnpm, and clean up the codebase — **one small, reversible phase at a time**.
>
> This file is a plan only. No application files have been changed.

---

## 1. Current state (audited)

| Area            | Current                                 | Notes                                                          |
| --------------- | --------------------------------------- | -------------------------------------------------------------- |
| Next.js         | `14.2.5`                                | App Router, Turbopack not enabled                              |
| React           | `18.x`                                  | `useFormState` used in 3 forms                                 |
| TypeScript      | `^5`                                    | `strict: true`, `moduleResolution: "bundler"`                  |
| ESLint          | `8` + `.eslintrc.json`                  | uses removed `next lint` in Next 16                            |
| Tailwind        | `3.4.1`                                 | JS config + `tailwindcss-animate` + `withUt`                   |
| UI              | shadcn/ui on **Radix**                  | 7 Radix packages, 13 `components/ui/*` files                   |
| Package manager | npm                                     | `package-lock.json` committed                                  |
| ORM             | Prisma `5.17`                           | `prisma-client-js`, no `prisma/migrations/` folder, empty seed |
| Auth            | Kinde `2.3.6`                           | fine, but old minor                                            |
| Uploads         | UploadThing `6.13`                      | v7 renames env + file URL fields                               |
| Validation      | Zod `3.23` + Conform `1.1`              | Zod 4 requires a different Conform import                      |
| Charts          | Recharts `2.12`                         | simple line chart                                              |
| Icons           | lucide-react `0.414`                    | v1 removed brand icons / some aliases                          |
| Tests           | none                                    | no CI, no smoke tests                                          |
| Runtime         | Node `24.21.0`, pnpm `12.4.1` installed | Node 24 is good for Next 16                                    |

### Code smells found during the audit

- `unstable_noStore()` in **10 files** (deprecated direction; most calls are redundant because auth/cookies already make routes dynamic).
- `useFormState` in **3 places** (`react-dom`).
- `asChild` in **26 places** — Base UI uses `render`, and shadcn's Base UI Button intentionally does **not** support `asChild` for links.
- Async `params` not handled in `product/[id]` and `products/[name]`.
- `editProduct` wraps `redirect()` in `try/catch`, so the redirect is swallowed.
- `Switch` uses `defaultValue` (Radix expects `defaultChecked`) — form value likely never submitted correctly.
- Product images are stored in a hidden input whose value is an array; schema expects `z.array(z.string())` — fragile/broken.
- Auth check (`user.email !== ADMIN_USER_DASHBOARD`) duplicated in layout + every action.
- `app/lib/uplaodthing.ts` typo; `app/lib` + `app/components` mixed into the routes folder.
- Dead file `app/components/storefront/.Navbar.tsx.swp` (Vim swap file).
- Hard-coded production URL in `app/api/auth/creation/route.ts`.
- `deleteProduct` / `deleteBanner` do not revalidate after deletion.
- No baseline Prisma migration despite a live database.

---

## 2. Target state (latest stable, Oct 2026)

| Package              | Target                                 | Decision                                                              |
| -------------------- | -------------------------------------- | --------------------------------------------------------------------- |
| Node.js              | **24 LTS**                             | already installed                                                     |
| pnpm                 | **12.4.1**                             | pin via `packageManager`                                              |
| Next.js              | **16.4.3**                             | Turbopack default                                                     |
| React / React DOM    | **19.3.1**                             | required by Next 16                                                   |
| TypeScript           | **5.9.3**                              | **not 7.x yet** (see decisions)                                       |
| ESLint               | **10.13.0** + flat config              | `eslint-config-next@16.4.3` supports ESLint 10                        |
| Tailwind CSS         | **4.3.3** + `@tailwindcss/postcss`     | CSS-first config                                                      |
| shadcn CLI           | **4.22.1**                             | Base UI is the default since July 2026                                |
| Base UI              | **`@base-ui/react@1.9.0`**             | installed by shadcn; old package `@base-ui-components/react` is stale |
| Prisma               | **7.10.1**                             | **not 8.0.0-rc**                                                      |
| UploadThing          | **7.7.4** / `@uploadthing/react@7.3.3` | env + URL changes                                                     |
| Zod                  | **4.6.7**                              | Conform supports it                                                   |
| Conform              | **1.21.2**                             | import from `@conform-to/zod/v4`                                      |
| Kinde                | **2.13.2**                             | peer supports Next 16 + React 19                                      |
| Recharts             | **3.10.1**                             | simple chart, low risk                                                |
| lucide-react         | **1.61.0**                             | check icon aliases                                                    |
| Upstash Redis        | **1.39.0**                             | API stable                                                            |
| Tailwind merge / CVA | **3.7.0** / **0.7.1**                  | Tailwind 4 compatible                                                 |

### Explicit non-goals for this migration

- No auth provider change (stay on Kinde).
- No database provider change (stay on PostgreSQL).
- No new design system / visual redesign.
- Do **not** enable Next **Cache Components / PPR** during this migration (separate project).
- Do **not** enable the React Compiler yet (optional later).
- Do **not** upgrade to TypeScript 7 or Prisma 8 RC during this migration.

### Confirmed decisions

1. **Versions**: use the recommended stable versions in the table above. Do **not** upgrade to TypeScript 7 or Prisma 8 RC during this migration; both can be follow-up spikes.
2. **Production DB**: it **already contains tables/data**. Phase 4 must use the baseline migration procedure (`migrate diff` → `0_init` → `migrate resolve --applied`), never `migrate dev` against production.
3. **Testing scope**: CI checks (`lint`, `typecheck`, `build`) + the manual QA checklist. Playwright is **not** in scope for this migration (can be added later).
4. **shadcn Base style**: still to choose once (`base-vega`, `base-nova`, etc.). `components.json` style **cannot be changed later** without re-adding components.

---

## 3. Working rules

### Branching

- Tag the current state: `git tag pre-migration`.
- One branch per phase, merged with a PR:
  - `migration/01-pnpm`
  - `migration/02-structure`
  - `migration/03-next-16`
  - `migration/04-prisma-7`
  - `migration/05-uploadthing-7`
  - `migration/06-tailwind-4`
  - `migration/07-base-ui`
  - `migration/08-forms`
  - `migration/09-deps`
  - `migration/10-refactor`
  - `migration/11-qa-docs`
- Never mix a version bump with a refactor. If a fix is needed mid-phase, keep it in the same PR but scoped.
- Base UI migration gets **one commit per component** (the official skill does this).

### Gate for every phase

A phase is done only when all of these pass:

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm build
```

Plus the manual route checklist in §7 and a clean browser console.

### Rollback

- Every phase is its own PR → revert the PR.
- Before Phase 4, take a `pg_dump` backup.
- Base UI is migrated component by component → revert a single component commit.
- Keep `pre-migration` tag until Phase 11 is signed off.

---

## 4. Phase overview

| #   | Phase                       | Risk     | Outcome                                  |
| --- | --------------------------- | -------- | ---------------------------------------- |
| 0   | Baseline & safety net       | Low      | backup, screenshots, route list          |
| 1   | npm → pnpm                  | Low      | `pnpm-lock.yaml`, no `package-lock.json` |
| 2   | Mechanical restructure      | Low      | `lib/` + `components/` outside `app/`    |
| 3   | Next 16 + React 19 + ESLint | **High** | framework on latest                      |
| 4   | Prisma 7                    | **High** | Rust-free client + migrations baseline   |
| 5   | UploadThing 7               | Medium   | new token + `ufs.sh` URLs                |
| 6   | Tailwind 4                  | Medium   | CSS-first config                         |
| 7   | shadcn on Base UI           | **High** | Radix deps removed                       |
| 8   | Forms + Zod 4               | Medium   | correct form state                       |
| 9   | Remaining deps              | Low      | Recharts/Lucide/etc.                     |
| 10  | App refactor                | Medium   | structure, auth, actions, errors         |
| 11  | QA + CI + docs              | Low      | deployable, documented                   |

---

## Phase 0 — Baseline & safety net

**Goal:** know exactly what “working” looks like before touching versions.

### Steps

1. Create the baseline tag/branch:
   ```bash
   git switch main
   git pull
   git tag pre-migration
   git switch -c migration/00-baseline
   ```
2. Back up the database (production and/or dev):
   ```bash
   pg_dump "$DATABASE_URL" > backup-pre-migration.sql
   ```
3. Record the current route inventory and take screenshots (desktop + mobile):
   - `/`
   - `/products/all`, `/products/men`, `/products/women`, `/products/kids`
   - `/product/<a-real-id>`
   - `/bag` (empty + with items)
   - `/dashboard`
   - `/dashboard/products`
   - `/dashboard/products/create`
   - `/dashboard/products/<id>`
   - `/dashboard/products/<id>/delete`
   - `/dashboard/banner`
   - `/dashboard/banner/create`
   - `/dashboard/orders`
   - signed out / signed in / non-admin signed in
4. Verify the baseline build with npm:
   ```bash
   npm ci
   npm run build
   ```
5. Note env vars currently in use (do not commit `.env`).

### Acceptance

- [ ] `pre-migration` tag exists.
- [ ] DB backup exists outside the repo.
- [ ] Screenshots saved.
- [ ] Baseline `npm run build` passes.
- [ ] Every route above renders as expected.

---

## Phase 1 — npm → pnpm

**Goal:** switch package manager before any dependency churn.

### Steps

1. Enable/pin pnpm:
   ```bash
   corepack enable
   corepack prepare pnpm@12.4.1 --activate
   pnpm --version
   ```
   If Corepack is unavailable, install `pnpm@12.4.1` globally.
2. Convert the lockfile:
   ```bash
   pnpm import            # reads package-lock.json -> pnpm-lock.yaml
   rm package-lock.json
   ```
   If `pnpm import` is not available/accurate, delete `node_modules` and run `pnpm install`, then commit the regenerated lockfile.
3. Add to `package.json`:
   ```json
   {
     "packageManager": "pnpm@12.4.1",
     "engines": { "node": ">=24" }
   }
   ```
4. Approve Prisma/ESBuild/Sharp build scripts when pnpm asks:
   ```bash
   pnpm approve-builds
   ```
5. Prove a clean install:
   ```bash
   rm -rf node_modules
   pnpm install --frozen-lockfile
   pnpm dev
   pnpm build
   ```
6. Update README commands (`npm` → `pnpm`) and Vercel settings if they hard-code npm.
7. Add `.npmrc` only if needed (avoid unnecessary config).

### Acceptance

- [ ] `package-lock.json` deleted, `pnpm-lock.yaml` committed.
- [ ] Clean install + build pass.
- [ ] `pnpm dev` works.
- [ ] Vercel preview deploys with pnpm.
- [ ] No npm references left in README/CI.

### Rollback

Revert the PR and restore `package-lock.json` from `pre-migration`.

---

## Phase 2 — Mechanical restructure

**Goal:** get `lib/` and `components/` out of the `app/` routes folder before dependency migrations. **No behavior changes.**

### Target structure

```txt
app/
├── (storefront)/
├── dashboard/
├── api/
├── actions/              # created in Phase 10
├── layout.tsx
└── globals.css

components/
├── ui/                   # shadcn
├── storefront/
├── dashboard/
└── shared/

lib/
├── db.ts
├── redis.ts
├── auth.ts               # Phase 10
├── uploadthing.ts
├── schemas.ts
├── types.ts
└── utils.ts
```

### Steps

1. Move folders with `git mv` so history is preserved:
   ```bash
   git mv app/lib lib
   git mv app/components components
   ```
2. Rename the typo file:
   ```bash
   git mv lib/uplaodthing.ts lib/uploadthing.ts
   ```
3. Update imports:
   - `@/app/lib/*` → `@/lib/*`
   - `@/app/components/*` → `@/components/*`
   - `../api/uploadthing/core` → `@/app/api/uploadthing/core` (or move the router to `lib/uploadthing/router.ts` in Phase 10)
4. Delete the Vim swap file:
   ```bash
   rm app/components/storefront/.Navbar.tsx.swp
   ```
5. Update `components.json` aliases:
   ```json
   {
     "aliases": {
       "components": "@/components",
       "ui": "@/components/ui",
       "lib": "@/lib",
       "hooks": "@/hooks",
       "utils": "@/lib/utils"
     }
   }
   ```
6. Do **not** split `app/actions.ts` yet — that is Phase 10.

### Acceptance

- [ ] Build/typecheck pass.
- [ ] `grep -r "@/app/lib\|@/app/components"` returns nothing.
- [ ] App renders identically.
- [ ] No file under `app/` except routes, layouts, actions, API.

---

## Phase 3 — Next.js 16 + React 19 + TypeScript/ESLint

**Goal:** framework on latest. This is the highest-risk phase; do it alone.

### Steps

1. Run the official upgrade codemod on a fresh branch:
   ```bash
   git switch -c migration/03-next-16
   pnpm dlx @next/codemod@canary upgrade latest
   ```
2. Install exact target versions:
   ```bash
   pnpm add next@16.4.3 react@19.3.1 react-dom@19.3.1
   pnpm add -D @types/react@19.3.0 @types/react-dom@19.3.0 \
     eslint@10.13.0 eslint-config-next@16.4.3
   ```
3. Async request APIs:
   ```bash
   pnpm dlx @next/codemod@canary next-async-request-api .
   ```
   Fix manually:
   - `app/(storefront)/product/[id]/page.tsx` → `params: Promise<{ id: string }>` + `await`.
   - `app/(storefront)/products/[name]/page.tsx` → same.
   - Run `pnpm next typegen` and prefer `PageProps<"/product/[id]">` / `PageProps<"/products/[name]">`.
4. Replace `unstable_noStore`:
   - Remove it from the 10 files.
   - These routes are already dynamic because Kinde auth reads cookies.
   - If a route becomes stale/static, add `await connection()` from `next/server` (preferred) or `export const dynamic = "force-dynamic"`.
   - Do **not** keep `unstable_noStore` as a habit.
5. Replace `useFormState` with `useActionState` from `react`:
   - `app/dashboard/products/create/page.tsx`
   - `app/dashboard/banner/create/page.tsx`
   - `app/components/dashboard/EditForm.tsx`
   ```tsx
   const [lastResult, action, isPending] = useActionState(
     createProduct,
     undefined,
   );
   ```
   This is a React 19 change; the forms refactor in Phase 8 handles the rest.
6. ESLint:
   ```bash
   pnpm dlx @next/codemod@canary next-lint-to-eslint-cli .
   ```
   - Delete `.eslintrc.json`.
   - Create `eslint.config.mjs` (flat config) with `eslint-config-next`.
   - Scripts:
     ```json
     {
       "lint": "eslint .",
       "typecheck": "tsc --noEmit"
     }
     ```
   - `next build` no longer runs lint; CI must run it separately.
7. Convert `next.config.mjs` → `next.config.ts` (optional but recommended).
8. Keep `images.unoptimized: true` for now; we will revisit URLs in Phase 5.
9. Do **not** enable `cacheComponents` or `reactCompiler`.
10. Update README/tech-stack table.

### Things the codemod will not fix (check by hand)

- `revalidateTag` now needs a cache profile (not used today).
- `middleware` → `proxy` (not used today).
- Parallel route `default.js` (not used today).
- `next lint` removal.
- Any `runtime = "experimental-edge"` (not used today).
- `params`/`searchParams` async access.

### Acceptance

- [ ] `pnpm build` passes (Turbopack).
- [ ] `pnpm lint` and `pnpm typecheck` pass.
- [ ] No `useFormState`, no `unstable_noStore`.
- [ ] All routes and auth flows work.
- [ ] Product/banner forms still submit.
- [ ] No browser console errors.
- [ ] Deploy preview verified.

### Rollback

Revert the PR. If Turbopack is the blocker, try `next build --webpack` temporarily, but do not merge that as the final state without documenting why.

---

## Phase 4 — Prisma 7

**Goal:** upgrade ORM, adopt the Rust-free client + driver adapter, and establish migrations.

### Preconditions

- DB backup from Phase 0 is current.
- Production DB **already has tables/data**, so this phase must be tested against a staging copy first and deployed with `prisma migrate deploy`, never `prisma migrate dev`.

### Steps

1. Install:
   ```bash
   pnpm add @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 pg dotenv
   pnpm add -D prisma@7.10.1 @types/pg tsx
   ```
2. Add `"type": "module"` to `package.json` (Prisma 7 ships ESM).
3. Create `prisma.config.ts`:
   ```ts
   import "dotenv/config";
   import { defineConfig, env } from "prisma/config";

   export default defineConfig({
     schema: "prisma/schema.prisma",
     migrations: {
       path: "prisma/migrations",
       seed: "tsx prisma/seed.ts",
     },
     datasource: {
       url: env("DATABASE_URL"),
     },
   });
   ```
   Remove the old `"prisma": { "seed": ... }` block from `package.json`.
4. Update `prisma/schema.prisma`:
   ```prisma
   generator client {
     provider = "prisma-client"
     output   = "../lib/generated/prisma"
   }

   datasource db {
     provider = "postgresql"
   }
   ```
   The datasource URL now lives in `prisma.config.ts`.
5. Update `lib/db.ts`:
   ```ts
   import "server-only";
   import { PrismaPg } from "@prisma/adapter-pg";
   import { PrismaClient } from "@/lib/generated/prisma/client";

   const createPrismaClient = () =>
     new PrismaClient({
       adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
     });

   const globalForPrisma = globalThis as unknown as {
     prisma?: ReturnType<typeof createPrismaClient>;
   };

   export const prisma = globalForPrisma.prisma ?? createPrismaClient();
   if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
   ```
6. Update `prisma/seed.ts` to import from the generated client + adapter (it is currently empty).
7. Update imports everywhere:
   - `@prisma/client` → `@/lib/generated/prisma/client` (e.g. `ProductStatus` in products page).
8. Add scripts:
   ```json
   {
     "postinstall": "prisma generate",
     "db:generate": "prisma generate",
     "db:migrate": "prisma migrate dev",
     "db:seed": "prisma db seed",
     "db:studio": "prisma studio"
   }
   ```
   Prisma 7 no longer auto-generates or auto-seeds.
9. Add `lib/generated` to `.gitignore` (the client is generated at install/build time).
10. Baseline migrations for the **existing production DB**:
    ```bash
    # 1. Confirm the live DB matches the Prisma schema before baselining.
    #    This should print an empty script. If it does not, reconcile the drift first.
    pnpm prisma migrate diff \
      --from-config-datasource \
      --to-schema prisma/schema.prisma \
      --script

    # 2. Generate the initial migration from an empty database.
    mkdir -p prisma/migrations/0_init
    pnpm prisma migrate diff \
      --from-empty \
      --to-schema prisma/schema.prisma \
      --script \
      > prisma/migrations/0_init/migration.sql

    # 3. On a STAGING copy first: mark the baseline as already applied.
    pnpm prisma migrate resolve --applied 0_init
    pnpm prisma migrate status

    # 4. Only after staging is verified, do the same against production,
    #    then deploy future migrations with:
    pnpm prisma migrate deploy
    ```
    - **Never** run `prisma migrate dev` against production; it can reset data.
    - For a brand-new local database, `pnpm prisma migrate dev` is fine.
    - Keep the generated `prisma/migrations/0_init/migration.sql` committed.
11. Verify:
    ```bash
    pnpm prisma generate
    pnpm build
    ```
12. If the hosted Postgres provider requires relaxed SSL (common with some providers):
    ```ts
    new PrismaPg({
      connectionString: process.env.DATABASE_URL!,
      ssl: { rejectUnauthorized: false }, // only if the provider requires it
    });
    ```
    Prefer proper CA configuration when possible.

### Acceptance

- [ ] `pnpm prisma generate` creates `lib/generated/prisma`.
- [ ] `pnpm prisma migrate status` is clean.
- [ ] Every page that queries Prisma works (storefront + dashboard).
- [ ] Create/edit/delete writes still work.
- [ ] Seed command works (`pnpm db:seed`).
- [ ] Vercel build generates the client.
- [ ] No `@prisma/client` imports left except generated internals.

### Rollback

Revert the PR and restore the DB backup if any migration was applied.

---

## Phase 5 — UploadThing 7

**Goal:** upgrade uploads and stop using deprecated v6 env/URLs.

### Breaking changes to handle

| v6                                          | v7                                                     |
| ------------------------------------------- | ------------------------------------------------------ |
| `UPLOADTHING_APP_ID` + `UPLOADTHING_SECRET` | **`UPLOADTHING_TOKEN`**                                |
| `file.url`                                  | `file.ufsUrl` (`url` deprecated)                       |
| `utfs.io/f/...`                             | `https://<APP_ID>.ufs.sh/f/...` (old host still works) |
| `withUt` for Tailwind 3                     | `@import "uploadthing/tw/v4"` for Tailwind 4           |

### Steps

1. Install:
   ```bash
   pnpm add uploadthing@7.7.4 @uploadthing/react@7.3.3
   ```
2. Get the **V7 token** from the UploadThing dashboard → API Keys → V7.
3. Update env:
   - `.env` and `.env.example`: replace `UPLOADTHING_APP_ID` / `UPLOADTHING_SECRET` with `UPLOADTHING_TOKEN`.
   - Vercel project env vars: same.
4. `app/api/uploadthing/route.ts` is already v7-compatible:
   ```ts
   export const { GET, POST } = createRouteHandler({ router: ourFileRouter });
   ```
5. `app/lib/uploadthing.ts` (now `lib/uploadthing.ts`):
   - Keep `generateUploadDropzone` / `generateUploadButton`.
   - `res.map((file) => file.ufsUrl ?? file.url)` in consumers.
6. Update `next.config.ts` image hosts:
   ```ts
   images: {
     unoptimized: true,
     remotePatterns: [
       { protocol: "https", hostname: "**.ufs.sh" },
       { protocol: "https", hostname: "utfs.io" }, // legacy stored images
     ],
   }
   ```
7. Optional: add `{ awaitServerData: false }` to file routes to skip waiting for the server callback.
8. Keep `withUt` for now (Tailwind 3); it is replaced in Phase 6.
9. Test both endpoints:
   - product image upload (multiple)
   - banner image upload (single)

### Acceptance

- [ ] No `UPLOADTHING_SECRET` / `UPLOADTHING_APP_ID` references.
- [ ] New uploads return `ufs.sh` URLs and render through `next/image`.
- [ ] Old `utfs.io` images still render.
- [ ] Upload errors show a useful message (replace `alert()` in Phase 10).

---

## Phase 6 — Tailwind CSS 4

**Goal:** move to the CSS-first Tailwind 4 setup.

### Steps

1. Install:
   ```bash
   pnpm add -D tailwindcss@4.3.3 @tailwindcss/postcss@4.3.3 tw-animate-css@1.4.0
   pnpm remove tailwindcss-animate
   ```
2. Run the official upgrade tool on a branch:
   ```bash
   pnpm dlx @tailwindcss/upgrade
   ```
   Review the diff manually — the tool handles most class renames.
3. `postcss.config.mjs`:
   ```js
   export default {
     plugins: {
       "@tailwindcss/postcss": {},
     },
   };
   ```
4. `app/globals.css`:
   ```css
   @import "tailwindcss";
   @import "tw-animate-css";
   @import "uploadthing/tw/v4";

   @custom-variant dark (&:is(.dark *));
   ```
   - Keep HSL variables in `:root` for now (OKLCH is optional).
   - Map tokens in `@theme inline`:
     ```css
     @theme inline {
       --color-background: var(--background);
       --color-foreground: var(--foreground);
       --color-card: var(--card);
       --color-card-foreground: var(--card-foreground);
       --color-popover: var(--popover);
       --color-popover-foreground: var(--popover-foreground);
       --color-primary: var(--primary);
       --color-primary-foreground: var(--primary-foreground);
       --color-secondary: var(--secondary);
       --color-secondary-foreground: var(--secondary-foreground);
       --color-muted: var(--muted);
       --color-muted-foreground: var(--muted-foreground);
       --color-accent: var(--accent);
       --color-accent-foreground: var(--accent-foreground);
       --color-destructive: var(--destructive);
       --color-destructive-foreground: var(--destructive-foreground);
       --color-border: var(--border);
       --color-input: var(--input);
       --color-ring: var(--ring);
       --radius-sm: calc(var(--radius) - 4px);
       --radius-md: calc(var(--radius) - 2px);
       --radius-lg: var(--radius);
     }
     ```
   - Recreate the old `container` behavior used by `sm:container`:
     ```css
     @utility container {
       margin-inline: auto;
       padding-inline: 2rem;
       @media (width >= 1400px) {
         max-width: 1400px;
       }
     }
     ```
   - Base layer: keep `@apply border-border` and `bg-background text-foreground`.
5. Delete `tailwind.config.ts` (Tailwind 4 no longer auto-detects it).
6. Update `components.json`:
   ```json
   {
     "tailwind": {
       "config": "",
       "css": "app/globals.css",
       "baseColor": "slate",
       "cssVariables": true
     }
   }
   ```
7. Fix the v3 → v4 class renames the tool may miss:
   - `outline-none` → `outline-hidden` (focus styles)
   - `shadow` → `shadow-sm`, `shadow-sm` → `shadow-xs`
   - `rounded` → `rounded-sm`, `rounded-sm` → `rounded-xs`
   - `ring` → `ring-3`
   - `bg-gradient-to-*` → `bg-linear-to-*`
   - arbitrary CSS vars: `bg-[--x]` → `bg-(--x)`
8. Update Prettier:
   ```bash
   pnpm add -D prettier@3.9.10 prettier-plugin-tailwindcss@0.8.1
   ```
   Add `tailwindStylesheet: "./app/globals.css"` to `.prettierrc` if the plugin needs it.
9. Visual QA with the Phase 0 screenshots (spacing, borders, shadows, rings, mobile nav).

### Acceptance

- [ ] No `@tailwind` directives, no `tailwind.config.ts`.
- [ ] Tailwind 4 builds without warnings.
- [ ] Visual parity on all routes.
- [ ] `sm:container` still centers correctly.
- [ ] UploadThing dropzone styling still works via `@import "uploadthing/tw/v4"`.
- [ ] Prettier class sorting works.

---

## Phase 7 — shadcn/ui on Base UI (Radix → Base UI)

**Goal:** migrate every `components/ui/*` component to Base UI, one component at a time, keeping the app shippable throughout.

> Official position: Radix is **not** deprecated. Migrating is optional. We are choosing Base UI deliberately.

### Preconditions

- React 19 + Tailwind 4 are merged.
- Visual baseline screenshots exist.

### Approach

Use the official shadcn migration skill, which is progressive and writes one report per component:

```bash
pnpm dlx skills add shadcn/ui
```

Then, one component at a time, ask the agent:

```txt
migrate button to base-ui
```

The skill:

- migrates one component + its usages,
- keeps both libraries installed while migrating,
- writes `.migration/<component>.md`,
- makes one commit per component,
- typechecks/builds before reporting success.

Do **not** run a blind `shadcn init` that overwrites `components.json` / `globals.css` / custom variants. If needed, update `components.json` manually:

- `"style": "base-vega"` (or the chosen `base-*` style — **cannot change later**)
- `"iconLibrary": "lucide"`
- correct aliases from Phase 2

### Component order

| Order | Component                    | Why / usage                  |
| ----- | ---------------------------- | ---------------------------- |
| 1     | `button`                     | used everywhere; foundation  |
| 2     | `input`, `textarea`, `label` | plain controls               |
| 3     | `card`, `table`, `skeleton`  | layout only                  |
| 4     | `switch`                     | form bug fix in Phase 8      |
| 5     | `select`                     | product status/category      |
| 6     | `dropdown-menu`              | navbar + dashboard           |
| 7     | `sheet`                      | mobile dashboard nav         |
| 8     | `avatar`                     | user dropdown + recent sales |
| 9     | `carousel`                   | product images / hero        |

### Usage changes to apply

1. **`asChild` → `render`** (Base UI composition):
   ```tsx
   // Before
   <SheetTrigger asChild><Button /></SheetTrigger>

   // After
   <SheetTrigger render={<Button />} />
   ```
   ```tsx
   // Before
   <DropdownMenuTrigger asChild><Button /></DropdownMenuTrigger>

   // After
   <DropdownMenuTrigger render={<Button />} />
   ```
   ```tsx
   // Before
   <DropdownMenuItem asChild><LogoutLink /></DropdownMenuItem>

   // After
   <DropdownMenuItem render={<LogoutLink />} />
   ```
2. **Buttons that are links**: do **not** use `<Button render={<Link />} />` — shadcn's Base UI Button always applies `role="button"` and would override the link semantics. Use:
   ```tsx
   <Link
     className={buttonVariants({ variant: "ghost", size: "sm" })}
     href="/..."
   >
     …
   </Link>
   ```
   Places to update: navbar sign-in/register, bag “Shop Now”, dashboard back buttons, product cards, etc.
3. **Select** (Base UI requires `items` for label rendering):
   ```tsx
   const statusItems = [
     { value: "draft", label: "Draft" },
     { value: "published", label: "Published" },
     { value: "archived", label: "Archived" },
   ];

   <Select
     name="status"
     defaultValue={fields.status.initialValue}
     items={statusItems}
   >
     <SelectTrigger>
       <SelectValue placeholder="Select Status" />
     </SelectTrigger>
     <SelectContent>
       {statusItems.map((item) => (
         <SelectItem key={item.value} value={item.value}>
           {item.label}
         </SelectItem>
       ))}
     </SelectContent>
   </Select>;
   ```
   Same for category.
4. **Switch** uses `defaultChecked`, not `defaultValue` (fix in Phase 8 with Conform).
5. **Sheet / Dialog** composition is the same at the wrapper level (`Sheet`, `SheetTrigger`, `SheetContent`, `SheetHeader`, `SheetTitle`, `SheetDescription`), but internals use Base UI `Dialog.Portal/Backdrop/Viewport/Popup`.
6. **DropdownMenu** alignment/position props may move to the positioner in the wrapper; verify `align="end"`.
7. Keep `React.forwardRef` only if the wrapper still needs it; React 19 passes `ref` as a prop, and new shadcn components may be plain functions.

### After all components

```bash
pnpm remove @radix-ui/react-avatar @radix-ui/react-dialog \
  @radix-ui/react-dropdown-menu @radix-ui/react-label \
  @radix-ui/react-select @radix-ui/react-slot @radix-ui/react-switch
```

Then verify:

```bash
grep -r "@radix-ui" app components lib
```

should return nothing.

### Acceptance (per component)

- [ ] `.migration/<component>.md` exists.
- [ ] `pnpm typecheck && pnpm build` pass.
- [ ] Keyboard navigation + focus ring works.
- [ ] Visual parity with Phase 0 screenshots.
- [ ] No Radix import remains for that component.
- [ ] One commit per component.

---

## Phase 8 — Forms: Zod 4 + Conform + correct form state

**Goal:** make product/banner forms actually correct, not just compiling.

### Steps

1. Install:
   ```bash
   pnpm add zod@4.6.7 @conform-to/react@1.21.2 @conform-to/zod@1.21.2
   ```
2. Use the Zod 4 entrypoint:
   ```ts
   import { parseWithZod } from "@conform-to/zod/v4";
   ```
   (The default entrypoint is Zod 3.)
3. Fix `lib/schemas.ts`:
   - `price`: `z.coerce.number().int().min(1).max(100000)`
   - `images`: accept the submitted representation explicitly:
     ```ts
     images: z.preprocess(
       (value) => (typeof value === "string" ? JSON.parse(value) : value),
       z.array(z.string().min(1)).min(1, "At least one image is required"),
     );
     ```
     and submit the hidden input as `JSON.stringify(images)`.
   - `isFeatured`: normalize before boolean:
     ```ts
     isFeatured: z.preprocess(
       (v) => v === "on" || v === "true" || v === true,
       z.boolean(),
     );
     ```
   - `bannerSchema.imageString`: add `.min(1)`.
   - Error messages: use the string form or `{ error: "..." }`; avoid removed Zod 3 options.
4. Fix the Switch field:
   - Uncontrolled: `defaultChecked={fields.isFeatured.initialValue === true}` + `name={fields.isFeatured.name}`.
   - Ensure Base UI Switch renders its hidden input with the right name/value.
   - Or use a controlled `checked` + `onCheckedChange` and a hidden input.
5. Fix image field:
   - Keep `images` in React state.
   - Hidden input value = `JSON.stringify(images)`.
   - After upload, `setImages((prev) => [...prev, ...res.map((f) => f.ufsUrl ?? f.url)])`.
6. Actions:
   - Type state instead of `any`:
     ```ts
     type ActionState = ReturnType<typeof parseWithZod>["reply"] | undefined;
     export async function createProduct(_prev: ActionState, formData: FormData) { ... }
     ```
   - `redirect()` **outside** `try/catch` (Next redirect throws by design).
   - Add `revalidatePath("/dashboard/products")` and storefront paths after mutations.
   - Add `revalidatePath("/dashboard/banner")` and `/` after banner mutations.
   - Use `parseWithZod` for every action, including `deleteItem` / `addItem` IDs.
7. `SubmitButton`:
   - Use `useFormStatus()` or the `isPending` from `useActionState`.
   - Remove ad-hoc disabled logic.
8. Manual tests:
   - create product with 1 and multiple images
   - edit product without changing images
   - switch featured on/off and verify persisted value
   - invalid name/price/description show errors
   - create/delete banner
   - delete product/cart item

### Acceptance

- [ ] `isFeatured` actually persists `true`/`false`.
- [ ] `images` actually persists an array.
- [ ] Price coerces from the form string.
- [ ] Redirects happen after success and after errors.
- [ ] Dashboard lists refresh after mutations.
- [ ] No `any` in action signatures.
- [ ] No `parseWithZod` from the Zod 3 entrypoint.

---

## Phase 9 — Remaining dependencies

**Goal:** clear the rest of the majors while the app is otherwise stable.

### Steps

1. Recharts 3:
   ```bash
   pnpm add recharts@3.10.1
   ```
   - Update `components/dashboard/Chart.tsx` with proper types (remove `any`).
   - Recharts 3 has SSR enabled by default and new state internals; verify the dashboard chart renders on first load and on resize.
   - Optional: replace with shadcn `Chart` wrapper in Phase 10 — not required.
2. lucide-react 1:
   ```bash
   pnpm add lucide-react@1.61.0
   ```
   - Brand icons are removed (none used here).
   - Replace deprecated aliases with canonical names if TypeScript complains (e.g. `MenuIcon` → `Menu`, `ShoppingBagIcon` → `ShoppingBag`, `XIcon` → `X`). Keep the `Icon` suffix if it is the canonical export in v1.
3. Kinde:
   ```bash
   pnpm add @kinde-oss/kinde-auth-nextjs@2.13.2
   ```
   - Peer requirements (Next ≥16.0.10, React ≥19.2.1) are satisfied.
   - Re-test login, logout, register, `/api/auth/creation`.
4. Upstash Redis + Embla + utility libs:
   ```bash
   pnpm add @upstash/redis@1.39.0 embla-carousel-react@8.6.0 \
     class-variance-authority@0.7.1 tailwind-merge@3.7.0
   ```
   - `tailwind-merge` 3 is required for Tailwind 4.
5. Remove now-unused packages:
   ```bash
   pnpm remove ts-node
   ```
   (`tsx` is used for the Prisma seed.)
6. `@types/node` should match Node 24:
   ```bash
   pnpm add -D @types/node@^24
   ```

### Acceptance

- [ ] Dashboard chart renders and resizes.
- [ ] All icons render.
- [ ] Auth flows work.
- [ ] Cart still reads/writes Redis.
- [ ] No peer dependency warnings that matter.

---

## Phase 10 — Application refactor

**Goal:** make the codebase maintainable after the upgrades. This is behavior-preserving except for explicitly listed bug fixes.

### 10.1 Auth helpers

Create `lib/auth.ts`:

```ts
import "server-only";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";

export async function getCurrentUser() {
  const { getUser } = getKindeServerSession();
  return getUser();
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.email !== process.env.ADMIN_USER_DASHBOARD) redirect("/");
  return user;
}
```

Replace every duplicated check in `app/dashboard/layout.tsx`, `app/actions.ts`, and `app/api/uploadthing/core.ts`.

### 10.2 Split server actions

Replace the 240-line `app/actions.ts` with:

```txt
app/actions/
├── products.ts   # create / edit / delete
├── banners.ts    # create / delete
└── cart.ts       # add / remove
```

Each file starts with `"use server"`. Keep imports stable for consumers or update them in the same commit.

### 10.3 Extract cart logic

Create `lib/cart.ts`:

```ts
getCart(userId): Promise<Cart | null>
addToCart(userId, productId): Promise<void>
removeFromCart(userId, productId): Promise<void>
getCartCount(cart): number
getCartTotal(cart): number
```

Move the Redis key construction and totals out of components/actions.

### 10.4 Env validation

Create `lib/env.ts` with Zod, `server-only`, and lazy parsing:

- `DATABASE_URL`
- `KINDE_CLIENT_ID`, `KINDE_CLIENT_SECRET`, `KINDE_ISSUER_URL`, `KINDE_SITE_URL`
- `KINDE_POST_LOGIN_REDIRECT_URL`, `KINDE_POST_LOGOUT_REDIRECT_URL`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- `UPLOADTHING_TOKEN`
- `ADMIN_USER_DASHBOARD`

Use it in `lib/db.ts`, `lib/redis.ts`, `lib/auth.ts`, `lib/uploadthing.ts`. Fail fast with a readable error.

### 10.5 Fix known bugs

- `editProduct`: remove the `try/catch` around `redirect`.
- `deleteProduct` / `deleteBanner`: revalidate after delete.
- `api/auth/creation`: use `prisma.user.upsert` (avoid race) and `KINDE_SITE_URL` instead of hard-coded `http://localhost:3000` / `https://shoe-billal.vercel.app`.
- `addItem`: validate `productId`, handle “product not found” with a clean error, use `requireUser`.
- `deleteItem`: parse `productId` with Zod.
- Replace `alert("Something went wrong")` with a proper inline error / toast.
- Use `notFound()` consistently for missing products/banners.
- Price display: decide whether `price` is dollars or cents; format consistently with `Intl.NumberFormat`. (Current schema says `Int`, UI shows `$55` directly — document the unit.)

### 10.6 Routing & UI files

- Add `app/error.tsx`, `app/global-error.tsx` (optional), `app/not-found.tsx`.
- Keep `loading.tsx` for product/category routes; align skeleton sizes.
- Move `app/components/SubmitButtons.tsx` → `components/shared/SubmitButton.tsx`.
- Ensure all interactive components have `"use client"`.
- Replace remaining `<Button asChild>` with `buttonVariants` or `render`.
- Remove `noStore` leftovers and decide caching per route:
  - Storefront/dashboard: dynamic (auth).
  - Product/category data: fresh on each request for now.
  - Do not introduce `unstable_cache` in this phase.

### 10.7 Data access

Optional but recommended: create `lib/queries/products.ts`, `banners.ts`, `orders.ts`, `stats.ts` with named functions and shared `select` objects. Server Components call these instead of inline Prisma queries. This removes duplicated `select` blocks and makes future caching easier.

### 10.8 Cleanup

- Delete unused files/imports.
- Add `server-only` to `lib/db.ts`, `lib/redis.ts`, `lib/auth.ts`, `lib/env.ts`.
- Add a `/hooks` alias only if hooks are introduced.
- Ensure no secrets are imported into client components.

### Acceptance

- [ ] `app/actions.ts` no longer exists (or is a tiny re-export).
- [ ] Auth check exists in one place.
- [ ] All known bugs above are fixed.
- [ ] `pnpm build`, `pnpm lint`, `pnpm typecheck` pass.
- [ ] Full manual QA in §7 passes.

---

## Phase 11 — QA, CI, docs, deploy

### 11.1 CI

Add `.github/workflows/ci.yml`:

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]

jobs:
  checks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12.4.1
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm build
```

### 11.2 Browser tests (deferred)

Not in scope for this migration. CI covers `lint`, `typecheck`, and `build`; every phase is verified with the manual checklist in §5. Playwright can be added later as a separate project once the stack is stable.

### 11.3 Docs

Update `README.md`:

- Tech stack table (Next 16, React 19, Tailwind 4, Base UI, Prisma 7, pnpm).
- Prerequisites: Node 24, pnpm 12, PostgreSQL.
- Setup:
  ```bash
  pnpm install
  cp .env.example .env
  pnpm db:migrate
  pnpm db:seed   # if seed is populated
  pnpm dev
  ```
- Scripts table (`dev`, `build`, `start`, `lint`, `typecheck`, `db:*`).
- Env table: replace UploadThing v6 vars with `UPLOADTHING_TOKEN`.
- Architecture diagram updated for `lib/` and `components/`.
- Deployment notes for Vercel + pnpm + Prisma generate.

Update `.env.example` to the final env list.

### 11.4 Deploy

1. Set Vercel Node version to 24.
2. Confirm install command uses pnpm (`pnpm install --frozen-lockfile`).
3. Add `UPLOADTHING_TOKEN`; remove v6 vars.
4. Confirm `postinstall` runs `prisma generate`.
5. Deploy a preview, run the full QA checklist, then production.
6. Tag the result: `git tag post-migration-v2`.

### Acceptance

- [ ] CI green on `main`.
- [ ] Preview deploy verified.
- [ ] Production deploy verified.
- [ ] README matches reality.
- [ ] `git tag post-migration-v2` exists.

---

## 5. Cross-cutting manual QA checklist

### Storefront

- [ ] `/` hero banner, categories, featured products
- [ ] `/products/all` and each category
- [ ] `/product/[id]` images, price, description, add to bag
- [ ] `/bag` empty state
- [ ] `/bag` with items: quantity, total, remove, checkout button
- [ ] Cart badge count in navbar
- [ ] Sign in / register / sign out
- [ ] User dropdown (avatar, name, email, logout)
- [ ] Mobile navbar links / responsive grid

### Dashboard

- [ ] `/dashboard` stats, 7-day chart, recent sales
- [ ] `/dashboard/products` table, dropdown actions
- [ ] `/dashboard/products/create` validation + image upload + switch + selects
- [ ] `/dashboard/products/[id]` edit form prefilled + save
- [ ] `/dashboard/products/[id]/delete`
- [ ] `/dashboard/banner` list + actions
- [ ] `/dashboard/banner/create` image upload
- [ ] `/dashboard/orders`
- [ ] Non-admin user is redirected from all dashboard routes
- [ ] Mobile sheet navigation

### Cross-browser / accessibility

- [ ] Keyboard tab order through navbar, dropdown, sheet, forms
- [ ] Escape closes dialogs/dropdowns/selects
- [ ] Focus visible on all controls
- [ ] Screen reader labels on icon-only buttons
- [ ] No layout shift from images
- [ ] Dark mode variables still valid (if enabled later)

---

## 6. Known pitfalls & mappings

### Next 14 → 16

| Issue                        | Fix                                     |
| ---------------------------- | --------------------------------------- |
| `next lint` removed          | `eslint .` + flat config                |
| Sync `params`/`searchParams` | `await props.params` / `PageProps<...>` |
| `unstable_noStore`           | remove or `await connection()`          |
| Turbopack default            | remove `--turbopack` flags; test build  |
| `revalidateTag` signature    | second cache-profile arg (if used)      |
| `middleware` → `proxy`       | rename (not used here)                  |
| `useFormState`               | `useActionState`                        |
| ESLint 8 legacy config       | flat config for ESLint 10               |

### Radix → Base UI

| Radix                           | Base UI                                                   |
| ------------------------------- | --------------------------------------------------------- |
| `asChild`                       | `render={<Component />}`                                  |
| `defaultValue` on Switch        | `defaultChecked`                                          |
| `Select` label without `items`  | pass `items` to Root                                      |
| `Button asChild` with link      | `buttonVariants` on `<Link>`                              |
| `Dialog.Portal/Overlay/Content` | `Dialog.Portal/Backdrop/Viewport/Popup`                   |
| `data-[state=open]`             | `data-open` / `data-starting-style` / `data-ending-style` |
| `@radix-ui/react-*`             | `@base-ui/react/*` via shadcn wrappers                    |

### Tailwind 4

| v3                                    | v4                            |
| ------------------------------------- | ----------------------------- |
| `@tailwind base/components/utilities` | `@import "tailwindcss"`       |
| `tailwind.config.ts`                  | `@theme` / `@theme inline`    |
| `tailwindcss-animate`                 | `tw-animate-css`              |
| `tailwindcss` PostCSS plugin          | `@tailwindcss/postcss`        |
| `outline-none`                        | `outline-hidden`              |
| `shadow-sm`                           | `shadow-xs`                   |
| `rounded-sm`                          | `rounded-xs`                  |
| `ring`                                | `ring-3`                      |
| `bg-gradient-to-r`                    | `bg-linear-to-r`              |
| `withUt(config)`                      | `@import "uploadthing/tw/v4"` |

### Prisma 7

- ESM package: set `"type": "module"`.
- `prisma-client-js` → `prisma-client` with required `output`.
- Driver adapter required (`@prisma/adapter-pg`).
- `prisma.config.ts` is the source of DB URL/seed/migrations.
- `.env` is **not** auto-loaded; import `dotenv/config`.
- `migrate dev` / `db push` do **not** run `generate`; call it explicitly.
- Seed is no longer automatic.
- SSL defaults differ from the Rust engine.
- Prisma 8 is RC — stay on 7.

### UploadThing 7

- `UPLOADTHING_SECRET` + `UPLOADTHING_APP_ID` → `UPLOADTHING_TOKEN`.
- `file.url` → `file.ufsUrl`.
- New host `*.ufs.sh`; keep `utfs.io` for legacy rows.
- `createRouteHandler` still exports `{ GET, POST }` for Next.

### Zod 4

- Conform import: `@conform-to/zod/v4`.
- `z.string().email()` → `z.email()` (if introduced).
- Error message option renamed `message` → `error` (string shorthand still works).
- `z.coerce.number()` needed for FormData strings.
- Preprocess booleans/arrays explicitly.

---

## 7. Suggested execution order (copy/paste)

```txt
[ ] 0. Tag pre-migration, backup DB, screenshots
[ ] 1. npm -> pnpm, lockfile, Vercel
[ ] 2. Move lib/ + components/, fix imports
[ ] 3. Next 16 + React 19 + async params + ESLint flat
[ ] 4. Prisma 7 + baseline migrations
[ ] 5. UploadThing 7 + UPLOADTHING_TOKEN + ufs.sh
[ ] 6. Tailwind 4 + remove tailwind.config.ts
[ ] 7. Base UI, component by component (button first)
[ ] 8. Forms: Zod 4 + Conform v4 + Switch/images fixes
[ ] 9. Recharts 3, Lucide 1, Kinde 2.13, Upstash, etc.
[ ] 10. Refactor: auth helper, split actions, cart, env, bugs
[ ] 11. CI (lint/typecheck/build), README, deploy, tag
```

---

## 8. Remaining decisions

1. **shadcn Base style**: choose `base-vega` / `base-nova` / other. It is fixed after init and affects the visual look.
2. **Deployment flow**: should each phase go to a Vercel Preview before merging, or merge to `main` continuously?
3. **Currency bug**: is `Product.price` stored in dollars or cents? The UI currently renders `$55` directly while the README describes cents. Worth fixing in Phase 10.

### Locked decisions

- ✅ Stable versions only (no TypeScript 7, no Prisma 8 RC).
- ✅ Production DB has existing data → baseline migration + staging verification.
- ✅ CI `lint`/`typecheck`/`build` + manual QA; no Playwright in this migration.
