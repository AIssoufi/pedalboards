# Proposed issues

One GitHub issue each, in this order. The first two are decisions and settings that the owner
validates before any admin screen is built. Screenshot numbers refer to `screenshots/`.

## 1. Decision record: put the admin online

- Write `docs/decisions/00xx-put-the-admin-online.md` with the choices of README section 1:
  sign-in (Cloudflare Access or own sign-in), host (`admin.pedalboards.issoufi.fr` or `/admin`),
  write routes under `/api/admin/*`, production R2 bucket, CORS, restore of D1.
- It supersedes the "not deployed" part of decision record 0005.
- Acceptance: the owner approves the record; nothing else changes.

## 2. Cloudflare settings (owner, with the agent's checklist)

- The agent writes the step by step checklist in `docs/development.md`; the owner applies it in
  the Cloudflare dashboard: Access application and policy (owner's email only) for the admin host
  and `/api/admin/*`, production R2 bucket, Pages project of the admin if option A.
- Acceptance: an unauthenticated request to `/api/admin/plugins` is stopped by Access.

## 3. Core service: protected write routes in production

- Mount the write routes under `/api/admin/*` in the deployed Worker, behind a middleware that
  checks the identity (the Access token, or the session of option B) and answers `401` otherwise.
- Bind the production R2 bucket; keep the type and size limits of the images.
- CORS of the write routes: the admin origin only; read routes unchanged.
- `check:bundle`: fails when a write route is mounted without the identity check.
- Acceptance: tests for a valid, missing, expired and forged identity on each write route; the
  read routes answer exactly as before.

## 4. Admin app on Vite and React 19 (closes #45)

- Rebuild `pedalboards-cms` on the stack of the frontend, with the tokens, fonts, theme script and
  `tokens-admin.css`; layout with the sidebar (top bar on a phone), theme button, sign out.
- Acceptance: `pnpm start:cms` starts on Node.js 26; CI jobs of the CMS updated (lint, test,
  build); the old Create React App tooling and its Dependabot exceptions removed.

## 5. Plugins list (screenshots 02, 09, 11)

- Tiles from the facets route and the API status, searchable table, pagination, View on the site,
  empty search state.
- Acceptance: search and page live in the URL; the table scrolls at 390 px.

## 6. Add and edit a plugin (screenshots 03, 04, 05, 06, 12)

- The form with its three cards, chips for categories, control rows, live preview, picture drop
  zone, sticky bar, validation rules and messages, `409` banner, success toast, unsaved changes
  guard.
- Acceptance: each validation rule has a test; a created plugin appears on the site at once.

## 7. Delete a plugin (screenshot 07)

- The `alertdialog` from the table and from the form, the toast, the row removed after success.
- Acceptance: focus starts on "Keep it", Escape closes, the focus goes back to the button that
  opened it.

## 8. Errors and loading

- API unreachable banner (screenshot 08), "Try again", skeleton rows while loading, messages of
  the API shown as today's CMS does.
- Acceptance: each state reachable in a test.

## 9. Sign in and sign out (screenshots 01, 10)

- Option A: sign out through `/cdn-cgi/access/logout`, the sidebar shows the Access email, no
  sign in screen. Option B: the sign in screen, its two error messages, the session.
- Acceptance: a signed out visitor never sees an admin page or reaches a write route.

## 10. Deploy and document

- Deploy the admin, link it nowhere on the public site, update the root README, the development
  guide and the README of the CMS.
- Acceptance: the owner signs in on the deployed admin, edits a plugin, sees the change on the
  site, and the visual test covers every screen at 390 px and 1280 px in both themes.
