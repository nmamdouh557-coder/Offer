# Workspace

## Overview

Offers Manager — an English (LTR) internal web app for managing promotional offers across 9 fixed brands (Shakir, Yelo, BBT, Slice, Pattie, Chili, Just C, Mishmash, Table). Role-based access: Admin can create/edit/delete offers and manage users (create/delete employee or admin accounts); Employee can only view offers (read-only).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite, TailwindCSS, wouter, react-hook-form, sonner, framer-motion
- **API framework**: Express 5
- **Auth**: Username/password (bcryptjs) + cookie sessions (`sid`) stored in `sessions` table. Default admin (`admin` / `admin123`) seeded on first startup. Role column on users (`admin` | `employee`); admins can create more users via `/admin/users`.
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

- `artifacts/offers` — React + Vite web app at `/`
- `artifacts/api-server` — Express API at `/api`
- `artifacts/mockup-sandbox` — Canvas sandbox at `/__mockup`

## Database Tables

- `users` — application users (`username`, `passwordHash`, `role`, profile fields)
- `sessions` — active login sessions keyed by `sid` cookie
- `brands` — fixed list of 9 brands, seeded once
- `offers` — promotional offers, FK to brands

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
