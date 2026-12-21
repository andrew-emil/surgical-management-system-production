# 01 – Security Findings

Paths are relative to `frontend/src/`. Each finding is marked **Confirmed** (visible in source) or **Needs validation** (depends on backend or deployment).

## Critical

### S1. Backend JWT signing secret shipped to the browser — Confirmed

- `utils/decodeToken.js:3-9` reads `import.meta.env.VITE_SECRET_KEY` and runs `jose.jwtVerify` client-side. It is used by `components/surgery/RatingSection.jsx`.
- `.env.example:1` defines `VITE_SECRET_KEY`.
- Anything prefixed `VITE_` is inlined in the public bundle. The backend signs tokens with `JWT_SECRET` (`backend/src/handlers/jwtHandler.ts:5`).
- **Impact:** if the two values match (they must for `jwtVerify` to pass), anyone can forge a token for any user or role.
- **Fix:** remove the secret and `decodeToken.js` entirely. Rotate the backend `JWT_SECRET`. Let the backend decide what the user may do.

### S2. Client-side-only authorization, trivially spoofable — Confirmed

- `context/contextprovider.jsx:11-22` decodes the JWT with raw `atob` and no signature check.
- `components/adminLayout.jsx:13` trusts `user.role !== "Admin"`.
- Setting `ACCESS_TOKEN` to any base64 payload mounts the admin UI.
- The guard is also **wrong**: the token field is `userRole`, not `role`. Real admins are redirected away (functional bug).
- `components/Drawer.jsx:44` imports `authorizedUser` but never uses it. Every user sees links to Admin Panel, Role Management, Requests Management, Surgical Roles and Procedure Types.
- Routes in `router.jsx` have no per-route guard. `DefaultLayout` only checks that a token exists.
- **Fix:** the UI should only hide things as a convenience. The backend must enforce every permission (**Needs validation** against backend routes). Add route-level guards based on server-provided permissions.

### S3. Rating authorization never evaluated — Confirmed

- `RatingSection.jsx:39-47` defines `async function isAuthorizedToRate()`, but lines 278, 289, 299 and 306 use `!isAuthorizedToRate`. A function reference is always truthy, so the check is always `false` and the form is open to everyone.
- Even if it were called, an un-awaited async call returns a truthy Promise.

## High

### S4. Auth token in a JS-readable, non-secure cookie, 30-day lifetime

- `contextprovider.jsx:51-56` sets `expires: 30, secure: false, sameSite: "Lax"`.
- Any XSS gets the token. `secure:false` means it is sent over plain HTTP.
- **Fix:** have the backend issue an HttpOnly, Secure, SameSite cookie and keep a short access-token lifetime. If a bearer token has to stay, use `secure: true`, a short expiry and refresh-token rotation.

### S5. Cleartext, hardcoded API URL

- `axiosClient.js:5` hardcodes `http://localhost:4000/api`.
- `VITE_API_BASE_URL` and `VITE_SOCKET_URL` are declared in `.env.example` but never used for the API.
- Production needs HTTPS. The `Authorization: Bearer undefined` header is also sent when logged out (`axiosClient.js:8,14`).

### S6. Activation tokens exposed to the admin client and sent in the query string

- `admin/pages/PendingUsers.jsx:40-42,62-64`: the API returns `activation_token`, and approve/reject sends `params: { activationToken }`.
- Query strings end up in logs, history and proxies. Use an opaque user ID and a POST body.

### S7. Sensitive data over GET query strings

- `services/apiUser.js` `forgetPassword` calls `POST /users/forget-password?email=${email}` with the email **unencoded** (it is also injectable via `&`).
- `loginAction` navigates to `/otp?email=...`. This leaks the email into history and referrers.
- Use a JSON body and `encodeURIComponent`.

### S8. OTP/reset flow trust and brute force — Needs validation

- The OTP page trusts `?email=` from the URL. Brute-force protection must exist on the backend (rate limit, attempt cap, expiry).
- `components/OTPInput.jsx:180` renders the entered OTP in plain text (`Entered value: {otp}`). This is a debug leftover, a shoulder-surfing risk, and shows in screen recordings.
- `views/auth/reset_password.jsx` reads `token` from the URL but `resetPasswordAction` also needs `email`, which the page never checks.

### S9. Unvalidated links and image handling

- `components/Notification.jsx:29-33` renders any notification line starting with `http` as `<a href>`. Phishing is possible if notification text is user-influenced. Validate the scheme and host, and add `rel="noopener noreferrer"`.
- Register and account flows convert uploads to `data:image/jpeg;base64,...` with a hardcoded MIME type (`utils/convertImage.js`). There is no client size or type validation beyond `accept="image/*"`. The backend must validate (**Needs validation**). Rendering uses `<img src>` only, which is safe from script execution.

## Medium

### S10. Healthcare and PII data handling

- The app handles patient BMI, diagnosis, comorbidities, CPT/ICD codes and doctor details (`views/surgery/createSurgery.jsx`).
- Review compliance obligations (HIPAA/GDPR or local law) for transport encryption, audit logging, access control and retention.
- `console.log` of API errors across `services/*` (30+ occurrences) may leak PII or tokens in shared or production browsers.

### S11. Socket.IO connection

- `contextprovider.jsx:83` calls `io(SOCKET_URL, { withCredentials: true })` and never sends the token. How the server authenticates is unclear (**Needs validation**).
- Notifications are subscribed by channel `notification:${user.id}`, where `user.id` comes from the unverified client-side decode. The server must authorize per-user rooms.

### S12. No security headers or CSP, and no logout invalidation

- `index.html` has no CSP. Deployment hosting must add CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy` and `frame-ancestors`.
- The 401 handler removes the cookie but never calls any backend logout or revocation.
- Logout (`Drawer.jsx:217-222`) crashes before the token is cleared (see bug B2).

### S13. Account deletion

- `myAccount.jsx` uses `window.confirm` and then deletes with no re-authentication or password check, and the intent travels via a hidden form field. Require password or OTP confirmation.

## Low / Informational

- `.env.example` suggests secrets in `VITE_*` variables. Add a comment saying that never belongs in a client bundle.
- Dependencies include alpha/beta packages (`@base-ui-components/react@1.0.0-alpha`, `@mui/joy@beta`, `@mui/base@beta`) and unused JWT libraries (`jwt-decode`, `jose`). Run `npm audit` after installing.
- `chartjs@0.3.24` is an unrelated, abandoned package that shadows the real `chart.js`. Remove it (supply-chain risk).
