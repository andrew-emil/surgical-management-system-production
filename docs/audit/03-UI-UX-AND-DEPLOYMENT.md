# 03 – UI/UX, Dependencies, Deployment Readiness & Roadmap

## 1. UI / UX

### Design system

- Five UI libraries are mixed: `@mui/material` v6, `@mui/joy` (beta, unused), `@mui/base` (beta, used only for OTP input), `@toolpad/core` (admin shell), `@base-ui-components/react` (alpha, unused). Keep MUI Material only.
- The admin panel uses Toolpad's own `extendTheme` with a `class` color scheme, so dark mode is not synchronized with `ThemeWrapper` (`settings.theme`).
- Colors are hardcoded in many places (`#f0f0f0`, `#e9ecef`, `#e0e0e0`, `color: "red"`, random hex chart colors). These break dark mode. `secondary.main: #f2f2f2` makes secondary outlined buttons nearly invisible (contrast about 1.1:1).
- Breakpoints `sm: 600, md: 600` in `dashboard.jsx` are identical, and `xxs` is not a valid breakpoint (`RequirementProgress.jsx:50`).

### Responsiveness

- Fixed widths: `Menu width: "70rem"` (`Drawer.jsx:498`), `FormCard 720px`, `width: 500` (AddRole/EditRole), `400px` (departments/affiliation).
- Registration columns are fixed at `width: 50%` even on mobile (`register.jsx:124,202`).
- Skeletons use fixed pixel sizes (`720x526`).
- `index.html` has the default title "Vite + React", the default Vite favicon, and no meta description or theme color.

### Flows and feedback

- No global error boundary. `Error.jsx` exists only for router `errorElement`.
- Missing empty/error states: admin lists, chart widgets, surgery creation (infinite skeleton on failure).
- Destructive actions with no confirmation: delete role, delete department, delete review. Account deletion uses `window.confirm` with no re-authentication.
- Forms: validation errors only on some forms; no inline validation on register (password strength, phone format); the password requirements components are used only on the account page.
- Surgery creation is a 3-step stepper with free navigation between steps, and a "Reset" button with no confirmation.
- Notifications: no pagination or empty state review; real-time duplicates.

### Accessibility

- Table row selection by `onClick` only (`AffiliationPage.jsx:120`): no keyboard access.
- Icon-only buttons without `aria-label` (close drawer, delete requirement, edit/delete role, star rating).
- `InputLabel`/`Select` not linked (`labelId`/`id` missing) in AddRole/EditRole; duplicate DOM ids.
- Invalid HTML nesting: `<form>` and `<div>` inside `<p>` (`RatingSection.jsx`), `<button>` inside `<li role=menuitem>`, `<tr>` outside `<table>`.
- OTP input announced as 6 unlabeled boxes; plain-text debug echo of the code.
- `<header>` wraps the entire page instead of `<main>`.
- Page titles are static; no skip link; focus management after route change is not handled.

### Quick UI wins

Consistent design tokens, a single theme source, responsive layouts, proper loading/empty/error states, confirm dialogs (MUI `Dialog`) instead of `window.confirm`, snackbars instead of persistent alerts, fixing typos, and replacing `<a href>` with `<Link>`.

## 2. Dependencies (`package.json`)

| Issue                    | Detail                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Package name             | `laravel_auth` is a leftover (project is Node/TypeScript backend). Rename.                                                                  |
| Alpha/beta in production | `@base-ui-components/react@^1.0.0-alpha.6`, `@mui/joy@^5.0.0-beta.52`, `@mui/base@^5.0.0-beta.69`, `@eslint-plugin-react-hooks@^5.1.0-rc.0` |
| Unused                   | `@mui/joy`, `@base-ui-components/react`, `jwt-decode`, `chartjs`, and effectively `@tanstack/react-query`                                   |
| Dangerous                | `chartjs@0.3.24` is not Chart.js (abandoned name-squat risk)                                                                                |
| Wrongly bundled          | `jose` is only needed for the removed client-side JWT verification                                                                          |
| Undeclared               | `react-router` is imported but is not declared (only `react-router-dom`)                                                                    |
| Version drift            | MUI icons/material v6 with `@toolpad/core@0.13` (pre-1.0; check compatibility)                                                              |
| No lockfile hygiene      | Run `npm audit` / `npm outdated` after install; Vite 6 and React 18 are current-ish (React 19 is available)                                 |
| No tests                 | No test runner, no tests, no `typecheck` (plain JS; no TypeScript or PropTypes coverage)                                                    |

