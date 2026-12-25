# Multi-Gym Platform — Super Admin Console

Frontend workspace for the Multi-Gym Management System, built with **Bun**, **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Framer Motion**, **Zustand**, and **React Router**.

## Workspace Structure

```text
.
├── package.json              # Bun workspace root
├── tsconfig.base.json        # Shared strict TypeScript configuration
├── packages/
│   └── shared/               # @gym/shared: API client, auth store factory, common types
└── apps/
    └── admin-web/            # Super Admin console (Vite + React)
```

## API Configuration

Copy the environment template and configure the backend API base URL (including `/api/v1`):

```bash
cp apps/admin-web/.env.example apps/admin-web/.env
```

`apps/admin-web/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

Ensure the backend `ALLOWED_ORIGINS` includes the frontend origin (for example `http://localhost:5173`).

## First Super Admin Bootstrapping

The backend provides a one-time bootstrap script to create the initial `SUPER_ADMIN` account:

1. In the backend directory, set `BOOTSTRAP_LOGIN` (international phone number, e.g. `+254712345678`) and `BOOTSTRAP_PASSWORD` (16–128 characters) in `.env` or your shell environment.
2. Run:
   ```bash
   bun run bootstrap
   ```
3. Remove `BOOTSTRAP_LOGIN` and `BOOTSTRAP_PASSWORD` from the environment after provisioning.

## Local Development & Build

```bash
# Install workspace dependencies
bun install

# Start the Admin web dev server (http://localhost:5173)
bun run dev

# Run TypeScript type checking across all packages
bun run typecheck

# Build production bundle
bun run build
```

## Backend Contract Notes & Resolved Mismatches

Verified against the running Express routes, controllers, serializers, and validators:

1. **`platformRole` on `/auth/login` and `/me`**: `controllers/me.controller.ts` and `services/session.service.ts` serialize `userView`, which omits `platformRole`. To keep `SUPER_ADMIN` gating strictly server-enforced without modifying the backend, `@gym/admin-web` probes `GET /api/v1/admin/users?limit=1` after login/session restore; `403 PLATFORM_ADMIN_REQUIRED` is treated as a non-admin (`USER`) account.
2. **Cursor pagination & filtering**: `GET /admin/users`, `GET /admin/gyms`, and `GET /admin/audit-events` use `utils/pagination.ts` (`after`, `limit` 1–100, default 25) and do not return total counts or accept server-side filter parameters. Platform-wide totals are omitted, and UI search/action filters clearly indicate they apply to the current page only.
3. **Audit event shape & ordering**: `GET /admin/audit-events` serializes documents with `clean()` (exposing `_id` rather than `id`) in ascending `_id` order, without populated actor or gym display names. The UI cross-references loaded users/gyms when available and falls back to IDs gracefully.
4. **Gym fields**: `POST /admin/gyms` accepts `currency`, `published`, and `reminderLeadDays`, but `gymView` omits `reminderLeadDays` (and `POST` omits `active`/`published`, whereas `GET` and `PATCH` include them). `PATCH /admin/gyms/:id` omits `currency` (immutable after creation).
