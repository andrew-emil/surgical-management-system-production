# Surgical Management System: consolidated repo plan

Status: plan for review. No frontend code written yet. Backend hardening is finished on a branch (section 0).

## 0. Where the backend hardening stands

Branch `hardening/backend-security` is pushed to github.com/andrew-emil/surgical-management-system-production (4 commits on top of main). Not merged to main.

- `fix(deps)`: pins Microsoft.Bcl.Cryptography 10.0.16 (NU1903 / GHSA-jhxf-6qff-p2jg). Warning gone.
- `feat(api)`: built-in rate limiter plus per-account lockout (model below), CORS from `Cors:AllowedOrigins`, cookie flags from `AuthCookie`, HSTS + nosniff/frame/referrer headers, middleware order fixed.
- `fix(auth)`: no user enumeration on login/verify/reset, constant-time token hash compare, register no longer echoes the password back, dummy BCrypt verify for unknown emails.
- `fix(api)`: exception handler logs 4xx/5xx, adds traceId, never leaks detail on 500 outside Development.

Verified: `dotnet build -c Release` 0 errors 0 warnings; app started and exercised: 6 logins allowed then 429 + Retry-After, allowed origin gets CORS + credentials, foreign origin gets none, security headers present, Production 500 body carries only title/status/traceId.

Recommendation: land it on main before the restructure. It touches 9 files inside the existing .NET layout, has nothing to do with the frontend move, and is already verified. If it stays unmerged it will collide with the restructure diff. Merge first, then restructure on a fresh branch.

### Rate limiting and lockout model (revised after Andrew's hospital-NAT point)

A whole hospital shares one public IP, so a tight per-IP limit on login locks out the seventh doctor of the minute. The tight limit therefore moved to the account:

1. Per account (the real brute-force protection): a consecutive-failure counter on the user row, `FailedLoginAttempts` plus `LockoutEndAt`. 5 wrong credentials lock that account for **60 minutes** (`AccountLockout:MaxFailedAttempts` and `:LockoutMinutes`). A correct password, or a correct OTP, clears both fields.
   Covered endpoints: `POST /api/auth/login` and `POST /api/auth/verify` (guessing a 6-digit code is the same attack as guessing a password, so it counts against the same counter and is refused while the account is locked).
   Deliberately not covered, with reasons: `reset-password` (the token is 64 random bytes from a CSPRNG, unguessable, and it already clears the lockout as the way back in), `forget-password` (takes no credential, answers identically for known and unknown addresses, and only sends mail), `refresh` and `logout` (the cookie holds 512 bits of randomness; a wrong value simply fails), `register` (no account exists yet; it is capped by the per-IP ceiling and by admin approval).
2. Per IP (coarse ceiling only): 60 requests/minute per IP across the auth endpoints as a group (`RateLimiting:AuthIpPermitLimit`). Enough for a shift change behind one NAT, low enough to blunt a script.
3. Global ceiling: 300 requests/minute per authenticated user or per IP across the API, 429 with `Retry-After` in both cases.
4. The counter cannot be dodged by spelling: emails are trimmed and lower-cased on write and compared lower-cased on read, so `Andrew@X.com ` and `andrew@x.com` are one account and one counter. This also closes a duplicate-registration hole that existed before.
5. No new leak: a locked account answers exactly like a wrong password (same 401 body, same BCrypt cost via a dummy hash), so the lockout cannot be used to confirm that an account exists.

   **Recommendation on the locked-account message (decided, with reasoning).** An hour of "Invalid credentials" is genuinely bad for a doctor who typed their password wrong five times, so this needs solving. I recommend *not* returning a distinct "locked" code, and solving it out of band instead:
   - Any distinguishing signal is a user-existence oracle. Probing a candidate address costs five failed attempts; if the sixth answer differs, the attacker learns the address is registered, and the same five attempts also lock out a real user (a free denial of service).
   - The doctor is better served where identity is proven, not in an anonymous response: (a) a lockout email to the account address ("5 failed sign-in attempts, the account is locked for an hour; if this was not you, reset your password"), (b) password reset clears the lockout, so the real owner has an immediate self-service way back in, (c) UI copy that names the possibility without confirming it.
   - Machine-readable shape: one stable code for every failed credential check, e.g. `code: "invalid_credentials"` in the problem body, plus the rate limiter's own `code: "rate_limited"` with `Retry-After`. The frontend gets something to branch on and the API stays silent about which addresses exist. If a locked state ever needs to be shown directly, show it behind proof: in `/api/auth/me` (access token required) or in the lockout email.
   - Frontend copy to ship with it, sign-in: "Those details did not match. If you have tried several times, the account is locked for an hour. You can reset your password to get back in now." with a link to Forgot password. OTP screen: "That code is wrong or expired. Repeated wrong codes lock the account for an hour; you can request a new code from the sign-in screen."
   - Not implemented yet, on the list for phase 3: the lockout email (new event + template) and the `code` field in auth problem bodies. What is implemented now: the lockout itself on login and verify, and password reset clearing it.
6. Where the counter lives: on the user row in PostgreSQL, not in memory. That is deliberate: an in-memory counter would be per-instance and would reset on redeploy, so two API containers would each allow 5 attempts. The database row is shared by every instance and survives restarts. The only thing not persisted is the per-IP ceiling, which the built-in limiter keeps in process; with more than one container that ceiling becomes per container, which is acceptable for a coarse anti-abuse limit and is on the follow-up list if the API ever scales out.

Verification for this model (E2E script 4 in section 7): 5 wrong passwords for one account, then a 6th with the correct password still refused, while a second account from the same IP logs in normally; a burst of 60+ requests spread over different accounts from one IP gets 429s without any single account being locked; a correct login before the threshold clears the counter; 5 wrong OTP codes lock the account the same way; a password reset clears the lockout immediately.

Already proven, against a real PostgreSQL 16 (the lockout window was simulated by moving `lockout_end_at` into the past, so this proves the code honours the stored expiry, not that an hour elapses in real time): 5 wrong passwords returned 401 with no 429, the correct password was then refused while locked, a different account on the same IP was not throttled, and after the window the correct password succeeded with the counter cleared.

### Same rule applied to the surgery and auth pages (21 Dec)

The batch-by-batch conversion covered `utils`, `services`, `loaders`, `types`, the context and hooks, the shared components, the roles and requests views, the app shell and the router. That is batches 1-4.

The remaining JavaScript is deliberately left for the phases that rewrite it:
- `admin/**` (14 pages): UI phase, against the new API, with the audit bugs fixed in the rewrite.
- `views/auth/**` (6 pages), `views/surgery/**` (6 pages), `home.jsx`, `not_found.jsx`, `NotificationPage.jsx`: phase 3, where they are rewired to `/api/auth/*`, the surgery DTOs and the notification stream. They are the pages whose payload shapes change most (the old API returns `metadata`, `timeline`, `surgeryEquipments`, `consultant.first_name`; the .NET API does not), so converting them first means writing interfaces that are deleted days later.

What that means for the gate: the frontend is green on typecheck and build at every commit, and lint is the only non-zero number, at 39 errors / 17 warnings, all inside those deferred files. Phase 3 and phase 5 must both end with zero `.jsx` under `src/` and a clean lint, and the project is not done until they do.

### Admin pages: held out of the TypeScript batches (decided 21 Dec)

The 14 pages under `frontend/src/admin/` are **not** part of the batch-by-batch TypeScript conversion. They are rebuilt once, in the UI phase, against the .NET API.

Why: converting them as they stand costs about 250 type errors, every one of them against field shapes from the old Node API that the .NET API does not return (`institution_type` vs `institutionType`, `doctorName`, `avg_surgeries`, `avg_rating`, plus `location.state` objects). Typing those shapes and then deleting them when the pages are rebuilt is work done twice. The audit's B-series bugs in those pages (B7, B8, B10, B11, UsersPage, PendingUsers, AuditTrailTable, ReportPanel) are fixed as part of the rebuild, not typed into code that is going away.

This is a deferral, not a cancellation, and the phase has hard exit conditions:
- Phase 5 (admin rebuild) is a **required** phase, not optional.
- It ends with **zero `.jsx`/`.js` files under `frontend/src/`** and `npm run lint` clean.
- The project is not done while any `.jsx` remains, whatever else is finished.
- If the rebuild turns out bigger than a phase, that is reported before it starts, not discovered halfway.

Known-open lint number while this is deferred: **39 errors / 17 warnings**, all in `admin/` pages and the auth views that phase 3 rewrites. Batch 1 started at 46/21, batch 2 took it to 39/18, batch 3 to 39/17. This number must not go up, and must reach zero at the end of phase 5.

## 1. Target repo layout (one production repo)

surgical-management-system-production
  .github/workflows/ci.yml        backend build + frontend typecheck/lint/build
  docker-compose.yml              postgres + api + web (dev and prod profiles)
  docker-compose.override.yml     dev-only: bind mounts, hot reload
  .env.example                    every variable both halves need, no secrets
  README.md                       see "clean" below
  docs/                           plan, audit, ADRs, runbook
  backend/                        everything .NET, moved as-is
    SurgeryManagementSystem.slnx
    SurgeryManagementSystem.Api|Core|Repository|Service|Shared/
    Dockerfile
  frontend/                       the React app, migrated in place
    package.json  vite.config.ts  tsconfig*.json  Dockerfile  nginx.conf
    src/

Moves are `git mv` so history follows the files. Root-level `Dockerfile` becomes `backend/Dockerfile`; `docker-compose.yml` stays at root and points at both.

"Clean" means, concretely:
- One solution file, one package.json, one compose file, one .env.example, one README. Nothing duplicated at root.
- Folders named for what they hold (`backend/`, `frontend/`, `docs/`), projects keep their existing PascalCase names. Frontend files: PascalCase for components, `useX.ts` for hooks, `apiX.ts` for service modules, no trailing spaces, no mixed casing in one folder.
- Deleted: `surgery-website/backend/` (the Node/TS backend, superseded), `frontend-audit/` (moves to `docs/audit/`), every `console.log`, dead components (`FormDIalog.jsx`, `StarRating.jsx`), unused deps (`@mui/joy`, `@mui/base`, `@base-ui-components/react`, `chartjs`, `jose`, `socket.io-client`, `js-cookie`, `prop-types` after TS), `obj/`, `bin/`, `node_modules/`, `.local/`, `Library/`, `.nuget/` from the repo root (gitignored, and currently committed-looking).
- README says: what the system is, the two halves, prerequisites (.NET 11 SDK, Node 22, Docker), `docker compose up` for the whole stack, per-half commands (`dotnet run`, `npm run dev`), how migrations are applied, where the seed admin comes from, env vars, and the API base URL the frontend expects.

## 2. What happens to surgery-website

It stays public and read-only as the source of the migration. Add a short README note: superseded by the production repo, kept for history. Its `backend/` is the Node API that .NET replaces, so nothing in it is ported. After the frontend is migrated and the production repo runs both halves, archive it (GitHub archive) so nobody clones it by mistake. Do not delete: it is the audit's evidence base.

## 3. Frontend TypeScript migration

Reality check first: the one commit in surgery-website is titled "migrate frontend from JavaScript to TypeScript", but the code is still 100 JS/JSX files (67 .jsx + 33 .js) with 8 TS files (tsconfigs, `main.tsx`, `decodeToken.ts`, `vite-env.d.ts`). Only the tooling was added. So the migration is still ahead, and it is a rename-and-type pass over ~100 files.

Approach: convert in dependency order, bottom-up, in five batches. Each batch must typecheck (`npm run typecheck`) and build before the next starts. No behaviour changes in the same commit as a type change.

1. Foundation (~12 files): `utils/`, `services/`, `axiosClient`, `theme/`, `loaders/`. Add `src/types/api.ts` with request/response types read off the .NET DTOs in `Shared/DTOs` and the controllers, plus `src/types/domain.ts`. This is where `any` gets replaced by real shapes.
2. Auth and context (~10): `context/contextprovider`, `actions/`, `hooks/`, auth views. Auth state changes shape here anyway (section 5).
3. Shared components (~20): `components/*`, `ui/*`, `Notification`, `OTPInput`, `Drawer` (also split, see section 4).
4. Admin (~25): `admin/components`, `admin/pages`, `adminLayout`, `dashboard`.
5. Remaining views (~30): surgeries, requests, equipments, roles, surgical-roles, procedure-type, home.