## 3. Configuration and deployment blockers

1. **API/socket URLs:** use `import.meta.env.VITE_API_BASE_URL` and `VITE_SOCKET_URL` consistently. Remove the hardcoded `localhost` (`axiosClient.js:5`). Fail fast if missing in production.
2. **Remove `VITE_SECRET_KEY`** from `.env.example` and the code (see S1).
3. **`vite.config.js`** has only the React plugin. Add: `build.sourcemap` policy, a dev proxy for `/api` and `/socket.io`, `base` path if hosted under a subpath, and chunk splitting. The bundle currently pulls in MUI, Toolpad, Chart.js and Socket.IO in one entry.
4. **SPA hosting:** `createBrowserRouter` needs a history-fallback rewrite (`/* → /index.html`) on the host (Nginx, Netlify, S3/CloudFront, etc.). No config is present.
5. **Cookies and CORS** must be set up on the backend for the production domain (`SameSite`, `Secure`, allowed origins, Socket.IO CORS).
6. **No CI/CD, Dockerfile, or deploy docs.** `README.md` (frontend) is the Vite template (863 bytes).
7. **No error/analytics monitoring** (e.g., Sentry), and no logging policy (30+ `console.*` calls).
8. **Lazy loading:** all routes are statically imported in `router.jsx`. Use `lazy()` per route to cut the initial bundle (admin area especially).
9. **Environment files:** `.gitignore` should be verified to ignore `.env*` (except `.env.example`).
10. **Build not verified:** `node_modules` is absent, so `vite build`/`eslint` results are unknown. Run `npm ci && npm run lint && npm run build` first. Expect lint warnings and possibly errors (e.g., TDZ, hooks rules).

## 4. Architecture notes

- Data fetching is a mix of React Router loaders/actions, `useEffect` + axios, and service wrappers. Standardize (loaders + React Query is the cleanest fit, since React Query is already a dependency).
- Services swallow errors inconsistently (some `return {error}`, some `throw`). Define one error contract.
- State passed via `location.state` and manual `useState` in the admin panel; use URL params (`/admin/roles/:id/edit`).
- Auth state: derive user and permissions from a backend `/me` endpoint rather than decoding the token in the browser.
- No TypeScript (backend is TS). Consider migrating or at least adding JSDoc/PropTypes and a shared API types package.

## 5. Suggested fix roadmap

**Phase 0 – before anything else (security, ~1 day)**
S1, S2, S3, S4, S5; rotate the JWT secret; fix the axios interceptor (B1).

**Phase 1 – make it work (~3-5 days)**
B2-B12, the high-severity list from `02-BUGS-AND-CODE-REVIEW.md`, route guards, replace `location.state` with URL params, unify the router imports, unify admin routing (drop Toolpad router or React Router duplicate).

**Phase 2 – deployment baseline (~2-3 days)**
Env config, `vite.config.js`, SPA rewrite, lazy routes, CSP/security headers, CI (`lint`, `build`, tests), remove dead deps, update the README, rename the package.

**Phase 3 – UI/UX (~1 week)**
Single UI library and theme, responsive layouts, accessibility fixes, empty/loading/error states, confirmations, copy fixes.

**Phase 4 – quality**
Tests (Vitest + Testing Library + Playwright for auth/surgery flows), TypeScript migration, refactor `Drawer.jsx`, adopt React Query consistently, error monitoring.
