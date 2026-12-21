# Phase 5 screenshots

Evidence for section 12 of `docs/PLAN.md`. Each file is `<theme>-<screen>.png`, at 1440x900, taken
against the local API (Development, seeded admin) and the Vite dev server.

- `before/` is the app at `86c8f7d`, before the design-token pass.
- `after/` is the same screens after it.

Screens: `login`, `otp`, `dashboard` (`/admin/dashboard`), `surgeries`, `create-surgery`,
`admin-users`, `notifications`, `account`. Both folders hold the same set, so a pair can be compared
side by side.

The capture script is not committed; it logs in through the real login and OTP screens using the
Development OTP sink, then visits each route in both themes.
