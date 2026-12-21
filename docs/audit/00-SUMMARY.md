# Frontend Audit – Summary

**Target:** `frontend/` (React 18 + Vite 6 + MUI + React Router 7, ~12k LOC, 100+ files)
**Mode:** read-only. No source files were changed. Only these report files were added.
**Backend** was consulted only to confirm contracts (e.g. JWT payload shape and secret).

## Reports

| File                                                     | Contents                                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------------------- |
| [01-SECURITY.md](01-SECURITY.md)                         | Vulnerabilities, trust-boundary problems, data-privacy issues               |
| [02-BUGS-AND-CODE-REVIEW.md](02-BUGS-AND-CODE-REVIEW.md) | Crashes, logic errors, broken flows, dead code                              |
| [03-UI-UX-AND-DEPLOYMENT.md](03-UI-UX-AND-DEPLOYMENT.md) | UI/UX, accessibility, dependencies, config and deployment blockers, roadmap |

## Verdict: NOT ready for deployment

Headline blockers:

1. **`VITE_SECRET_KEY` (the backend JWT signing secret) is bundled into the browser** (`utils/decodeToken.js`).
2. **Authorization is client-side only.** The admin guard is both broken (checks `user.role` but the token has `userRole`) and spoofable (unsigned `atob` decode).
3. **`axiosClient` response interceptor swallows every non-401 error** (returns `undefined`). This causes crashes across the app.
4. **API base URL is hardcoded to `http://localhost:4000/api`**, and `.env.example`'s `VITE_API_BASE_URL` is never used.
5. **Logout is broken** (`setUser is not a function`).
6. **Several auth screens crash on first render** (reset password, forgot password, register, my account).
7. **Token stored in a JS-readable cookie with `secure:false`** for 30 days.
8. **No tests, no CI, no error boundary, and dependencies not installed.** Build and lint were not run, so the findings come from static review only.

## Counts (approximate)

| Severity      | Count |
| ------------- | ----- |
| Critical      | 9     |
| High          | 14    |
| Medium        | 20+   |
| Low / cleanup | 40+   |

## Coverage and limitations

- **Fully read:** core infra (`main`, `router`, `axiosClient`, `context`, `utils`, `services`, `actions`), all `components/` and `admin/` files, all `views/auth/*`, `createSurgery`, and `apiSurgery`.
- **Pattern-scanned only (grep for `console`, `localStorage`, `location.state`, `confirm`, `localhost`):** the remaining `views/*` (surgeries, requests, equipments, roles, surgical-roles, procedure-type, notifications, home). Two audit sub-agents hit a quota limit before finishing, so these are **not line-by-line reviewed**. A second pass is recommended.
- `node_modules` is absent, so `npm run build`, `npm run lint` and `npm audit` were not run. `npm audit --offline` printed "0 vulnerabilities", but with no `node_modules` installed that result is not meaningful.