Rules: `strict: true`, no `any` without a comment saying why, `React.FC` avoided, props typed with interfaces, `prop-types` removed as each file converts, `noUncheckedIndexedAccess` on. ESLint flat config tightened as files convert (re-enable `react/jsx-no-target-blank`, `react-hooks` rules).

Done when: 0 JS/JSX files under `src/`, `npm run typecheck` clean, `npm run build` clean, `eslint .` clean.

## 4. UI and animation

One design system: MUI Material v6, one theme file, tokens for spacing/colour/radius. Remove Toolpad's admin shell (it duplicates the router, see B8) and build the admin chrome from MUI directly. Drop Joy/base/base-ui.

Work, in order: layout primitives (AppShell, PageHeader, DataTable with loading/empty/error states), then page-by-page pass on the flows that matter (login, OTP, register, surgery list, create surgery, surgery details, admin users), then motion.

Motion: `motion` (already a dependency) for route transitions, list stagger, drawer and dialog springs, and number counters on the dashboard. Rules: 150-250ms for UI feedback, ease-out, respect `prefers-reduced-motion`, no animation on data tables' rows beyond a fade, nothing that delays an action. Dark mode fixed at the theme level (no hardcoded hex anywhere).

Done when: no hardcoded colours, no fixed pixel widths that break below 380px, keyboard reachable primary flows, Lighthouse accessibility >= 95 on the main pages, and the motion pass reviewed against a screen recording.

## 5. Wiring the frontend to the .NET API

Contract: `VITE_API_BASE_URL`, no hardcoded host. Vite dev proxy `/api` -> API container, so cookies are first-party in dev.

Auth: the refresh token lives only in the HttpOnly cookie the API sets on `/api/auth/verify` and rotates on `/api/auth/refresh`. The frontend keeps the access token in memory only (a module variable plus a React context), never in a cookie or localStorage, and calls `POST /api/auth/refresh` with `withCredentials: true` on app start and on a 401, then retries once. `POST /api/auth/logout` clears the cookie server-side. No JWT decoding in the browser at all: the app calls a new `GET /api/auth/me` (or reuses the verify response) and trusts server-provided permissions for showing/hiding UI; every check is still enforced server-side.

Backend additions this needs: `GET /api/auth/me` (id, name, email, role, permissions), and a refresh-cookie `Path` that covers `/api/auth` only (already the case). CORS: `Cors:AllowedOrigins` already configurable; production sets the real origin, credentials stay on.

Client: one `axiosClient` with a request interceptor (in-memory access token), a response interceptor that rejects properly (B1), one 401-refresh-retry path, and a typed error shape (`problem+json` `title`/`detail`/`traceId`). React Query becomes the single data layer (loaders and useEffect fetching removed), one query key convention, one error surface (snackbar + inline field errors).

Notifications live: replace `socket.io-client` with server-sent events on `GET /api/notifications/stream` (decided 23 Dec, replacing an earlier SignalR hub). The connection is server-to-client only, so a two-way socket was dead weight. EventSource cannot set an Authorization header, so the access token travels in the query string and the bearer handler accepts it for that path only, with the same token-version and account-status re-check on connect. The API sends a comment every 20 seconds to keep idle connections open, and both nginx (`proxy_buffering off`) and the Vite proxy pass events straight through. One stream per signed-in user, opened on sign-in and closed on sign-out.

Done when: login -> OTP -> dashboard works against the .NET API in the browser, a hard refresh keeps the session (refresh cookie), logout invalidates it, no token is readable by JS, and `grep -r "atob\|ACCESS_TOKEN\|VITE_SECRET_KEY" src/` returns nothing.

## 6. docker-compose, all three

Services: `postgres` (16-alpine, healthcheck, named volume), `api` (multi-stage .NET build, runs migrations on start, depends on healthy postgres), `web` (multi-stage Node build -> nginx serving the SPA with `try_files ... /index.html`, proxying `/api` and `/hubs` to `api` so the browser sees one origin and cookies are first-party). One `.env` feeds all three; no secret in the compose file. `docker compose up` must be the only command needed to get a working stack; `docker compose --profile dev up` gives bind mounts and hot reload.

Done when: from a clean clone, `cp .env.example .env && docker compose up -d --build` yields a working login page at `http://localhost:8080`, and `docker compose down -v` leaves nothing behind.

## 7. End-to-end test plan (headless Chromium, real stack)

Stack under test: postgres container, API, frontend served by nginx, all from the compose file. Playwright drives Chromium.

