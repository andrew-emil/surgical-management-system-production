# Phase 5 screenshots

Evidence for section 12 of `docs/PLAN.md`. Each file is `<theme>-<screen>.png` at 1440x900, taken
against the local API (Development, seeded admin) in the built app (`vite preview`, `/api` proxied),
after logging in through the real login and OTP screens with the Development OTP sink.

- `after/` is the current app. All sixteen images are real pages, 35-240 KB each.
- `before/` is the app at `86c8f7d`, before the design-token pass. The login and OTP pairs are real.
  **The six authenticated images in `before/` are blank pages of about 6 KB**, and that is a true
  record of that commit, not a capture failure: `AdminLayout` decided before the session bootstrap
  finished, so a hard navigation to any authenticated route bounced the user away. The bug was found
  and fixed in `beb30d8` (piece 2), which is why the same six screens are real in `after/`.
  Treat the token-pass comparison as honest for login and OTP only; for the other six, `after/` is
  the evidence and `before/` records a broken state.
- `shell/` is the admin area inside the new `AppShell` (piece 2), one image per admin route, each
  with its `PageHeader` h1.

The capture scripts are not committed; they log in through the real screens, then visit each route in
both themes.
