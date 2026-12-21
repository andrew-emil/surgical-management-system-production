# 02 – Bugs, Errors & Code Review

Paths are relative to `frontend/src/`.

## Critical (crash or total feature failure)

| ID  | Location                                                                                | Problem                                                                                                                                                                                                                                                                                                           |
| --- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | `axiosClient.js:18-30`                                                                  | The response error interceptor returns `undefined` for non-401 errors instead of `Promise.reject(error)`. Every `await axiosClient.*` then resolves to `undefined`, and `catch` blocks that read `err.response.data.message` throw again. It also crashes on network/CORS errors (`error.response` is undefined). |
| B2  | `components/Drawer.jsx:217-222`                                                         | Logout calls `setUser(null)`, but `ContextProvider` does not expose `setUser`, so it throws `TypeError` before `setToken(null)` runs. **Logout is broken.**                                                                                                                                                       |
| B3  | `views/auth/reset_password.jsx:23-27`                                                   | `state` is used on line 23 before `const { state } = useNavigation()` on line 26, which throws a ReferenceError (TDZ). `useNavigate` is never called (`const navigate = useNavigate;`), and `navigate()` is called during render. The page crashes.                                                               |
| B4  | `views/auth/forgot_password.jsx:65`                                                     | `disabled={!emailRef.current.value}` throws on first render because the ref is null. On error (line 27) `return` happens without `setIsLoading(false)`, leaving the spinner stuck.                                                                                                                                |
| B5  | `views/auth/register.jsx:104`                                                           | `actionData.message` throws on first render because `actionData` is undefined. Also `reader.readAsArrayBuffer` followed by `setImagePreview(reader.result)` (lines 61-71) sets an ArrayBuffer as an image source.                                                                                                 |
| B6  | `views/auth/myAccount.jsx:62-63`                                                        | `const { token } = actionData; setToken(token);` throws before any action, and `setToken` runs during render (side effect, loops).                                                                                                                                                                                |
| B7  | `components/adminLayout.jsx:13`                                                         | The admin guard checks `user.role`, but the token field is `userRole`, so real admins are locked out.                                                                                                                                                                                                             |
| B8  | `components/adminLayout.jsx`, `components/dashboard.jsx`, `router.jsx:190-214`          | A Toolpad in-memory router and React Router both render. `<Dashboard/>` and `<Outlet/>` stack, so admin pages mount twice. Deep links and refresh break, and pages receive undefined props. Route names differ (`/admin/roles/edit` vs `/roles/edit-role`).                                                       |
| B9  | `admin/components/ComplicationsChart.jsx`, `SuccesRateChart.jsx`                        | `chartData` stays `null` on failed fetch and `<Bar data={null}/>` crashes the whole dashboard. `legend: { position: true }` is invalid.                                                                                                                                                                           |
| B10 | `admin/pages/AffiliationDetails.jsx:89-92`                                              | Department delete uses `filter(d => d.id === departmentId)`. It keeps **only** the deleted one (should be `!==`).                                                                                                                                                                                                 |
| B11 | `admin/pages/editDepartment.jsx:19-20`, `views/procedure-type/EditProcedureType.jsx:29` | `const { x } = location.state;` crashes on refresh or direct URL (state is null). The same pattern probably exists in other edit pages (edit-surgery, surgical-roles/edit, equipments).                                                                                                                           |
| B12 | `views/surgery/createSurgery.jsx:56-92`                                                 | Every fetch is `.catch((err) => {})`. A failed request leaves `loading` true forever (infinite skeleton). `setLoading(false)` is toggled by three independent requests (race). `!procedure` validation is always false because `procedure` is `[]`.                                                               |

## High

