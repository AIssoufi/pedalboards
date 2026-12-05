# 0017. Accounts for visitors, signed in with a code by email

- Date: 2026-12-05
- Status: Proposed
- Leaves [0014](0014-put-the-admin-online.md) as it is: the admin keeps Cloudflare Access, for
  the owner only

## Context

- The owner wants visitors of the site to sign in and create an account
  ([#288](https://github.com/AIssoufi/pedalboards/issues/288)). They chose its purpose: keep the
  favourites and the pedalboard on the account, to find them on every device. Nothing that a
  visitor saves becomes public.
- Today both live in the `localStorage` of the browser:
  - `pb-favourites`, up to 100 plugin ids;
  - `pb-board`, a name of 60 characters at most and up to 100 pedals, each an id and whether it
    is on.
- The site works without an account, and keeps working that way: an account is optional.
- The API is a Worker on `pedalboards.issoufi.fr/api/*`, with D1. The site calls it on its own
  origin, so a cookie of that host reaches it with no cross-origin request.
- An account holds an email address: personal data, under the GDPR.

## Decision

### Sign-in: a one-time code by email, no password

- **One screen signs in and creates the account.** The visitor gives an email address, receives a
  code of 6 digits, and types it. The first valid code creates the account.
- **The code** lasts 10 minutes, allows 5 attempts, and is stored hashed. A new code replaces the
  previous one.
- **Limits** against abuse of the sending:
  - one code a minute and 5 an hour for an address;
  - 20 requests an hour for an IP address, with the rate limiting binding of Workers;
  - a Cloudflare Turnstile check on the form that asks for a code, so that a script cannot make
    the site email strangers.
- **The email** goes out with Cloudflare Email Service, from `no-reply@pedalboards.issoufi.fr`.
  The zone is on Cloudflare, which adds the SPF and DKIM records of the sending domain.

### Library: Better Auth on D1

- Better Auth, with its `emailOTP` plugin, gives the codes, the sessions, their rotation and the
  limits. Writing them by hand would take hundreds of lines of security code to get right, which
  is the core of the library.
- It runs in the Worker on D1, under `/api/auth/*`. Its tables come with a migration in
  `migrations/`, applied like the others.
- Its secret, which signs the cookies, is a Worker secret that the owner sets once with
  `wrangler secret put`. It never goes to the repository.

### Session: a cookie of the site

- `HttpOnly`, `Secure`, `SameSite=Lax` and `Path=/api`, on `pedalboards.issoufi.fr`, for 30 days,
  renewed while the visitor comes back. Signing out deletes the session in D1.
- The routes that change data accept JSON only and check the `Origin` header, which blocks the
  forms and the requests of other sites.
- The account routes send no CORS header. The read routes of the catalogue keep
  `Access-Control-Allow-Origin: *`, with `GET` only.

### Data of the account

| Route | Answers |
| --- | --- |
| `GET /api/account` | the email of the signed-in visitor, `401` without a session |
| `GET`, `PUT /api/account/favourites` | the ids of the favourites, in their order |
| `GET`, `PUT /api/account/board` | the name and the pedals of the pedalboard |
| `DELETE /api/account` | erases the account, its sessions and its data |

- The limits of today stay: 100 favourites, 100 pedals, a name of 60 characters. The API refuses
  an id of a plugin that does not exist.
- One pedalboard for each account, as on the site today.

### The site

- The header gets a Sign in button, and an account menu once signed in: the email, Sign out and
  Delete my account.
- On the first sign-in on a device, the site merges what it holds with the account:
  - the favourites of both, those of the account first, up to 100;
  - the pedalboard of the account if it has pedals, the one of the device otherwise.
- Signed in, each change also goes to the account. The `localStorage` copy stays, so the site
  shows the data at once and works if the API does not answer.
- Signing out keeps the data on the device.
- A Privacy page says what is kept (the email, the favourites, the pedalboard), why, for how long
  (until the account is deleted), and how to delete it.

### What stays out

- Visitor accounts never reach the admin: Access, its own host and its owner-only policy do not
  change.
- No public profile, shared pedalboard or review: each would need a display name and moderation,
  a later decision.

## Alternatives considered

- **Sign in with GitHub or Google.** One click for those who have an account there, but the
  owner would create and renew an OAuth application for each, keep its secret, and pass the
  consent screen of Google. Many musicians have no GitHub account. A provider can join the email
  code later, since Better Auth supports both.
- **Email and password.** A password hash to keep, and a reset that needs an email anyway.
- **Passkeys only.** No email to send, but a visitor who loses their device loses the account
  with no way back. Better Auth can add them next to the email code later.
- **Cloudflare Access for visitors.** Its free plan stops at 50 users, and its login page shows
  the Cloudflare brand.
- **A hosted service, such as Clerk or Auth0.** The addresses would live at a third party, under
  its prices and its terms.
- **Another sender, such as Resend.** A third party with an API key to keep. It stays the way out
  if Email Service, in public beta since April 2026, fails the site.

## Consequences

- A visitor finds their favourites and their pedalboard on every device, once signed in.
- The site keeps personal data: the email of each account, until the visitor deletes it. The
  Privacy page and the account deletion come with the first release.
- New resources on the account, within its free plan: the sending domain of Email Service, a
  Turnstile widget, and the secrets of Better Auth and Turnstile. The owner creates them from a
  checklist in `docs/development.md`.
- The Worker bundle grows by Better Auth. The measured step goes to `docs/evolution.md` with the
  first release, and `pnpm check:bundle` checks that the account routes keep their session check.

## Tickets

1. API: Better Auth on D1, the email code through Email Service, Turnstile and the limits.
2. API: the routes of the account data and the deletion of the account.
3. Site: the sign-in screen and the account menu.
4. Site: the favourites and the pedalboard on the account, merged on the first sign-in.
5. Site: the Privacy page, and Delete my account.
6. Docs: the Cloudflare checklist of the owner, the measured step and the READMEs.