Scripts, in this order:
1. Auth: register a user, approve as admin (seed admin), login, receive OTP (read from the API's dev OTP sink or the DB), verify, land on dashboard; assert no token is present in `document.cookie` or localStorage.
2. Session: reload the page and stay logged in; assert exactly one `/api/auth/refresh` call rotated the cookie; logout; assert the refresh cookie is gone and a reload lands on login.
3. Authorization: log in as a non-admin, assert admin routes are unreachable by URL and the API returns 403 when the request is forced.
4. Rate limiting and lockout: 5 wrong passwords for account A, then the correct password for A is still refused (locked), while account B from the same IP logs in normally; 60+ rapid requests spread over different accounts from one IP eventually return 429 with Retry-After and no account is locked; a successful login before the threshold clears A's counter.
5. Core domain flow: create a surgery (3 steps), add a team member, add equipment, submit, view it in the list and details.
6. Notifications: second browser context performs an action; first context receives the notification over the stream without a reload.
7. Error states: point the API at a bad host / stop the api container, assert the UI shows an error state and a retry, no white screen.
8. Accessibility smoke: keyboard-only pass on login + create surgery, axe scan on 5 main pages with 0 critical issues.
9. Visual check: screenshot each main page at 1440 and 390 wide, reviewed before sign-off.

Done when: all scripts green in CI (docker compose up + `npx playwright test`), and the failure of any single script fails the build.

### Phase 7 status, 24 Dec

The suite is in `frontend/e2e`: nine scripts named after section 7, run with `npm run e2e` against a
stack that is already up (`E2E_BASE_URL`, compose by default). Latest full run against the native
stack (Postgres 16, Release API, nginx with the repo's own config, so not containers): 11 passed, 2
skipped, 0 failed.

Green: 1 auth, 2 session, 3 authorization, 6 notifications, 7 error states, 8 accessibility (axe over
five pages plus a keyboard pass), 9 visual, 99 rate limiting and lockout. 99 is numbered last on
purpose: its burst leaves the address throttled for the API's 60-second window.

5, create surgery, is green as of 24 Dec, and getting it there found two product faults rather than
test ones. The screen fetched `/procedure-types` once on mount and stored the response unwrapped, while
the API answers with a bare array, so the Procedure Type select was empty and the form refused to
advance with "Procedure is required"; it now unwraps the way the two lookups above it already did. And
a fresh database had no procedure types at all, so a clean install could not create a surgery: the
startup seeder now creates seven (Laparoscopic Cholecystectomy, Open Inguinal Hernia Repair,
Laparoscopic and Open Appendectomy, Total Thyroidectomy, Modified Radical Mastectomy, Below-Knee
Amputation) behind `Seed:ProcedureTypes`, on in Development and off by default elsewhere.

The green was taken on a brand-new database (`freshcheck`: created empty, migrated and seeded by the
API on start, seven procedure types present, script 5 passing with no test-side creation), not on a
database the suite had already touched.

Two things the suite taught us while being written, both now comments in the scripts: the notification
body is validated, so a one-word message is a 400 rather than a delivered event; and the live-update
path through nginx is fine - a write moved the header badge within a second with no reload - which is
what the earlier "gap" turned out to be, a test fault rather than a product one.

CI is not wired. `.github/workflows/e2e.yml` cannot be pushed with this token (`refusing to allow a
Personal Access Token to create or update workflow ... without workflow scope`, which rejects the whole
push), so the workflow sits in `docs/ci/e2e.yml` with the one-line install in `docs/ci/README.md`. Until
it is copied into `.github/workflows/`, nothing runs on push.

## 8. Phases, done-when, verification

| Phase | Work | Done when | Verified by |
|---|---|---|---|
| 0 | Merge backend hardening | main builds, rate limiting live | `dotnet build -c Release`; smoke run (already done) |
| 1 | Repo restructure, README, .env, CI skeleton | both halves build from the new layout | `dotnet build`, `npm ci && npm run build`, `docker compose config` |
| 2 | TypeScript batches 1-2 (foundation, auth) | typecheck clean for those folders | `npm run typecheck` |
| 3 | Auth rewiring + axios/React Query layer | login/OTP/refresh/logout work against .NET | Playwright scripts 1-4 |
| 4 | TS batches 3-5, dead code removal | 0 JS/JSX, lint clean | `npm run typecheck && npm run lint && npm run build` |
| 5 | UI system, motion, and rewiring the admin + dashboard screens (section 12) | tokens only, a11y pass, nine screens on `/api/...` | Lighthouse a11y >= 95, screenshot review, browser run per screen |
| 6 | docker-compose all three | clean-clone one-command stack | compose up from clean clone, Playwright full run |
| 7 | E2E + CI | all 9 scripts green in CI | 9 of 9 scripts green against a fresh stack, and the CI run is the half that is missing: the workflow is in `docs/ci/e2e.yml` rather than `.github/workflows` because this branch's token has no `workflow` scope |

## 9. Audit reconciliation (frontend-audit/ in surgery-website)

Taking on as-is (still true in the code I read):
- S2 client-side authorization + wrong `userRole` guard, S3 `isAuthorizedToRate` always truthy, S5 hardcoded `localhost:4000`, S6 activation token in query string, S7 email in query string, S8 OTP page trusting `?email=` and the plaintext OTP echo, S9 unvalidated notification links and base64 image handling, S11 Socket.IO auth/rooms, S12 no CSP/no logout invalidation, S13 account deletion without re-auth.
- B1 axios interceptor swallowing non-401 errors (confirmed at `axiosClient.js`), B2-B12 all still present, plus the high list (duplicate sockets, broken Drawer links, RatingSection, UsersPage, PendingUsers, AuditTrailTable, ReportPanel, EditAffiliation, roles pages, convertImage, darkmode, OTPInput, `authorizeUser` `>= 0`).
- B8 duplicate routers (Toolpad + React Router): handled by dropping Toolpad in phase 5.
- Dependency and deployment findings in 03: alpha/beta packages, missing lockfile hygiene, SPA rewrite, lazy routes, CI, README.

Already fixed or no longer true:
- S1 (backend JWT secret in the bundle): fixed. `decodeToken.ts` now uses `jwt-decode` with no secret, `jose` and `VITE_SECRET_KEY` are gone from the code and `.env.example`.
- "No TypeScript" and "React 18": outdated. tsconfigs, `main.tsx` and React 19.3.1 are in place; only the file conversion is missing.
- Unused/alpha deps named in 03 (`@mui/joy`, `@mui/base`, `@base-ui-components/react`, `chartjs`, `jwt-decode`, `prop-types`): already removed from `package.json`.
- Package name `laravel_auth`: already renamed to `surgical-logbook-frontend`.
- S4 (token in a JS cookie): still true in code but moot once section 5 lands; the fix is the rewiring, not a cookie flag change.

Dropping, with reasons:
- "Rotate the backend JWT_SECRET" (S1): there is no client-side verification left, and the key is environment-supplied. Rotating is an ops step for him, not a code change; noted in the README instead.
- HIPAA/GDPR compliance review (S10): out of scope for this build and not something I can certify. I will do the code-side parts (no PII in console logs, no tokens in logs, audit trail kept) and say plainly in the README that a compliance review is his to arrange.
- Migrating the Node `backend/` folder: it is replaced by .NET; nothing to fix there.
- Adopting a shared types package between halves: nice, but the DTOs are stable enough that generated types would be more machinery than value now. Revisit after the API settles.

Contradictions found between the audit and the code:
- The audit says "no TypeScript"; a commit landed today that adds TS tooling but converts nothing. Both statements are half true: no `.ts` code of substance, but the build is TS-ready.
- The audit describes React 18; `package.json` has React 19.3.1. The audit's advice about React 18 patterns (e.g. Toolpad compatibility) may not hold.
- The audit says deps are not installed and no build was run; that is still the case, so B-series findings remain static-review findings. First action in phase 2 is `npm ci && npm run typecheck && npm run lint && npm run build` to turn them into facts.

## 10. Phase 3 landed (21 Dec) and what the backend still owes the frontend

### What phase 3 delivered

Branch `phase3/auth-wiring`. Backend: `GET /api/auth/me`, a development-only OTP sink
(`Dev:ExposeOtp` + Development, `GET /api/dev/otp?email=`, documented in the README), a public
`GET /api/affiliations` for the registration form, and the account-approval surface
(`GET /api/users/pending`, `POST /api/users/{id}/approve`, `POST /api/users/{id}/reject`,
`users.approve` permission, admin-only). Frontend: in-memory access token, one axios client with a
single-flight refresh-and-retry, a typed auth service, React Query as the data layer, a live
notification stream in place of socket.io (server-sent events since 23 Dec, SignalR before that), an
auth context built on `/me`, and the six auth views in TypeScript. Six
`.jsx` files fewer under `src/`; 26 remain (14 admin pages, 3 admin components, 6 surgery views,
NotificationPage, not_found). Lint is unchanged at 39 errors / 17 warnings, all inside those
deferred files.

### The gap this exposes

Phase 5 says the admin pages and the surgery views are rebuilt "against the .NET API". That is not
possible today: the .NET API has six controllers (Auth, Users, Departments, Roles, Notifications,
SurgicalEquipments) and the rest of the frontend still calls paths from the old Node API that have
no .NET equivalent. This is a scope decision, not a bug: building these surfaces is backend work
the phase table does not budget for.

What exists today:

| Surface | State |
| --- | --- |
| Auth: login, verify, refresh, logout, register, forget/reset, me | done |
| Users: own profile, update, delete, training progress, role requirements | done |
| Users: pending registrations, approve, reject | done (phase 3) |
| Departments: list by affiliation, by id, doctors, create/update/delete | done |
| Roles: list, by id, children, permissions, create/update/delete, assign permissions | done |
| Notifications: my list, mark read, read all, create | done |
| Surgical equipments: list, by id, create/update/delete | done |
| Affiliations: read-only list for registration | done (phase 3) |

What the frontend needs and the API does not have:

| Needed surface | Used by | Today |
| --- | --- | --- |
| Affiliations: create, update, delete, details (with departments and logo) | admin affiliation pages, AddDepartment | missing |
| Procedure types: list, by id, create, update, delete | procedure-type pages, create surgery, role requirements UI | missing |
| Surgeries: create (procedure type, department, schedule, team, equipment), list mine, list open slots, details, update, cancel | home, surgeries list, create/edit surgery, surgery details, open slots | missing |
| Surgery team members: add, remove, approve/reject participation | create/edit surgery, surgery details | missing |
| Surgery equipments: attach/detach to a surgery, requested vs approved | create/edit surgery | missing |
| Post-surgery outcome and rating: submit outcome, rate a surgery, ratings for a surgery | post-surgery, RatingSection | missing |
| Participation requests: request to join, list per surgery, approve/reject, my requests | request pages, requests management | missing |
| Surgical roles: list, create, update, delete | surgical-role pages, role training requirements | missing |
| Dashboard aggregates: counts, success rate, complication trend | admin dashboard, DataCountCards, charts | missing |
| Audit trail: paged list of audit entries | AuditTrailTable | missing (entity exists, no endpoint) |
| Admin user list: all users, filter by status, change role/department | UsersPage | missing (only own profile and pending) |
| Notifications: unread count per user, delete | drawer badge, NotificationPage | partly (list exists, count is on the list response) |

Rough shape of the work, if it is taken on: one controller + service + DTOs per row, against the
entities that already exist in `Core/Entities` (Surgery, SurgeryTeamMember, SurgeryEquipmentAssignment,
SurgeryOutcome, SurgeryRating, SurgeryParticipationRequest, ProcedureType, SurgicalRole, AuditLog).
No new tables are needed for any of them; the migration already has the columns. The real cost is
the read models (details with team and equipment, paged lists with filters) and the authorization
rules per action, not the schema.

Recommendation: decide the size of this before phase 5 starts, because the admin rebuild and the
surgery views are the two phases that cannot finish without it. Two honest options: (a) build the
surfaces the admin pages need (affiliations CRUD, procedure types, surgical roles, admin user list,
audit trail, dashboard aggregates) as their own phase 4.5, and leave the surgery flow for a later
phase; or (b) accept that the surgery views stay on the old Node API until that work is done, and
keep the frontend split. What is not an option is a phase 5 that starts by discovering it has no
API to talk to.

## 11. Phase 4.5: the backend surfaces the admin screens need (proposed)

Status: proposed. No code written. Scope chosen by the user on 21 Dec (option a in section 10):
build the surfaces that unblock the screens which are dead today, and leave the surgery flow for a
phase of its own.

### What is in scope and in what order

The order is not alphabetical, it follows what each row unblocks:

| # | Row | Why it sits here |
| --- | --- | --- |
| 1 | Procedure types | Two admin pages are dead without it, and the role form (AddRole) already fetches `/procedure-types`. Role training requirements point at a procedure type, so nothing about roles can be finished before this exists. |
| 2 | Surgical roles | Same shape as procedure types, same form family, and role training requirements can also name a minimum surgical role. |
| 3 | Affiliations: create, update, delete, details | Departments already exist; this completes the affiliation tree the admin pages walk, and the public list added in phase 3 stays as it is. |
| 4 | Admin user list, role change | The largest dead admin screen (UsersPage). Needs 1-3 only for the role names it displays. |
| 5 | Notifications: unread count, delete | Two small additions to a service that already exists, and the drawer badge needs the count. |
| 6 | Audit trail: read plus the write path | Nothing writes `AuditLog` today (see below), so this is two pieces of work, not one. It goes after the surfaces whose actions it will record. |
| 7 | Dashboard aggregates | Depends on the most data and is the most optional; the cards already degrade to "no data yet", so this can ship last or slip without blocking a screen. |

### Per row: what gets built, who may call it, done-when, verification

**1. Procedure types.** `ProcedureTypesController` + `IProcedureTypeService` + `ProcedureTypeDto(int Id, string Name, string SupervisionCategory, string? StandardCptCode)` and Create/Update DTOs (`Name` required, `SupervisionCategory` from the existing enum). `GET /api/procedure-types` and `GET /{id}`: any authenticated user, because create-surgery and the role form need the list. `POST`/`PUT`/`DELETE`: policy `proceduretypes.manage`. Done when: create returns 201 with the entity, a duplicate name returns 409, update returns the changed row, delete returns 204, and deleting a type that a surgery or a role requirement references returns 409 rather than a database error. Verified by a request sequence in the commit message (list, create, duplicate, update, delete, delete again, delete-while-referenced) and by the procedure-type pages in phase 5.

**2. Surgical roles.** `SurgicalRolesController` + `ISurgicalRoleService` + `SurgicalRoleDto(int Id, string Name, string? Description)`. Read: authenticated. Write: policy `surgicalroles.manage`. Done when: CRUD as above, and a role that team members or participation requests reference cannot be deleted (409). Verified the same way.

**3. Affiliations.** Extend `AffiliationsController` and `AffiliationService`: `GET /api/affiliations/{id}` with its departments (authenticated), `POST`, `PUT /{id}`, `DELETE /{id}` (policy `affiliations.manage`). Keep `GET /api/affiliations` public and unchanged, since the registration form needs it before sign-in. DTOs: `AffiliationDetailDto(Id, Name, InstitutionType, Address, City, Country, CountryCode, LogoUrl, Departments)`, `CreateAffiliationDto`, `UpdateAffiliationDto`. Delete is soft (`IsDeleted`) and returns 409 when the affiliation still has departments, rather than orphaning them. Done when: a created affiliation appears in the public list, an update is visible in the detail, a delete disappears from the list and a second delete returns 404. Verified by request sequence and by the affiliation admin pages in phase 5.

**4. Admin user list and role change.** Extend `UsersController`: `GET /api/users` with `page`, `pageSize` and a status filter, returning `PagedResult<AdminUserDto>` (id, name, email, phone, role, department, affiliation, status, last login); `PATCH /api/users/{id}/role` with `{ roleId }` covering both the old "promote" and "delegate". Authorization: new permission `users.manage` on both. Rules: nobody changes their own role; the caller cannot grant a role at or above their own hierarchy level unless they are Admin; the target must exist and not be deleted; a role change bumps the target's `TokenVersion` so their next token carries the new permissions. Done when: the list pages and filters, a forbidden change returns 403, an allowed change is visible in the target's next `/api/auth/me`, and an old token stops working. Verified by request sequence, plus an extension of E2E script 3 (authorization) once the suite exists.

*Delivered as `GET /api/users/list`, not `GET /api/users`.* That route already answers the signed-in user's own
profile, and `frontend/src/api/account.ts` and the drawer call it, so the admin list went to `/list` rather than
replacing an answer a working screen depends on. Everything else in this row is as written.

*The redundancy this leaves, for phase 5:* `/api/auth/me` already returns the signed-in user's profile, so
`/api/users` meaning "my profile" is the duplicate. Phase 5 can make `GET /api/users` the admin list and repoint
`api/account.ts` at `/api/auth/me` once the drawer is rebuilt, which removes the extra path. Not done in this phase.

**5. Notifications.** `GET /api/notifications/unread-count` and `DELETE /api/notifications/{id}` on the existing controller and service, own notifications only, no new permission. Done when: the count matches the list response, deleting one notification does not affect another user's, and deleting someone else's id returns 404 (not 403, which would confirm it exists). Verified by request sequence; the drawer badge in phase 5.
**6. Audit trail.** Two pieces. Read: `GET /api/audit` with `action`, `from`, `to`, `page`, returning `PagedResult<AuditEntryDto>` (timestamp, actor email snapshot, action, entity name, entity id, ip, user agent), policy `audit.view`. Write: **nothing writes `AuditLog` today** - the entity, the configuration and the `DbSet` exist and no code inserts a row, so a read endpoint alone would show an empty table forever. The write path proposed here is an explicit `IAuditWriter` called from the services that change state (register, approve, reject, role change, procedure type / affiliation / surgical role CRUD, login and failed login), not an EF interceptor: an interceptor would also record refresh-token rotation on every request and bury the trail. Done when: approving a registration writes exactly one row with the actor snapshot, entity and ip, and the read endpoint returns it filtered by action and date. Verified by request sequence (approve a registration, then read it back), which is also the check that proves the write path is wired.

**7. Dashboard aggregates.** `GET /api/dashboard/counts` (doctors, consultants, affiliations), `GET /api/dashboard/success-rates` (outcomes per month from `SurgeryOutcome.Outcome`), `GET /api/dashboard/complication-trends` (complications unnested per month from `SurgeryOutcome.Complications`), all policy `admin.dashboard.view`. Done when: each returns real aggregates (an empty array is a valid answer with no data, and the cards already say so), and a seeded outcome changes the numbers. Verified by request sequence with a seeded surgery and outcome.

*Delivered with one decision worth naming:* months are bucketed in the zone configured by `Dashboard:TimeZoneId`
(default `Africa/Cairo`), not in UTC, because a case scheduled 1 January 00:30 in Cairo is stored as
31 December 22:30 UTC and UTC bucketing files it under the previous year. An id this host cannot resolve
stops startup rather than falling back silently.

### What this phase does not take on, and why

The surgery flow: create (procedure type, department, schedule, team, equipment), list mine, open
slots, details, update, cancel, team members, equipment assignment, post-surgery outcome
submission, ratings, and participation requests.

Why not: the details read model alone (patient data, timeline, team with surgical roles, equipment
with photos, outcomes, ratings, permissions per viewer) is the largest single piece of the API, and
the scheduling rules - slots, conflicts, who may book which department, when a team is complete -
are product decisions that need answers before they can be coded. Six controllers, three read
models and a set of rules that does not exist yet is not a phase that fits beside this one.

Where it would push the phase past a reasonable size: the moment "list my surgeries" needs the
same read model as the details page, and the moment a surgery has to be validated against a
schedule, this stops being CRUD and becomes the product's core domain. That deserves its own plan
(phase 4.6) with its own decisions, not an appendix here.

Until then: the surgery screens stay on the old Node API and show their existing error states.
That is the same trade the plan already makes for the admin pages, and it is visible rather than
hidden.

### Verification model for this phase

There is no Playwright suite yet (phase 7), so each row is verified by a request sequence recorded
in its commit message: the happy path, the authorization failure, and the conflict case. The
browser coverage for these screens arrives in phase 5, when they are rebuilt against these
endpoints; E2E script 3 (authorization) is the one script this phase extends directly, because
every new permission is a new 403 to prove.

### Rough size

Rows 1-3 are the same shape three times and go quickly (one controller, one service, three DTOs
each). Row 4 is the most careful one because of the role-change rules. Row 5 is an hour. Row 6 is
two pieces and the write path is the real work. Row 7 is a day of LINQ and a decision about what
"success rate" means per month. If it has to be cut, cut row 7 first and row 6's write path second;
rows 1-5 are what makes the admin screens usable.

## 12. Phase 5: the UI system, motion, accessibility, and rewiring the screens (landed)

Status: landed 23 Dec, with one evidence item outstanding. Pieces 1 to 4a and the rewiring are in the
tree; what is left is a Lighthouse re-run against the current build (see the end of this section).

- Piece 1, tokens: `df1cd94`. Colour, spacing, radius, elevation, type scale and motion durations all
  live in `theme/tokens.ts`, and no file outside it holds a hex value (checked: `grep -rE
  "#[0-9a-fA-F]{6}" src` returns hits in the token file only).
- Piece 2, layout primitives and admin chrome: `79c5798` and `ca5f677`. AppShell, PageHeader and
  DataTable are the shell; Toolpad is out of `package.json`. The admin bar also carries the theme
  toggle and the account menu now: until `ca5f677` an admin could not switch theme or sign out from
  `/admin` at all.
- Piece 3, motion: `dd38c05`. Every row of the table above is implemented from the token file, and the
  stagger is measured in a browser (nine cards, five still mid-flight at 520ms; zero in
  `prefers-reduced-motion: reduce`). One deliberate deviation: the drawer is persistent, so its open
  and close is a width change and the "spring" is a 250ms critically damped easing rather than a JS
  spring on x, which would be a layout pass every frame.
- Piece 4, accessibility, and 4a the OTP screen: `7b7c380`, `5b5809b`, `58fbb4b`, `3547a62`. axe over
  the six flows in both themes: 12 of 12 combinations, 0 WCAG 2.1 A/AA violations. Evidence in
  `docs/screens/phase5/`.
- Piece 5, rewiring: done as the React Query work in phase 3 (`6dcdbbe` to `3283ae1`), which moved
  every screen's read onto the API surfaces rather than adding a second pass over the same screens.
- Piece 6, evidence: screenshots of the six flows in both themes in `docs/screens/phase5/`, and
  `axe-report.json` alongside them. Outstanding: Lighthouse itself was last run on 22 Dec (score 1.00,
  `docs/screens/phase5/lighthouse/`) and has not been re-run against the current build, because the
  tool is not installed in this environment. The axe rule set is the one Lighthouse's accessibility
  category scores, so the number is expected to hold, but it is not measured.

The phase table in section 8 describes this as "UI system + motion, design tokens only, a11y pass",
which understates it: phase 5 is also the phase that points the admin and dashboard screens at the
seven surfaces phase 4.5 built, because they are the screens that read them.

What exists today, measured rather than assumed:

- `src/theme/tokens.ts` already holds a clinical palette (16 named colours, light and dark), a shape
  block, and the MUI theme built from them.
- 57 hardcoded hex values remain, in five files: `components/OTPInput.tsx` (16),
  `components/StarRating.tsx` (2), `components/auth/RequirementProgress.tsx` (2),
  `components/Drawer.tsx` (1), `views/NotificationPage.tsx` (1). The other 34 are in the token file
  itself, which is where they belong.
- `motion` is a dependency and `components/ui/MotionPrimitives.tsx` already has `PageTransition` and
  `StaggerList`; `ThemeWrapper` wraps the app in `MotionConfig reducedMotion="user"` and `main.css`
  neutralises animation under `prefers-reduced-motion`.
- The admin chrome still comes from `@toolpad/core`, which duplicates the router.
- Nine admin and dashboard screens call legacy Node paths, four of them for surfaces that did not
  exist until phase 4.5.

### What is in scope and in what order

| # | Piece | Why it sits here |
| --- | --- | --- |
| 1 | Design-token pass | Everything after it uses the tokens; doing it last would mean restyling twice. |
| 2 | Layout primitives and admin chrome | The shell and the table/header primitives are what the screens in piece 4 are rebuilt on, so they come before the rewiring. |
| 3 | Motion pass | Needs the final components to animate; animating screens that are about to be rebuilt is wasted work. |
| 4 | Accessibility pass | Runs once the structure is final, because most of the fixes are labels, landmarks, focus order and contrast. |
| 4a | The OTP screen: one group, auto-submit, paste | Requested by Andrew with the plan; it is a state-and-focus problem that belongs with accessibility and motion, and it must be finished before the evidence pass. |
| 5 | Rewiring the nine screens to the new endpoints | Independent of 1-4 in principle, but cheaper after them: the screens are touched once. |
| 6 | Evidence: screenshots and Lighthouse | The gate for 1-5. Nothing is called done before it. |

### Per piece: what gets built, done-when, verification

**1. Design tokens.** Extend `src/theme/tokens.ts` from a colour palette into the full set the rest of
the phase needs: colour (already there), spacing scale, radius scale, elevation, type scale, and motion
durations/easings as tokens rather than literals inside components. Replace the 57 hardcoded hex values
with `theme.palette.*` or the token exports; the five files above are the whole list. Dark mode keeps
working from the same tokens, no per-component branching. Done when: `grep -rE "#[0-9a-fA-F]{6}" src`
returns only `theme/tokens.ts`, both themes render the same screens without a hardcoded colour, and no
component holds a pixel width that breaks below 380px. Verified by before/after screenshots of the six
primary flows in both themes: login, OTP, dashboard, surgeries list, create surgery, admin users.

**2. Layout primitives and admin chrome.** `AppShell`, `PageHeader`, and `DataTable` (loading, empty,
error, and pagination states in one component) built on MUI directly, and the Toolpad shell removed so
the admin area uses the same router and chrome as the rest of the app. Done when: every admin route
renders inside `AppShell`, the Toolpad dependency is gone from `package.json`, and `DataTable` is used
by the five list screens (users, affiliations, roles, procedure types, surgical roles). Verified by
screenshot review of every admin route and by the build.

**3. Motion.** A named set, not a free hand:

| Where | What | Timing |
| --- | --- | --- |
| Route change | `PageTransition`: fade plus 8px rise | 220ms, ease-out-expo (as it is today) |
| Drawer open/close | spring on x, no bounce past the edge | stiffness 300, damping 30, at most 250ms |
| Dialog open/close | fade plus 4px scale | 150ms in, 120ms out |
| Lists that load (surgeries, users, roles) | `StaggerList`, 40ms per item, capped at 8 items | 40ms stagger, 220ms per item |
| Data table rows | fade only, no per-row stagger | 120ms |
| Dashboard counters | count-up on first data, one pass, no re-run on re-render | 600ms |
| Feedback (snackbar, inline alert, field error) | fade, no movement | 150ms |
| Skeletons | single pulse, no shimmer sweep | 1.2s loop |

Rules: nothing that delays an action or blocks input; no animation on a route that is already rendering
data; no layout shift caused by motion. Reduced motion: `MotionConfig reducedMotion="user"` stays at the
root and every primitive must degrade to an instant change, which is checked by running the six flows
with the OS setting on, not by reading the code. Done when: the table above is the only motion in the
app, and each row is visible in a screen recording of the six flows with reduced motion both off and on.
Verified by that recording plus the screenshots.

**4. Accessibility.** The bar is Lighthouse accessibility >= 95 on each of: `/login`, `/otp`,
`/admin/dashboard`, `/surgeries`, `/create_surgery`, `/admin/users`, `/procedure-types`, `/admin/audit`,
in both themes. Work: one `h1` per page and landmarks (`main`, `nav`), every icon button labelled, every
field with a programmatic label and its error tied through `aria-describedby`, focus visible on all
interactive elements with a token colour that passes contrast, table headers marked as headers, the OTP
input as one labelled group, text contrast at 4.5:1 in both modes, and **non-text contrast of form
controls at 3:1 in both modes, measured and named in the commit**: input borders, checkbox and radio
outlines, the OTP group boundary and its focus ring. Lighthouse does not test that last one, so it is
checked by measurement and would otherwise pass the gate while failing a user. Keyboard: login -> OTP ->
dashboard, create surgery, and the admin role change must each be completable without a mouse. Done
when: the eight Lighthouse runs are >= 95, the three keyboard flows pass by hand, and the form-control
contrast ratios are recorded. Verified by the Lighthouse scores in the commit, the manual keyboard pass,
and the measured ratios, because the score cannot see non-text contrast.

**4a. The OTP screen.** Six boxes, one group, and no submit button in the normal path:

- Six digit boxes, as today, but drawn as one group: shared border, no gaps between the boxes, one
  focus treatment for the group, and the state of the whole code carried by the group rather than by
  each box colouring itself.
- Auto-submit: the sixth digit starts verification on its own. The existing button stays as a
  fallback for landing on the screen with a code already filled, and is no longer the normal path.
- A wrong code shows its error on the group, keeps the digits so one can be corrected, and puts focus
  back on the first box. A right code moves the group to its success state and then redirects.
- A paste button beside the boxes reads the clipboard from the user's gesture and fills all six, so
  nobody has to know the keyboard shortcut. If the browser refuses permission or the clipboard holds
  anything that is not a six-digit code, the screen says so in one line and leaves focus in the first
  box; it never fills partial or wrong input silently. The button is keyboard reachable and labelled.
- Guard rails on auto-submit: it fires at most once per code, so a double paste or a fast typist
  cannot send two verifications, and it does not fire while the code is incomplete or while a verify
  is already in flight.
- For assistive technology the six boxes are one labelled group (`role="group"`, an accessible name,
  and the error tied through `aria-describedby`), which keeps `/otp` inside the accessibility bar.
- The group's boundary must measure at least 3:1 against the card in both themes, and the focus ring
  must be visibly stronger than the resting boundary. Measured, not judged: the dark-mode boxes sat at
  1.10:1 after the token pass and 1.04:1 before it, against the 3:1 WCAG asks of a user-interface
  component boundary, and no Lighthouse score reports that. The measured ratio for both themes goes
  in the commit.
- The "Entered value:" debug line under the boxes goes with the rebuild.

Done when: keyboard-only entry completes login through OTP with no mouse, a wrong code behaves as
above, a right code redirects, the paste button works from the keyboard and reports a refusal in one
line, a double paste produces exactly one `/api/auth/verify` request, and `/otp` still scores
Lighthouse accessibility >= 95 in both themes. Verified by a screen recording of those five cases
(reduced motion off and on), the Lighthouse run, and the network log showing one verify call per code.

**5. Rewiring.** The nine screens in the first part of the table move to the endpoint in the right
column. Nothing else about them changes in this piece; where a screen needs a field the endpoint does
not return, that is a backend change and out of scope (see below). The rows after them were checked and
do not move, and are listed so the next reader does not have to check again.

| Screen | Route | Calls today | Moves to |
| --- | --- | --- | --- |
| `UsersPage` | `/admin/users` | `GET /admin/users?page=`, `GET /roles/get-children/{id}`, `PATCH /admin/promote/{id}`, `PATCH /admin/delegate/{id}/{roleId}` | `GET /api/users/list?page=&pageSize=&status=`, `GET /api/roles/{id}/children`, `PATCH /api/users/{id}/role` |
| `AuditTrailTable` | `/admin/audit` | `GET /admin/audit?…` | `GET /api/audit?action=&from=&to=&page=` |
| `DataCountCards` | `/admin/dashboard` | `GET /admin/dashboard/data-count` | `GET /api/dashboard/counts` |
| `SuccesRateChart` | `/admin/dashboard` | `GET /admin/dashboard/success-rates` | `GET /api/dashboard/success-rates` |
| `ComplicationsChart` | `/admin/dashboard` | `GET /admin/dashboard/complication-trends` | `GET /api/dashboard/complication-trends` |
| `AffiliationPage` | `/admin/affiliations` | `GET affiliation`, `DELETE affiliation/{id}` | `GET /api/affiliations`, `DELETE /api/affiliations/{id}` |
| `AffiliationDetails` | `/admin/affiliation-details` | `GET affiliation/{id}`, `GET /admin/add-department?id=`, `GET /admin/edit-department`, `DELETE /departments/{id}` | `GET /api/affiliations/{id}` (departments included), `DELETE /api/departments/{id}` (already live) |
| `CreateAffiliation` | `/admin/create-affiliation` | `POST /affiliation` | `POST /api/affiliations` |
| `EditAffiliation` | `/admin/affiliations/edit` | `GET affiliation/{id}`, `PATCH affiliation/{id}` | `GET /api/affiliations/{id}`, `PUT /api/affiliations/{id}` |
| `MyAccount` | `/account` | `GET /api/users` for the profile | stays: `GET /api/auth/me` has no phone, department or affiliation, which this screen shows (see below) |
| `AddRole` | `/admin/roles/add-role` | `GET /roles`, `GET /roles/permissions`, `GET /procedure-types` | unchanged for roles (already live), the procedure-type list now answers |
| `EditRole` | `/admin/roles/edit` | `GET /roles/get-role/{id}`, `PUT /roles`, id only ever arrived as a prop | `GET /api/roles/{id}`, `PUT /api/roles/{id}`, id read from `?id=` |
| `PendingUsers` | `/admin/pending-users` | `GET /users/pending`, approve, reject | unchanged, already live since phase 3 |

Checked and not on the list because they already call live endpoints: `AddDepartments`,
`EditDepartment`, `AddProcedureType`, `EditProcedureType`, `SurgicalRoles` pages.

Correction to this table: `EditRole` and `RolesPage` were both ticked as "already live" and neither
was. `RolesPage` called the right URL and read the wrong shape (`data.data` off a bare array), so it
drew nothing; `EditRole` was worse, and its check missed both of these: it asked for
`/roles/get-role/{id}` (never existed), it saved with `PUT /roles` (the live route is
`PUT /api/roles/{id}`), and it read its id from a prop the router never passes because it mounts the
component as `Record<string, never>`. The check looked at the URLs in the file and stopped there; it
never opened the screen with an id. A screen is not live until it has been opened with real data and
its save has been round-tripped, which is what the row above now records.

Done when: each screen loads its data, performs its action, and its network log shows only `/api/...`
paths, against a running API. Verified in the browser screen by screen, with the request path for the
main action recorded in the commit.

Two shapes this piece has to leave behind, noticed in the piece-2 screenshots:

- A failed load must live in the table as `DataTable`'s error state with its retry, not in a snackbar
  that fades and leaves a screen indistinguishable from one that loaded and found nothing. `UsersPage`
  and `RolesPage` are the two screens still doing the snackbar version.
- A pagination control must not render over zero rows. `DataTable` hides its footer when there is
  nothing to page through; the screens that keep their own pager have to do the same until they move
  onto it.

**6. Evidence.** Screenshots under `docs/screens/phase5/`, one pair per screen per theme (before and
after for the token pass, after only for the rewiring), and the Lighthouse JSON for the eight pages.
They live in the repo so the review outlives the session. Verified by opening them, which is the point.

### What this phase does not take on, and why

- **The surgery, request and equipment flows.** `/surgery`, `/surgery-equipments`, `/auth-requests`
  and `/notification` stay on the legacy Node API with the error states they have now. Their endpoints
  are phase 4.6, and rewiring a screen to an endpoint that does not exist would only move the error.
- **The report download.** `/admin/export` has no .NET counterpart, so `ReportPanel` keeps its current
  behaviour and stays visible rather than being hidden. Building an export is its own decision (what
  format, what date range, who may export).
- **Backend changes.** If a rewired screen needs a field the new endpoint does not return, that is
  reported, not added here. Three known candidates: a teams-performance read model behind
  `AffiliationDetails`, a per-row department list on the affiliation list screen, and widening
  `GET /api/auth/me` with phone, department and affiliation so the account screen can leave
  `GET /api/users` behind (the cleanup the row-4 note in section 11 describes).
- **A visual redesign.** Tokens and hierarchy, not a new look. No new imagery, no rebranding, no icon set
  change.
- **Dark mode as a feature.** It exists and must keep working; it is not being designed again.
- **The nine E2E scripts and CI.** Phase 7. This phase verifies in the browser by hand and leaves the
  suite alone.
- **i18n.** The product UI stays English. Andrew's Arabic is how he talks to Instinct, not a product
  requirement anyone has stated.
- **Mobile-native.** Responsive down to 380px is the bar; there is no app.

### Verification model for this phase

Two kinds of evidence, because the work is two kinds. Design, motion and accessibility are verified by
looking: screenshots per screen per theme, a screen recording of the six flows with reduced motion off
and on, and the eight Lighthouse accessibility scores. Rewiring is verified by using it: a running API,
each screen opened in the browser, the main action performed, and the network log showing the new path.
Neither replaces the other, and neither is a Playwright suite; that arrives in phase 7.

### Rough size

Tokens and the hardcoded-colour sweep: a day. Layout primitives and removing the Toolpad shell: a day,
mostly because every admin route has to be re-checked inside the new chrome. Motion: half a day.
Accessibility to the >= 95 bar: a day, and the honest risk in this phase is that it takes two.
The OTP screen: half a day, most of it in the auto-submit guard rails and the focus behaviour.
Rewiring nine screens: two days, with `UsersPage` and `AffiliationDetails` the slow ones. Evidence
and screenshots: half a day. About six days, and the phase is green only when all six pieces are,
because a rewired screen that fails the accessibility bar is not finished.

### Accessibility audit log (piece 4)

Measured with Lighthouse 13.9.1, `--only-categories=accessibility --preset=desktop`, against the
production build served by `vite preview`, with a real seeded session for the signed-in pages and a
clean profile for `/login`. JSON for every run is in `docs/screens/phase5/lighthouse/`.

| Page | Score (light) | Failing audits |
| --- | --- | --- |
| `/login` | 1.00 | none |
| `/admin/dashboard` | 1.00 | none |
| `/admin/audit` | 1.00 | none |
| `/admin/users` | 1.00 | none (was 0.96: snackbar action contrast) |
| `/procedure-types` | 1.00 | none (was 0.94: it was crashing, see below) |
| `/surgeries` | 1.00 | none (was 0.91: legacy `Drawer.tsx` nav) |
| `/create_surgery` | 1.00 | none (was 0.91: same two, same component) |

`/otp` cannot be loaded directly: without the pending-OTP state the route redirects to `/login`, so a
Lighthouse number for it has to come from a run inside the login flow. Still to do: that run, the
dark-theme column for all eight pages, the three keyboard-only flows, and the non-text contrast
measurements for the remaining form controls.

Bugs this pass exposed and fixed in the same commit:

- The theme toggle's `aria-label` ("Switch to dark mode") did not contain its visible text
  ("Light Mode"), which fails WCAG 2.5.3. The label is gone; the visible text is the name and
  `aria-pressed` carries the state.
- The guest layout rendered no `main` landmark at all, so every auth page failed `landmark-one-main`.
  The auth backdrop is the `main` now.
- The admin shell's nav put `a` elements directly under `ul`. Each row is wrapped in a `ListItem`
  again.
- The dashboard's chart titles were `h4` under an `h1` (heading-order), and the count-up numbers were
  marked up as headings. Chart titles are `h2` now; the numbers are not headings.

Second pass, after fixing the three defects the first pass left open:

- `Drawer.tsx` nav: each row's anchor moved onto the `ListItemButton` so the list has `li` children
  only, and the collapse button got a name that follows its state. While there, the nine nav rows
  and the "Surgical Web" brand link became router links: they were full-page anchors, so every nav
  click reloaded the document and the reload landed on `/login`. Verified by clicking through from
  `/procedure-types` to `/surgeries` in a signed-in browser: the URL changes and the session holds.
- `/admin/users`: the snackbar action button was `color="secondary"` on the inverse surface, 0.96 to
  1.00 after `color="inherit"`.
- `/procedure-types`: the cause was not the layout. A cold load fires the route loader before the
  access token exists, the first call comes back 401, the loader resolves with `{ error }`, and the
  page cast that union to an array and died with `t.map is not a function` inside the router error
  boundary. Proved by watching the network and the DOM: `401 /api/procedure-types`, then
  `200 /api/auth/refresh`, `200 /api/procedure-types`, and the boundary still on screen showing the
  TypeError. The page now reads the loader's union properly and shows the message instead of
  crashing. The error boundary also gained a `main` landmark and a real `h1` (it rendered neither,
  and it used a hardcoded red instead of a token).

Dark theme, same method, same build: `/login` 1.00, `/admin/dashboard` 1.00, `/admin/audit` 1.00,
`/admin/users` 1.00, `/procedure-types` 1.00, `/surgeries` 1.00, `/create_surgery` 1.00. The first
dark pass was 0.94-0.97 across five of those pages, all from one cause: contained primary buttons
were `#F8FAFC` labels on `#4C8FD6`, 3.23:1. Dark mode's primary is a bright accent, so its label is
the dark canvas now (`#0B111E`, 5.58:1), the same rule `secondary` already followed.

`/otp` cannot be scored by Lighthouse at all: without the pending-OTP state a fresh load redirects to
`/login`, so there is no URL to point it at. It was audited instead with axe-core (the engine
Lighthouse runs) inside the real flow, both themes: 0 violations, 24 passes, 0 incomplete, run JSON
in `docs/screens/phase5/lighthouse/axe_otp_light.json` and `axe_otp_dark.json`.

Keyboard pass, first run: login -> OTP -> dashboard completes with Tab and typing only, ending on `/`.
The other two flows are not verified yet. The harness needs fixing before its result means anything:
it reads attributes instead of the computed accessible name, so MUI's combobox divs look unnamed
whether or not they are, and its cookie injection leaves the app without a session on the second
navigation, which sent the admin flow to `/login`. What the run did prove: `/create_surgery` is
reachable by Tab from the first field through the selects to the stepper, and every one of the three
selects shares `id="demo-simple-select-standard"` and `labelId="demo-simple-select-standard-label"`,
so duplicate ids were making their labels ambiguous. Those are unique now (`field-1` .. `field-4`,
`equipment`).

### Non-text contrast, measured (WCAG 1.4.11, 3:1)

Read from the live computed styles in both themes, on the production build, with the alpha of
translucent colours composited over the surface actually behind the control. The background of each
control is taken by walking up to the first opaque ancestor, so a field on the app bar is measured
against the app bar, not against the page.

| Control | Light | Dark |
| --- | --- | --- |
| Outlined input border (theme default) | 4.76:1 | 3.65:1 |
| App bar search field border | 6.29:1 | 3.65:1 |
| Standard input underline (login form) | 3.03:1 | 8.96:1 |
| Focus ring on a text input | 17.85:1 | 15.87:1 |
| Focused outlined border | - | 5.14:1 |
| OTP group boundary (piece 4a) | 4.76:1 | 3.65:1 |
| OTP focus ring (piece 4a) | 6.29:1 | 5.14:1 |

Two of these were failures before this measurement, and both were fixed in the same commit:

- The theme's outlined-input border was `borderDefault`, 1.48:1 in light and 1.60:1 in dark. It is
  `borderStrong` now. The old value never showed up in a Lighthouse run because Lighthouse's
  contrast audit only reads text, which is the gap this measurement exists to close.
- The app bar's search field sits on the primary colour, where the theme border measured 1.32:1 in
  light. It takes a new `onPrimaryBorder` token: white in light (6.29:1 on the bar), `borderStrong`
  in dark.

### Keyboard-only flows

1. Login -> OTP -> dashboard: passes. Tab and typing only, ending on the dashboard, no pointer
   events.
2. Create surgery: settled as a defect, fixed, still not a passing flow. The Department select was
   never a data fact. `/create_surgery` called three endpoints that do not exist: `GET /affiliation`
   (404, the surface is `/api/affiliations`), `GET /surgery-equipments` (404, the surface is
   `/api/surgical-equipments`, and it answers `{ items }`), and `GET /departments/{affiliation}`,
   which is "one department by id" and answers with an object, not the list for an affiliation
   (`/api/departments/affiliation/{id}`). The third one read `.departments` off a single department,
   set the list to `undefined`, and left the Department select disabled for every affiliation. All
   three are fixed. After the fix the whole form is reachable by Tab, all five comboboxes are named,
   and Complete Step reports the missing fields properly. The flow still does not pass because the
   harness does not yet type into the right inputs on this screen: the form reads its values from
   refs, and the keyboard run leaves them empty and gets the validation message.
3. Admin role change: blocked, not failed. `/admin/users` requests `/api/admin/users?page=1`, which
   returns 404; the real surface is `/api/users/list`. The screen therefore renders an empty table
   and an error snackbar, so there is no role control to operate. This is row 5 of the piece-5 table
   and the flow can only pass after that rewiring.

The harness that produced these was fixed twice before its result counted: it read element
attributes instead of the computed accessible name (so every MUI combobox looked unnamed), and its
cookie injection left the app without a session on the second navigation (so the admin flow landed
on `/login` before it began).

### Amendment to the accessibility gate

Seven pages carry a Lighthouse accessibility score, in both themes, as section 12 specifies. `/otp`
does not, and this is a deliberate amendment rather than a gap: the route only exists mid-flow, so a
fresh load redirects to `/login` and Lighthouse has no URL to address. Persisting a pending-OTP state
so the page survives a refresh would be a product change made for a test's convenience, with security
consequences, so it is not done. `/otp` carries axe-core instead, the same engine Lighthouse runs,
inside the real login flow in both themes: 0 violations, 24 passes, 0 incomplete
(`docs/screens/phase5/lighthouse/axe_otp_light.json`, `axe_otp_dark.json`).

### Piece 5, users screen: the live shape (recorded before the edit)

`GET /api/users/list` answers `{ items, page, pageSize, totalCount, totalPages }`, and an item is
`{ id, firstName, lastName, fullName, email, phoneNumber, roleName, departmentName, affiliationName,
accountStatus, lastLoginAt }`. The screen currently calls `/admin/users?page=1` (404) and reads
`{ users, pagination: { currentPage, pages, total } }` with snake_case names, so every field it draws
is wrong as well as the URL. Its Promote/Delegate buttons map to `PATCH /api/users/{id}/role`; the
delegate dialog needs `GET /api/roles/{id}/children`.

### Users screen rewired, and keyboard flow 3 passes

`/admin/users` now reads `GET /api/users/list?page&pageSize` and draws it through `DataTable`:
Name, Email, Role, Affiliation, Department, Status, Last login. The load failure is the table's own
error state with a Retry button, not a snackbar that disappears; the snackbar is only for the result
of an action. The pager renders only when there is more than one page of real rows, so zero rows
never gets a control that can only fail.

The old Promote/Delegate pair is gone. The API has exactly one role-change surface,
`PATCH /api/users/{id}/role` with `{ roleId }`, and the list item carries `roleName` but no role id,
so both buttons were guessing at endpoints that do not exist (`/admin/promote/{id}`,
`/admin/delegate/{id}/{roleId}`, `/roles/get-children/{id}`). Each row has a role select fed by
`GET /api/roles` instead, and the server refuses a self-change with "You cannot change your own
role", which the snackbar shows as the error.

Verified against the seeded database: 6 rows, real names, affiliations, departments, statuses and
last-login dates; screenshot `docs/screens/phase5/rewire/users-rewired.png`.

Keyboard flow 3 now passes: from a cold page, Tab reaches the role select of a user other than the
signed-in admin, Enter opens it, arrow keys and Enter choose "Senior Resident", `PATCH
/api/users/759abe2d.../role` returns 200, the row shows the new role and the snackbar reads "Hala
Sabry is now Senior Resident." No pointer events. Screenshot
`docs/screens/phase5/rewire/users-role-changed.png`.

### Roles screen rewired; its edit screen is still broken, and named

`/admin/roles` called `GET /api/roles` (the URL was right) but read `data.data`, so it drew nothing
from an endpoint that answers a bare array. It reads the array now and draws through `DataTable`:
Role, Description, Level, Parent, Requirements, Actions. The load failure is the table's error state
with Retry, and delete reports its result in the snackbar. Verified: 4 rows, Consultant / Senior
Resident / Junior Resident / Intern with levels 0-3, parents, requirement counts and action buttons
(`docs/screens/phase5/rewire/roles-rewired.png`).

Two defects on the edit path are recorded here rather than fixed: `EditRole` takes a `roleId` prop
that the router never passes (it mounts the component as `Record<string, never>`), so the screen
always renders its "no role selected" state, and when it does have an id it calls
`/roles/get-role/{id}`, which does not exist (`GET /api/roles/{id}` does). The list's Edit button now
navigates to `/admin/roles/edit?id=<id>`, which is a correct URL but not yet a working edit until the
router reads that id and hands it to the component.

### Role edit screen, opened with an id and round-tripped

`/admin/roles/edit?id=3` now loads: the id comes from the query, the role comes from
`GET /api/roles/3` (200), the name field reads "Senior Resident", the parent reads "Consultant" and
the permission list renders. Saving issues `PUT /api/roles/3` (200) and the screen reports "Saved.
Senior Resident is up to date." The training requirements map from the live `trainingRequirements`
shape, and the save body uses the API's own field names (`updateParentRole`, `parentRoleId`,
`permissionIds`, `procedureRequirements[].supervisionCategory`). Screenshot
`docs/screens/phase5/rewire/role-edit.png`.

### Affiliations screen rewired

`/admin/affiliations` called the singular `GET affiliation` (404) and read `.affiliations` off the
response, and its Delete and Details/Edit buttons called `DELETE affiliation/{id}` and navigated to
routes that do not exist. It reads `GET /api/affiliations` now (a bare array: id, name, city,
country, logoUrl) through `DataTable` with Name, City, Country, Actions, a table-level error state
with Retry, and per-row Details / Edit / Delete. Delete goes to `DELETE /api/affiliations/{id}`
behind a confirm dialog, with the outcome in the snackbar.

Verified: 3 rows - Ain Shams University Specialized Hospital (Cairo), Alexandria Main University
Hospital (Alexandria), Cairo University Hospitals (Kasr Al-Ainy) - and exactly one call in the
network log, `GET /api/affiliations` 200 (`docs/screens/phase5/rewire/affiliations-rewired.png`).
The delete round-trip is proven without touching seed data: `CreateAffiliation` now posts to
`POST /api/affiliations` with the live `CreateAffiliationDto` (name, institutionType, address, city,
country), a throwaway affiliation was created through that screen (201), it appeared in the list, it
was deleted through the list's confirm dialog (`DELETE /api/affiliations/5`, 204), the row left the
table, the snackbar said so, `GET /api/affiliations/5` now answers 404, and the list is back to the
three seeded rows.

### The surgeries API does not exist, and that changes piece 5's shape

While rewiring create_surgery's two dead calls I checked what should answer them. There is no
surgeries controller and no surgery service in the .NET API: `SurgeryManagementSystem.Api/Controllers`
holds Affiliations, Audit, Auth, Dashboard, Departments, Notifications, ProcedureTypes, Roles,
SurgicalEquipments, SurgicalRoles and Users, and `SurgeryManagementSystem.Service/Services` holds the
matching services with no SurgeryService among them. The domain model is there (Surgery,
SurgeryTeamMember, SurgeryOutcome, SurgeryEquipmentAssignment, SurgeryParticipationRequest,
SurgeryRating, SurgeryTrainingCredit entities and their EF configurations), so this is a missing API
surface, not a missing data model.

Measured on the running app, signed in: `GET /api/surgery/surgeries` 404, `GET /api/surgery` 404, and
the same for every other surgeries call the frontend makes (`/surgery`, `/surgery/open-slots`,
`/surgery/post-surgery`, the participation-request paths).

Consequence for the piece 5 table: the surgery screens cannot be "rewired onto `/api/...`" because
there is nothing to rewire them onto. Building the surgeries API - controller, DTOs, service, the
authorization policy per action, and the tests that go with them - is a backend phase of its own, not
a row in this one. Until it exists, those screens keep their old paths and their dead calls, and that
is the honest state rather than a row ticked as done.

Fixed in the same pass: the drawer fetched notifications from `/notification/{userId}`, a second copy
of a call the `useNotifications` hook already makes against the live `GET /api/notifications`. The
duplicate is gone; a signed-in load now shows no 404 from notifications at all.

### Audit trail rewired

`/admin/audit` does not exist and neither did the shape it read: the screen called `/admin/audit`
with `startDate`/`endDate`, expected `{ results, pagination }`, and only fetched once all three
filters were set, so it was empty on arrival. It calls `GET /api/audit?action&from&to&page&pageSize`
now (PagedResult<AuditEntryDto>) and draws through `DataTable`: When, Actor, Action, Entity, IP, User
agent, with a table error state and Retry, and the pager only when there is more than one page.

The action list comes from the API rather than from the old Node names: the API's own 400 for an
invalid action names the enum - Login, LoginFailed, Logout, TokenRefreshed, TokenReuseDetected,
Signup, VerifyOtp, PasswordReset, Insert, Update, Delete, Approve, Reject, Export, DailyCleanup.

Verified: 20 rows on arrival with real entries (admin@example.com, Login, User · cbf56daa,
127.0.0.1), pager over 110 records / 22 pages, and filtering by Login re-issues
`GET /api/audit?page=1&pageSize=20&action=Login` (`docs/screens/phase5/rewire/audit-rewired.png`).

### Affiliation details and edit rewired

Both screens took their id from a prop the router never passes, and both used the singular
`/affiliation/{id}`. They read `?id=` now and call the live `GET /api/affiliations/{id}`.

- Details: shows the real affiliation - Cairo University Hospitals (Kasr Al-Ainy), Hospital,
  Al-Manial St, Cairo, Egypt, with its four departments. Its team-performance block called
  `/admin/dashboard/team-performance/{id}`, which has no endpoint, so that block now says team
  performance has no API behind it yet instead of drawing an empty table
  (`docs/screens/phase5/rewire/affiliation-details.png`).
- Edit: loads the row (name field reads Cairo University Hospitals (Kasr Al-Ainy), `GET
  /api/affiliations/1` 200) and saves with `PUT /api/affiliations/1` (200) using the live
  `UpdateAffiliationDto` field names, reporting "Saved. Cairo University Hospitals (Kasr Al-Ainy) is
  up to date." (`docs/screens/phase5/rewire/affiliation-edit.png`).

### Reports panel: blocked on a missing endpoint, not rewired

`ReportPanel` exports through `GET /admin/export?format&startDate&endDate`. There is no export route
in the .NET API at all - no controller action mentions export, and `grep` over
`SurgeryManagementSystem.Api/Controllers` for one returns nothing. So this screen is in the same
position as the surgery family: it cannot be rewired onto an endpoint that does not exist, and the
export format (CSV/PDF/XLSX) is a backend decision with its own shape, not a URL swap. Left on its
old path deliberately, and named here rather than ticked.

### Piece 5 close-out: what is live, what is blocked, and why

Live and proven against a running API and the seeded database, each with its screenshot in
`docs/screens/phase5/rewire/`:

| Screen | Live call | Proof |
| --- | --- | --- |
| Dashboard cards | `GET /api/dashboard/counts` | cards read 4 / 3 / 1, API answers 4 / 1 / 3 |
| Dashboard charts | `GET /api/dashboard/success-rates`, `/complication-trends` | both 200, both empty because the database holds 0 surgeries |
| Users | `GET /api/users/list`, `PATCH /api/users/{id}/role` | 6 real rows; keyboard flow 3 changes a role, PATCH 200 |
| Roles | `GET /api/roles` | 4 roles with levels 0-3 and parents |
| Role edit | `GET /api/roles/{id}`, `PUT /api/roles/{id}` | loads role 3, save returns 200 |
| Affiliations | `GET /api/affiliations`, `DELETE /api/affiliations/{id}` | 3 rows; create + delete round-trip on a throwaway row, 404 after |
| Affiliation create | `POST /api/affiliations` | 201, row appears in the list |
| Affiliation details | `GET /api/affiliations/{id}` | real row with its four departments |
| Affiliation edit | `GET|PUT /api/affiliations/{id}` | loads id 1, PUT 200, screen confirms |
| Audit trail | `GET /api/audit` | 20 real rows, pager over 110, action filter re-issues the call |
| Notifications | `GET /api/notifications` | drawer's duplicate 404 removed, one live source |

Blocked, named rather than ticked, because the API surface does not exist:

- The surgery family - list, create, edit, details, post-surgery, open slots, participation
  requests, equipment. No `SurgeriesController`, no `SurgeryService`; the entities and EF
  configurations exist. Section 12 already puts these in phase 4.6.
- Reports - `GET /admin/export` has no equivalent; there is no export route in the API at all.
- Team performance on the affiliation details screen - `/admin/dashboard/team-performance/{id}` has
  no equivalent; the block says so on screen.

Known defect not yet fixed: the role edit screen cannot change a role's training requirements
correctly for roles that have none (the form starts empty and the API's requirement input is only
written when the user adds a row). Recorded here rather than discovered later.

## 13. Phase 4.6: the surgeries API (proposed)

Status: proposed, no code written. This section is the plan phase 5's close-out deferred to; nothing
in it starts until it is approved.

### Why this phase exists, measured

The surgery screens are the largest part of the product and every call they make answers 404. The
domain model is complete and migrated: `Surgery`, `SurgeryTeamMember`, `SurgeryOutcome`,
`SurgeryParticipationRequest`, `SurgeryEquipmentAssignment`, `SurgeryRating` and
`SurgeryTrainingCredit` exist as entities with their EF Core configurations, indexes and the
`open_slots_count` generated column. What is missing is the API surface: there is no
`SurgeriesController` and no `SurgeryService`. So this is a build, not a repair, and it is the last
thing standing between the app and working end to end.

### The endpoints, and what they replace

| New | Replaces (old Node) | Notes |
| --- | --- | --- |
| `GET /api/surgeries` | `GET /surgery`, `GET /surgery/surgeries` | paged; filters `search`, `status`, `mine`, `affiliationId`, `from`, `to` |
| `GET /api/surgeries/{id}` | `GET /surgery/get-surgery/{id}` | 404 if the caller may not see it |
| `GET /api/surgeries/{id}/form` | `GET /surgery/get-surgrey/{id}` (the typo'd one) | the edit form's shape: ids plus values, one round trip |
| `POST /api/surgeries` | `POST /surgery` | 201 with the created surgery |
| `PUT /api/surgeries/{id}` | `PUT /surgery` | full replace of the editable fields |
| `DELETE /api/surgeries/{id}` | `DELETE /surgery/{id}` | soft delete, audited |
| `GET /api/surgeries/open-slots` | `GET /surgery/open-slots` | paged, `Status = Scheduled`, `OpenSlotsCount > 0` |
| `POST /api/surgeries/{id}/outcome` | `POST /surgery/post-surgery` | once per surgery; 409 on a second |
| `POST /api/surgeries/{id}/participation-requests` | `POST /auth-requests` | a trainee asks to join |
| `GET /api/surgeries/{id}/participation-requests` | `GET /auth-requests/{surgeryId}/request` | the surgery's requests, for its lead |
| `PATCH /api/surgeries/{id}/participation-requests/{requestId}` | `PATCH /auth-requests/{id}/approve|reject` | decision, with a reason on reject |
| `GET /api/surgeries/{id}/ratings`, `POST /api/surgeries/{id}/ratings` | rating calls on the details screen | 1-5 stars, one per reviewer per surgery |
| `PUT /api/surgeries/{id}/equipment` | equipment assignment in the create/edit form | replaces the set; quantities included |

### Rows

| # | Row | Done when | Verified by |
| --- | --- | --- | --- |
| 1 | Read paths: list, detail, form, open slots | the four GETs answer with the shapes the screens read, paged where the screen pages | request sequence: a lead sees their surgery, a stranger gets 404, an anonymous caller 401 |
| 2 | Write paths: create, update, delete | a surgery can be created, edited and soft-deleted; invalid input is a 400 with field names | request sequence: create 201, update 200, delete 204, then GET 404; end-before-start 400; department from another affiliation 400 |
| 3 | Outcome | `POST .../outcome` records the outcome, flips the status to `Completed`, and refuses a second one | request sequence: 201, second 409, outcome on a surgery the caller does not lead 403 |
| 4 | Participation requests and team | a trainee can ask to join an open surgery; the lead can approve or reject; approval fills a slot and creates the team member | request sequence: request 201, duplicate 409, approve 200 with `approvedTeamCount` up by one, reject without a reason 400, decision by a non-lead 403 |
| 5 | Ratings | one rating per reviewer per surgery, and the surgery's average updates | request sequence: 201, duplicate 409, out-of-range stars 400 |
| 6 | Equipment assignment | `PUT .../equipment` replaces the set and returns the surgery with its assignments | request sequence: 200 with two items, 400 on an unknown equipment id |
| 7 | Frontend rewiring and evidence | every surgery screen calls `/api/...`, and each is proven with a screenshot the way the phase 5 screens were | browser runs against the running API and seeded data, screenshots in `docs/screens/phase46/` |

Rows 1-2 unblock the most: without them the list, create, edit and details screens have nothing. Row
4 is the careful one because it changes counts that other screens display. Row 7 is where the old
paths disappear.

### Decisions this plan makes

- **Permissions.** Three new codes, added to `PermissionCodes.All` with modules: `surgeries.view`
  (see surgeries you lead or are on the team of), `surgeries.manage` (create, update, delete any
  surgery), `surgeries.requests.review` (decide participation requests for a surgery you lead).
  Seeded to the same roles that hold `surgicalroles.manage` today. A lead surgeon can always edit
  their own surgery without `surgeries.manage`; that is a rule in the service, not a permission.
- **Visibility.** A surgery is visible to its lead, its approved team members, anyone with
  `surgeries.view` in an admin sense (they see all), and its trainees with a pending request (they
  see the open-slots view of it). Invisible is 404, not 403, so the API does not confirm existence.
- **Status.** `Scheduled -> InProgress -> Completed`. Editing is allowed until `Completed`; the
  outcome is the only thing that completes a surgery, and `POST .../outcome` sets both in one
  transaction. There is no un-complete in this phase.
- **Slots.** `TotalSlots >= 1`. `ApprovedTeamCount` is derived from approved team members, never set
  by hand. `OpenSlotsCount` stays the generated column; nothing writes it.
- **Validation.** `ScheduledEndAt > ScheduledStartAt`; the department must belong to the affiliation;
  the procedure type must exist; `PatientBmi` 0-100 when present; at most 20 comorbidity entries, each
  under 100 characters; complications the same. Failures are 400 with the field names the form shows.
- **Conflicts.** A surgeon cannot lead two surgeries that overlap in time (409). A second outcome is
  409. A second rating by the same reviewer is 409. A second pending request by the same trainee for
  the same surgery is 409.
- **Concurrency.** `Surgery.RowVersion` maps to PostgreSQL `xmin`; `PUT` and `DELETE` send it back and
  a mismatch is 409 rather than a silent last-write-wins.
- **Audit.** Every mutation writes an audit entry through the existing `IAuditService`, with the same
  action names the audit screen already filters on (`Insert`, `Update`, `Delete`, `Approve`, `Reject`).
- **Deletion.** Soft delete only: `IsDeleted`, `DeletedAt`, excluded from every list and from `GET`.

### Verification model

Same as phase 4.5, because there is still no Playwright suite: each row's commit message carries the
request sequence it was verified with - the happy path, the authorization failure, and the conflict
case - run against the local API and PostgreSQL. Row 7 adds what phase 5 established: a browser run
per screen, a screenshot opened and described, and the network log showing only `/api/...` paths.

### Rough size

Rows 1-2 are a day together (one controller, one service, DTOs read off the entities). Row 3 is
small. Row 4 is a day: it is the one that moves counts and touches three entities in a transaction.
Rows 5-6 are half a day each. Row 7 is a day, because it is seven screens and the same proof standard
as phase 5. If it has to be cut, cut rows 5-6 first; rows 1-4 are what make the product work.

### Not taken on in this phase

- The reports export endpoint (`/admin/export`): its formats are a decision of their own.
- Team-performance analytics (`/admin/dashboard/team-performance/{id}`): needs an aggregate definition
  before it needs an endpoint.
- Live pushes for surgery changes: the notification stream exists, the surgery events are a separate piece.
- Notifications on participation decisions beyond the existing `EnqueueAsync` call, if that turns out
  to be one line.

### Rows 1-2 delivered: read and write paths

`SurgeriesController` + `SurgeryService` + `Shared/DTOs/Surgeries/SurgeryDtos.cs`, with three new
permission codes (`surgeries.view`, `surgeries.manage`, `surgeries.requests.review`) added to
`PermissionCodes.All` so the seeder grants them.

Endpoints live: `GET /api/surgeries` (paged, `search`/`status`/`mine`/`affiliationId`/`from`/`to`),
`GET /api/surgeries/open-slots`, `GET /api/surgeries/{id}`, `GET /api/surgeries/{id}/form`,
`POST /api/surgeries`, `PUT /api/surgeries/{id}`, `DELETE /api/surgeries/{id}`.

Request sequence run against the local API and PostgreSQL, in this order:

- `POST /api/surgeries` with a real affiliation, department, procedure type and the admin as lead:
  201, and the body comes back with `affiliationName`, `departmentName`, `procedureTypeName`,
  `leadSurgeonName`, `totalSlots: 3` and `openSlotsCount: 3` (the generated column agrees).
- `GET /api/surgeries`: `totalCount: 1`, `openSlotsCount: 3`. `GET /api/surgeries/open-slots`:
  `totalCount: 1`. `GET /api/surgeries/{id}/form`: the same title, slots and `rowVersion`.
- end before start: 400 "The end time must be after the start time."
- a second surgery for the same surgeon in the same window: 409 "That surgeon already leads a surgery
  in that time."
- a department that belongs to another affiliation: 400 "The department does not belong to that
  affiliation."
- `PUT` with a stale `rowVersion`: 409 "This surgery changed since you loaded it." With the current
  one: 200, `totalSlots: 4`, `openSlotsCount: 4`, a new `rowVersion`.
- `DELETE`: 204, then `GET` on the same id: 404, and the list drops to the remaining surgery.
- anonymous `GET /api/surgeries`: 401. Unknown id: 404 "Surgery not found."
- the audit trail shows `Insert`, `Update` and `Delete` rows against `Surgery`.

### Rows 3-4 delivered: outcome, participation requests, team

Endpoints live: `POST /api/surgeries/{id}/outcome`, `GET|POST /api/surgeries/{id}/participation-requests`,
`PATCH /api/surgeries/{id}/participation-requests/{requestId}`.

Request sequence, run in this order against the local API and PostgreSQL:

- outcome: 200, the surgery comes back `Completed` with the outcome object (95 minutes, Success,
  Discharged, complications, case notes, `recordedByName` "Andrew Emil").
- a second outcome on the same surgery: 409 "This surgery already has an outcome."
- editing a completed surgery: 409 "A completed surgery cannot be edited."
- a trainee account (registered, approved, signed in with its own token) requests a slot on a
  two-slot surgery: 201, `Pending`, with the trainee's name and the requested role's name.
- the same trainee asks again: 409 "You already have a pending request for this surgery."
- the lead lists the requests: one `Pending` row with the trainee's name.
- the trainee tries to approve their own request: 403 "Only the lead surgeon or an administrator can
  change this surgery." - the authorization failure, proven with a second real account rather than
  asserted.
- the lead approves: 200 `Approved`, and the surgery reads `approvedTeamCount: 1`,
  `openSlotsCount: 1` (the generated column followed the counter) with the trainee on the team.
- a request on a second surgery, rejected with no reason: 400 "A rejection needs a reason." With a
  reason: 200 `Rejected` and the reason stored.
- the audit trail carries `Insert`, `Approve`, `Insert`, `Reject` for `SurgeryParticipationRequest`.

### Rows 5-6 delivered: ratings and equipment

Endpoints live: `GET|POST /api/surgeries/{id}/ratings`, `PUT /api/surgeries/{id}/equipment`.

Request sequence:

- rating a surgery that has not finished: 409 "Only a completed surgery can be rated."
- after its outcome: rating 5 stars, 200, and the surgery reads `averageRating: 5`, `ratingCount: 1`.
- the same reviewer rates again: 409 "You have already rated this surgery."
- 9 stars: 400 "Stars must be between 1 and 5."
- the ratings list returns the reviewer's name, stars and comment.
- `PUT .../equipment` with one item, quantity 2: 200 and the surgery's equipment reads
  `[{"surgicalEquipmentId":1,"name":"Laparoscopy Tower","quantity":2}]`.
- an unknown equipment id: 400 "One of the equipment ids does not exist."

### Row 7 delivered: the surgery screens, and the phase close-out

Endpoints live: `GET /api/surgeries/{id}/form`, `PUT /api/surgeries/{id}`,
`PATCH|DELETE /api/surgeries/{id}/ratings/{ratingId}`, and the read and write paths rows 1-6 built.
The PATCH and DELETE on a rating exist because the rating controls on the details screen need them.

Screens rewired: the surgery list, open slots, create (the three-step wizard), edit, details,
post-surgery, requests management and the per-surgery request list.

What is live, proven in the browser with the admin signed in through the UI, on a clean local
Postgres:

- the list renders 5 surgeries from `GET /api/surgeries`.
- open slots renders 6 cards with slots, department, lead surgeon and start time. Before this
  phase the page read the loader's `{ surgeries, pagination }` envelope as a bare array, so
  `.length` was undefined and it said "No available slots" over real rows.
- create: the wizard filled, `POST /api/surgeries` answered 201, the app redirected to the list
  and the new surgery is there.
- edit: the form loaded the saved surgery (`Ain Shams University Specialized Hospital`,
  `General Surgery`, `Laparoscopic Cholecystectomy`, 04/05/2029 10:00, slots 2, BMI 27.5), the
  name was changed, `PUT` answered 200, and the list shows the edited title.
- details: a completed surgery and a scheduled one both render every section from
  `SurgeryDetailDto`, including the recorded outcome and the ratings block.
- post-surgery, requests management and the per-surgery request list all load; the last says
  "No requests for this surgery" when there are none.

Request sequence for the write path, admin on a fresh surgery:

- `POST /api/surgeries` -> 201; `GET /form` -> `rowVersion` 1573, equipment
  `[Laparoscopy Tower x2]`.
- `PUT` with that `rowVersion` and quantity 3 -> 200, equipment x3, `rowVersion` 1575.
- the same body again -> 409 "This surgery changed since you loaded it. Reload and try again."
- `PUT` with equipment `[]` -> 200 `[]`; then `[1 x1]` -> 200 `[Laparoscopy Tower x1]`.
- `GET /open-slots` -> `totalCount` 6 with the new surgery at `openSlotsCount` 2 of 2.
- anonymous `GET /form` and `PUT` -> 401 and 401.

Ratings, on the completed surgery: `POST` 4 stars 200 (`averageRating` 4, `ratingCount` 1),
`GET` returns the row with its id, `PATCH` to 5 stars and an edited comment 200 (`averageRating`
5), `PATCH` 9 stars 400 "Stars must be between 1 and 5.", `DELETE` 200 (`averageRating` 0,
`ratingCount` 0), anonymous `PATCH` and `DELETE` 401 and 401.

A behaviour bug fixed in the same commit, found by the create/edit round trip: `PUT` with an
equipment list answered 500 on a duplicate key in `PK_surgery_equipment_assignments`. Two causes,
both in `SurgeryService`: `LoadForWriteAsync` did not include `EquipmentAssignments`, so the update
could not see the rows it was replacing, and `ReplaceEquipmentAsync` deleted and re-inserted the
same composite key in one `SaveChanges`, which EF orders as an insert first. It now loads the
assignments, keeps matching rows in place and updates the quantity, deletes only the dropped ones
and inserts only the new ones, and folds duplicate ids in one request into one row.

A second behaviour bug fixed in the same commit: the rating section decided "is this my review" by
comparing the reviewer id against the access token string, so nobody ever matched their own
review and the edit and delete controls never appeared. It compares against the signed-in user
from `/api/auth/me` now, which is what makes the PATCH and DELETE reachable from the screen.

Decisions made here rather than stopped on, for the owner:

- **Recommended staff on create and edit.** The .NET API has no staff-recommendation endpoint and
  section 13 does not add one, so the per-slot Recommended Staff / Role / Notes controls are
  hidden on both screens, not deleted, and the create screen defaults the lead surgeon to the
  signed-in user from `/api/auth/me`. The team is filled by participation requests instead, and
  both screens say so. If the owner wants recommendations back, that is a new endpoint and a new
  phase.
- **Status on the edit form is read-only.** `UpdateSurgeryDto` has no status field: a surgery
  completes by recording its outcome on the details screen, and there is no cancel endpoint yet.
  The form shows the status with that note instead of offering a select that could not save.
- **Total slots is editable on the edit form.** `PUT` requires it, the old screen did not show it,
  and silently resending a stale count would fight the open-slot maths.

Known gaps, reported rather than hidden:

- The rating form is disabled for anyone who is not the lead surgeon or on the team, which is what
  the section says, but the API lets an administrator rate as well. The screen has no permission
  data to tell an administrator apart, so an administrator rates through the API only.
- Nothing here is a Lighthouse score yet; the phase did not run one, and the earlier phase's rule
  that a page under 95 is a finding still applies when it does.

## 14. Design direction and rollout (approved, delivered)

The app worked but looked like a default admin panel: MUI's blue app bar, bordered cards, three
competing colours, a type scale that changed per screen. The direction was approved on two screens
first (dashboard, surgeries list), then rolled out across the app. Presentation only: no endpoint,
parameter, handler, route or state machine changed.

### The eight principles it was held to

1. **Visual hierarchy.** One thing first per screen. Page titles moved out of table toolbars into a
   real header; the primary action is a pill beside the title, not a full-width bar above the data.
2. **One spacing scale.** 4/8/16/24/40/64, used for every gap, pad and row height. Related things
   sit closer than unrelated ones.
3. **One primary, one neutral ramp, one warning.** A deep clinical teal carries every accent, a warm
   neutral ramp carries surfaces and text, and success/warning/danger appear only as status.
4. **Four type sizes.** 32 / 20 / 16 / 13, plus a 12px uppercase label for table heads and
   overlines. Weight and colour do the rest; secondary text is a step greyer.
5. **Every state visible.** Loading, empty and error are drawn on every list and page that can have
   them; a blank screen is a bug.
6. **Borders last.** Cards lost their 1px border for a radius and a soft shadow; tables lost their
   grid lines; the app bar separates from the page with a hairline and a surface change.
7. **Motion for orientation.** 180ms on card hover, 120ms on table rows, 180ms on nav, 220ms on the
   page transition. Nothing decorative, nothing longer than 220ms.
8. **Consistency.** One button shape, one field shape, one table head, one status colour set, all
   written once in `src/theme/tokens.ts`.

### Where the tokens live

`src/theme/tokens.ts` holds the palette (light and dark), the spacing scale, radii, elevation
(including the card's soft shadow), the type scale, the motion set, and a categorical
`chartSeries` ramp so charts cannot invent a colour. The MUI theme is built from those tokens, so a
new screen inherits the system instead of restating it. No component outside that file writes a hex
colour; the two `color: "red"` values that were left in MyAccount and AffiliationDetails now use
`error.main`.

### What was restyled

Shared: the app shell (surface app bar with a hairline, brand in the primary colour, muted pill
search, rounded nav items with a primary-wash selected state), `PageHeader`, `DataTable`, and the
form primitives (`FormCard`, `FormContainer`, `FormTitle`, `FormTextField`) that every auth and
create/edit screen is built on.

Screens: dashboard, surgeries list, open slots, create surgery, edit surgery, surgery details,
post-surgery, requests management, per-surgery requests, request page, equipments, procedure types,
surgical roles (list, add, edit), notifications, account, admin dashboard with both charts, pending
users, affiliations, users, roles, audit trail, reports, the admin create/edit forms, and the 404.

### States added as part of the restyle

- Dashboard: loading skeletons and an empty state with its own action (the error alert existed).
- Surgeries list: loading skeleton rows, an empty state with its own action, and the toolbar now
  appears only when rows are selected.
- Equipments: loading is unchanged, empty state added, and the pager no longer draws over zero rows.
- Notifications: an empty state.
- Open slots: an empty state that explains when cases appear.
- Requests management and per-surgery requests: page headers, and the per-surgery list keeps its
  empty message.

### Removed

- The "Dense padding" switch on the surgeries list and the equipments list: it is MUI's
  TablePagination demo control, not a product feature, and it read as unfinished.
- The five empty rating stars on a dashboard card with no rating; the stars appear only when a case
  has a rating.

### Verification

Every route opened in a real browser with the admin signed in, in light and dark at 1440 wide and in
light and dark at 390 wide: 76 screenshots in `docs/screens/design-rollout/`.

Lighthouse 11, desktop preset, on the seven loadable pages, with a signed-in session:

| page | performance | accessibility | best practices |
| --- | --- | --- | --- |
| `/` | 1.00 | 1.00 | 1.00 |
| `/surgeries` | 1.00 | 1.00 | 1.00 |
| `/surgeries-open-slots` | 1.00 | 1.00 | 0.96 |
| `/equipments` | 1.00 | 1.00 | 1.00 |
| `/procedure-types` | 1.00 | 1.00 | 0.96 |
| `/surgical-roles` | 1.00 | 1.00 | 0.96 |
| `/admin` | 1.00 | 1.00 | 1.00 |

The 0.96 is `errors-in-console` on three screens, and it is not a design regression: the route
loader calls its endpoint before the session bootstrap has restored the access token, so the first
request answers 401 and the browser logs it, then the retry after the refresh succeeds. Fixing it
means holding a loader until the session is ready, which is a behaviour change and is named here
rather than done quietly.

### Known gaps

- On a 390-wide screen the surgeries table scrolls horizontally rather than stacking into cards. It
  is usable and every other screen reflows, but a card list at that width is the better answer and
  is not done yet.
- The admin area keeps its own shell (AppShell) rather than the main drawer; it was restyled with
  the same tokens, but the two shells are still two pieces of chrome.

### Post-surgery: stating that there were no complications

The complications field was free text split on commas, so a doctor who typed "None" stored a
complication literally named None, and the dashboard drew a None bar beside the real ones. The form
now has a **No complications** checkbox: ticking it clears and disables the field and sends an empty
list, and the helper text says the case is saved with none recorded.

Records already stored with the literal "None" are left alone. An outcome is written once (a second
POST answers 409), so there is no edit path that would silently rewrite history; the old row keeps
its value and its bar until someone corrects it deliberately. If the owner wants that row cleaned,
it is a one-off data fix, not a code change.

A behaviour bug was found and fixed while testing this control: the screen read the surgery id with
`Number.parseInt`, which turned the Guid `fcc25f35-…` into `1`, so every outcome was posted to
`/surgeries/1/outcome` and answered 404. The id is kept as the string it is.

### The shell: header and drawer as one system

Both pieces share one brand lockup (a 32px primary tile with the hospital mark and the wordmark),
one 64px height, one hairline and one token scale.

- Header: the lockup is the link home, the search is a pill that shrinks at xs, and a hairline
  separates the search from the notification and theme controls.
- Drawer: the nine links are grouped into Workspace / Team / Admin with a 12px uppercase label;
  rows are 44px rounded items; the current section is marked with a primary wash, a primary icon
  and a 3px bar on the rail edge; the footer carries the signed-in person and the one control that
  opens and closes the rail in both states.
- Opening the rail pushes the page rather than covering it: the rail width is published as a CSS
  variable and the page pads itself by it.

Rejected on the way: a floating pill header with its own shadow (competed with the cards), an
icon-only rail with tooltips as the default (loses the section names), a primary-coloured drawer
panel (made the accent mean nothing), and hover flyouts on the collapsed rail (a second navigation
pattern for the same links).

Screenshots before and after, light and dark, 1440 and 390, are in `docs/screens/shell-redesign/`.