- **Duplicate or killed socket.** `Drawer.jsx:250-264` and `hooks/useNotifications .jsx` both attach `notification:${user.id}`, so notifications duplicate. Drawer's cleanup calls `socket.disconnect()` on the shared socket. `contextprovider.jsx:81-116` has `socket` in the effect deps, so state changes re-run the effect and can create duplicate connections.
- **Broken links in `Drawer.jsx`:** `/home` (route is `/`, lines 356/449/622), `auth_request` navigates without `:surgeryId`, and global search navigates to `/surgeryDetails` with state while the route is `/surgeryDetails/:surgeryId`. `navigate(undefined)` for unknown notification types. Sidebar items use `<a href>` (full page reload) instead of `<Link>`.
- **`RatingSection.jsx`:** `review.user.id === token.id` compares against a JWT string, so users can never edit or delete their own review (line 125). `review.user.name.split(" ")[1][0]` crashes on single-word names (line 136). `ratings?.average.toFixed(1)` crashes on null (line 246). A null star value can be submitted.
- **`UsersPage.jsx`:** an async call inside a `setState` updater (170-181) causes double requests and a stale `targetRoleId`. The list is never refreshed after promote or delegate. `user.role.id` crashes when role is null (278). `msg` permanently masks `err` in the snackbar. `RoleSelectionDialog` is defined inside the component and remounts on every render.
- **`PendingUsers.jsx`:** a single shared `showRejectForm` and `rejectionReason` opens the reject form on **all** cards. `err.data.message` is always wrong (axios error shape). `handleReject` is not awaited before the form is reset.
- **`AuditTrailTable.jsx:84-93`:** nothing loads until all 3 filters are set. Pagination breaks without them. Search uses a stale `page`. Typo `error.respose`.
- **`ReportPanel.jsx:69-85`:** typo `error.respose.data.message` always throws. `responseType: "blob"` errors can't be read as JSON. The blob URL is never revoked.
- **`EditAffiliation.jsx:22-55`:** `institutionTypes[...toUpperCase()]` fails for multi-word types (space vs underscore), so the type is wiped. `affiliation` null crash.
- **`AddRole`/`EditRole`:** role can be its own parent, a parent is forced as required (no root roles), payload key mismatch (`permissionActions` vs `permissions`), direct state mutation of requirements, `required` on a fieldset does not block empty permissions, and an unreachable `if (!roleId)` after `if (loading)`.
- **`PendingUsers`, `AffiliationPage`, `UsersPage`, `Drawer`:** unhandled promise rejections (no try/catch) because of B1.
- **`login.jsx:25`:** `useState(navigate.state === "loading")` freezes the loading flag at the initial value, so the spinner never shows.
- **`utils/convertImage.js`:** `String.fromCharCode(...bytes)` throws `RangeError` for large images (stack overflow above about 100 KB). The MIME is hardcoded to JPEG.
- **`darkmodeButton.jsx`:** corrupted SVG data URIs (broken URL text), so icons don't render. Local `isDarkMode` state desyncs the desktop and mobile instances.
- **`OTPInput.jsx`:** partial paste fills the rest with spaces, `propTypes` are declared inside render, and it crashes when `otp` is undefined (used that way in `FormDIalog.jsx`).
- **`utils/authorizeUser.js:11`:** `user.permissions.length >= 0` is always true (should be `> 0`) and throws if `permissions` is undefined.
- **Mixed router imports:** files import from both `react-router` and `react-router-dom`. `react-router` is not a declared dependency (works only transitively).

## Medium

- `App.jsx` (with `QueryClientProvider`) is unused; `main.jsx` renders the router directly. `@tanstack/react-query` is therefore dead weight and there is no server-state cache (every page refetches via `useEffect`).
- `ThemeWrapper.jsx` calls `createTheme` on every render (no `useMemo`) and defines `palette.text.main` (invalid).
- `FeedbackForm.jsx` marks `actionData` `.isRequired`, which gives PropTypes warnings on first render.
- Login redirect uses the raw email in the URL without encoding (`/otp?email=${email}`).
- `Loading` and skeleton components render `<TableRow>` outside a `<Table>` (`TableLoading.jsx`, `RolesPage.jsx:58-82`), which produces invalid DOM nesting.
- `StyledComponents.jsx` passes `width` / `marginBottom` props straight to `TextField`, and declares a stateful component inside `styled()`.
- Grid v2 `item/xs/sm` props are ignored in MUI v6 (`ReportPanel.jsx:133`, `DataCountCards.jsx:46,100`, `RatingSection.jsx:244,249`).
- `DefaultLayout.jsx` wraps the page `<Outlet/>` in `<header>` instead of `<main>`.
- Duplicate ids: `id="standard-basic"` is reused across inputs in the same form (login/register/reset).
- Comparisons and booleans: `time`/`date` form values are sent as raw strings with no timezone handling (`createSurgery.jsx`).

## Dead code & hygiene

- Never-imported component: `components/FormDIalog.jsx`.
- Unused: `components/StarRating.jsx` (MUI `Rating readOnly` is used elsewhere), `authorizedUser` import in `Drawer.jsx`, `Skeleton` styled in `dashboard.jsx`, unused `jwt-decode`, `@mui/joy`, `@base-ui-components/react`, `chartjs`.
- ~35 `console.log`/`console.error` calls in `services/`, `loaders/`, `components/`.
- `Drawer.jsx` is ~1,170 lines with ~550 lines of copy-pasted `<ListItem>` blocks. Duplicates `utils/checkNotificationType.js`. An accidental Arabic character in key `"ُEquipments"` (line 742).
- File name problems: `hooks/useNotifications .jsx` (trailing space), `FormDIalog.jsx`, `SuccesRateChart.jsx`, mixed camel/Pascal-case file names (`editDepartment.jsx`, `adminLayout.jsx`, `darkmodeButton.jsx`).
- Typos in UI text: "Admin Pannel", "Verfiy Your Account", "Subscribe" button on the OTP dialog, raw slug "procedure-types", lowercase "affiliation details", and "Error exporting log" shown on a table load failure.
- Commented-out code and leftover template comments (`dashboard.jsx:179`, `StyledComponents.jsx:39`).
- ESLint config: `react/jsx-no-target-blank` off, `react-refresh/only-export-components` off, `ecmaVersion 2020`, and no `react/prop-types` handling (`eslint-disable` comments scattered). Lint has not been run in this audit.
