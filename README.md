# Surgical Management System

A surgical logbook for a hospital: residents log operations and participation, supervisors approve, training progress is tracked per procedure, and departments manage their staff and equipment.

One repository holds both halves: a .NET 11 API on PostgreSQL and a React frontend, with one database and one `docker compose up` for the whole stack.

## Layout

```
backend/    .NET solution (Api, Service, Repository, Core, Shared) + Dockerfile
frontend/   React + Vite SPA + Dockerfile + nginx config
docs/       plan and the frontend audit that drives the rebuild
docker-compose.yml   postgres + api + web
.env.example         every variable the stack needs
```

`backend/` is clean architecture: `Api` (controllers, auth, SignalR, middleware), `Service` (business logic), `Repository` (EF Core, migrations), `Core` (entities, interfaces), `Shared` (DTOs, settings, helpers).

## Prerequisites

- .NET SDK 11.0 or newer
- Node.js 22 or newer
- Docker with Compose (for the full stack)
- PostgreSQL 16 (only if you run the API outside Docker)

## Quickstart (whole stack)

```bash
cp .env.example .env          # then fill in JWT_KEY, ENCRYPTION_KEY, the admin seed
docker compose up -d --build
```

- App: http://localhost:8080
- API directly: http://localhost:8081 (Swagger at `/swagger` in Development)
- Postgres: localhost:5432

`docker compose down -v` removes the stack and the database volume.

## Working on one half

Backend:

```bash
cd backend
dotnet restore SurgeryManagementSystem.slnx
dotnet build SurgeryManagementSystem.slnx
dotnet run --project SurgeryManagementSystem.Api
```

The API reads `appsettings.json`, then `appsettings.{Environment}.json`, then environment variables, then a `.env` file next to the working directory. Environment variables win, which is how compose configures it.

Migrations (from `backend/`):

```bash
dotnet tool restore
dotnet ef migrations add <Name> --project SurgeryManagementSystem.Repository --startup-project SurgeryManagementSystem.Api
dotnet ef database update --project SurgeryManagementSystem.Repository --startup-project SurgeryManagementSystem.Api
```

Frontend:

```bash
cd frontend
npm ci
npm run dev        # http://localhost:5173, proxies /api to the API
npm run typecheck
npm run lint
npm run build
```

The frontend talks to whatever `VITE_API_BASE_URL` points at. In the container build it is `/api`, proxied by nginx; in local development it is the dev server proxy.

## Bootstrap admin

On first start the API seeds the permission catalogue, the role hierarchy, affiliations and one admin user from `Seed:AdminEmail` and `Seed:AdminPassword`. Change both before the first production start; the seeding is idempotent and does not overwrite an existing admin.

## Security notes

- Auth is JWT access tokens (15 minutes) plus a refresh token in an **HttpOnly, Secure, SameSite cookie**, rotated on every refresh, with reuse detection that revokes the whole token family. Access tokens never touch JavaScript-readable storage.
- Failed logins are counted per account: 5 failures lock that account for 60 minutes (`AccountLockout`). Password reset clears the lockout. Per-IP request ceilings exist too, but they are deliberately generous, because hospital staff share one NAT address.
- Rate limiting, CORS origins (`Cors:AllowedOrigins`), and cookie flags (`AuthCookie`) are configuration, not code.
- The API never returns a stack trace or an internal message on a 500.

## Where things are written down

- `docs/audit/` - the frontend audit that the rebuild works from (security, bugs, UI, deployment)
- `docs/PLAN.md` - the phase plan with the done-when and verification for each phase

## Status

Backend: hardened and building clean (0 errors, 0 warnings). Frontend: still the original JavaScript app, being migrated to TypeScript and rewired to this API phase by phase (see `docs/PLAN.md`). The frontend CI job exists but is not a required check until that migration lands.
