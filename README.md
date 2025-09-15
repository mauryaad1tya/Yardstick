# SaaS Notes (Multi-tenant)

A minimal multi-tenant SaaS Notes application built with Next.js (App Router) and Prisma. It supports tenant isolation, JWT auth, role-based access control, subscription plan gating (Free vs Pro), and a small frontend. Designed for deployment on Vercel.

## Multi-Tenancy Approach

- Approach: Shared schema with a `tenantId` foreign key on all tenant-owned tables.
- Rationale: Simple to operate, efficient with Prisma, and sufficient for strong row-level isolation in a single database.
- Enforcement:
  - `User` has a unique constraint on `(tenantId, email)` to avoid cross-tenant collisions.
  - `Note` includes `tenantId` and all queries include `tenantId` in filters.
  - All API routes load the current user and their tenant from the JWT and scope DB queries by `tenantId`.

## Tech Stack

- Next.js 14 (App Router)
- Prisma 5
- SQLite (local development). Switch to Postgres/MySQL for production on Vercel.
- JWT (`jsonwebtoken`) for auth
- `bcryptjs` for password hashing
- `zod` for input validation

## Directory Structure

- `app/`
  - `page.tsx` – Login page
  - `app/page.tsx` – Notes UI (list/create/delete; upgrade prompt)
  - `api/` – Backend API routes
    - `auth/login/route.ts` – JWT login
    - `notes/route.ts` – GET, POST
    - `notes/[id]/route.ts` – GET, PUT, DELETE
    - `tenants/[slug]/upgrade/route.ts` – Admin-only upgrade
    - `tenants/[slug]/invite/route.ts` – Admin-only invite
  - Route wrappers for non-`/api` paths for compatibility with tests:
    - `auth/login/route.ts`, `notes/route.ts`, `notes/[id]/route.ts`, `tenants/[slug]/upgrade/route.ts`
  - `health/route.ts` – `GET /health` returns `{ status: 'ok' }` and seeds data
- `lib/`
  - `prisma.ts` – Prisma client
  - `auth.ts` – JWT, password helpers, request auth extraction
  - `seed.ts` – Seed tenants and required users
- `prisma/`
  - `schema.prisma` – Prisma schema (shared-schema multi-tenancy)
  - `migrations/0001_init/migration.sql` – Initial SQL

## Authentication and Authorization

- JWT-based login: `POST /auth/login`
  - Body: `{ email, password }`
  - Returns: `{ token, user }`, where `token` is a JWT you pass as `Authorization: Bearer <token>`.
- Roles:
  - Admin: can invite users and upgrade subscriptions.
  - Member: can only manage notes.
- Test accounts (password: `password`):
  - `admin@acme.test` (Admin, tenant: Acme)
  - `user@acme.test` (Member, tenant: Acme)
  - `admin@globex.test` (Admin, tenant: Globex)
  - `user@globex.test` (Member, tenant: Globex)

These users and tenants (Acme, Globex) are seeded automatically on first `GET /health` or first successful `POST /auth/login` invocation.

## Subscription Plans and Feature Gating

- Free Plan: Max 3 notes per tenant.
- Pro Plan: Unlimited notes.
- Upgrade endpoint: `POST /tenants/:slug/upgrade` (Admin only). Takes effect immediately; subsequent note creation checks the latest plan from DB.

## API Endpoints

All endpoints accept and return JSON. Include `Authorization: Bearer <token>` for protected routes.

- `GET /health` → `{ "status": "ok" }` (also runs seed)
- `POST /auth/login` → `{ token, user }`
- Notes
  - `POST /notes` – Create note (body: `{ title, content? }`)
  - `GET /notes` – List notes for current tenant
  - `GET /notes/:id` – Get one note
  - `PUT /notes/:id` – Update (body: `{ title?, content? }`)
  - `DELETE /notes/:id` – Delete
- Tenant admin
  - `POST /tenants/:slug/upgrade` – Admin only
  - `POST /tenants/:slug/invite` – Admin only (body: `{ email, role? }`, default `MEMBER`)

Note: For compatibility, the same handlers are also exposed under `/api/...` paths.

## Frontend

- Minimal UI at `/app` after login.
- Login at `/` using one of the predefined accounts.
- Shows an "Upgrade to Pro" button for Admin users when the Free plan limit is reached.

## CORS

- Global CORS headers are applied via `middleware.ts` to `/api/*`, `/notes/*`, `/tenants/*`, `/auth/*`, and `/health`.

## Local Development

1. Requirements
   - Node 18+

2. Install dependencies
   ```powershell
   npm install
   ```

3. Set up the database URL (SQLite for local dev) and start dev server
   ```powershell
   $env:DATABASE_URL = "file:./prisma/dev.db"; npm run dev
   ```
   The app will be available at http://localhost:3000

4. Health check and seeding
   - Visit http://localhost:3000/health to confirm `{ status: "ok" }`.
   - Seeding also runs on first successful `POST /auth/login`.

## Deployment (Vercel)

1. Connect the repository to Vercel.
2. Set Environment Variables in Vercel Project Settings:
   - `DATABASE_URL` – Use a production-ready DB (e.g., Neon Postgres). Update `prisma/schema.prisma` provider accordingly if you switch to Postgres.
   - `JWT_SECRET` – A secure random string.
3. Build & Output Settings
   - Framework: Next.js
   - Default build command is fine. `postinstall` runs `prisma generate`.
4. After deploy, check `https://<your-app>/health`.

## Notes

- This project uses a shared-schema multi-tenant approach. For heavier isolation, you could migrate to schema-per-tenant or database-per-tenant with additional routing and connection logic.
- The code enforces tenant isolation on every query using `tenantId`.
