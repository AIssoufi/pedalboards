# Sign-in, sessions and roles

How the sign-in of the members works, with GitHub, Google or a link by email. Its routes are in
[Accounts of the members](member-routes.md), and the steps that set it up in
[Member accounts](../../docs/development/sign-in-settings.md).

- **Session**: a random id in the `__Secure-pb_session` cookie, `HttpOnly`, `Secure`,
  `SameSite=Lax`, on the domain `pedalboards.issoufi.fr` (`COOKIE_DOMAIN`), so that the admin
  host receives it too. It lasts 30 days, renewed once a day while the member comes back, and
  signing out deletes it in D1.
- **Sign-in link**: it works once, for 15 minutes, and D1 keeps only its hash. Resend sends it
  from `EMAIL_FROM`. One address receives 1 link a minute and 5 an hour, and one IP address asks
  for 10 an hour; the other sign-in routes take 60 requests a minute from one IP address. A
  Turnstile check guards the form: the deployed Worker sends no link without it.
- **Linked methods**: GitHub, Google and the link lead to one account when they give the same
  address, and only when the provider has verified it.
- **Kept from GitHub and Google**: the display name, at the first sign-in, and the login of each
  linked account. The picture is not kept, nor the ID token, which holds its address: the hooks of
  [`src/auth.js`](../src/auth.js) leave both out, and triggers of the database empty the two
  columns.
- **Suspension**: a suspended member opens no new session. The link of an email and the return
  from GitHub or Google send them back to the sign-in page with `?error=ACCOUNT_SUSPENDED`, which
  the page explains; a request answers `403` with that code.
- **Signing in again**: each session keeps how it was opened, `github`, `google` or `email`, which
  `GET /api/me` gives as `signInMethod` (`null` for a session opened before #332). Better Auth
  disconnects a GitHub or Google account only within a day of the sign-in, and answers `403`
  after that; the account settings then start the same sign-in again, back to
  `/me/settings#sign-in-methods`.
- **Roles**: `member` for any account, `author` and `owner` given on the server only. A route
  checks its role with `createRoleCheck` after `createSessionCheck`
  ([`src/session.js`](../src/session.js)): `401` without a session, `403` for another role or a
  suspended account.
- **Settings**: the secrets, which the owner sets with `wrangler secret put` and never go to the
  repository, are `BETTER_AUTH_SECRET` (32 characters or more), `GITHUB_CLIENT_ID` and
  `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY` and
  `TURNSTILE_SECRET_KEY`. Without the first, `/api/auth/*` answers `503` and `/api/me` `401`;
  without a pair, its provider is not offered.
- **Daily purge**: every day at 03:00 UTC, a Cron Trigger of `wrangler.jsonc` runs
  [`src/db/purge.js`](../src/db/purge.js). It deletes the ended sessions (with their IP address and
  browser), the expired sign-in links (with the address they went to) and the rate limit records
  and sign-in emails older than an hour, which Better Auth would only delete when it reads them
  again. The privacy page of the site promises that they go within a day.
