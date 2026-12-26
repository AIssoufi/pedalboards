# 0017. Member accounts, plugin authors and no audience measurement

- Date: 2026-12-05
- Status: Accepted
- Supersedes the sign-in part of [0014](0014-put-the-admin-online.md): Cloudflare Access is no
  longer the way into the admin

## Context

- The owner wants member accounts on the site, and a plugin author role whose proposals the owner
  reviews ([#288](https://github.com/AIssoufi/pedalboards/issues/288)). Their screens are
  in the mockups of the project, and the choices made on them in
  [0024](0024-design-decisions-of-the-member-accounts.md):
  - on the site: sign in, the account menu, My pedalboards, the shared pedalboard page, the
    account settings, the privacy page and the terms;
  - in the admin: the author space, the review queue and the members.
- Today the browser keeps the favourites, one pedalboard and the comparison (`pb-favourites`,
  `pb-board`, `pb-compare`), and Cloudflare Access lets the owner alone into the admin.
- Members sign up freely, and authors work in the admin: a closed list of people, such as the
  policy of Access (free up to 50 users), no longer fits.
- An account holds personal data under the GDPR, and the site is published from France, under
  the CNIL.
- The Worker runs on the free plan of Workers. There, Cloudflare Email Service sends to the
  verified addresses of the account only: any other recipient needs Workers Paid
  ([limits](https://developers.cloudflare.com/email-service/platform/limits/), 2026-11-30).

## Decision

### Sign-in: GitHub, Google or a link by email, no password

- `/signin` offers the three; the same buttons create the account. The link works once, for
  15 minutes. After the sign-in, the visitor goes back to the page they came from.
- The three ways lead to one account when they give the same verified email address.
- Rate limits on the sign-in and on the link emails, for an address and for an IP address. An
  invisible Turnstile check on the email form keeps scripts from making the site email strangers.

### Library: Better Auth

| | Better Auth | Arctic, sessions of our own |
| --- | --- | --- |
| Covers | OAuth, links by email, sessions, linked accounts, rate limits | OAuth only |
| D1 | takes the binding, through its Kysely dialect | our own tables and queries |
| Maintenance | a company and many contributors | one maintainer, no semantic versions |
| Size | the larger bundle | a small one |

- Better Auth, with its `magicLink` plugin and the GitHub and Google providers. With Arctic, the
  sessions, the links, the linking of accounts and the limits would be security code of our own.
- It runs in the Worker on `/api/auth/*`, and its tables come with a migration in `migrations/`.
- `pnpm check:bundle` measures it, against the size limit of the free plan. The replacements are in
  [Way out](#way-out).

### Email: Resend, on its free plan, the owner's choice

| Provider | Price | Quota | Note |
| --- | --- | --- | --- |
| Resend | free | 100 a day, 3,000 a month | a new processor and an API key |
| Cloudflare Email Service | Workers Paid, $5 a month | 3,000 a month included | no new processor |
| Brevo | free | 300 a day | French, but its mark on each email of the free plan |

- The sign-in links need a few emails a day: Resend fits at no cost, from
  `no-reply@pedalboards.issoufi.fr`. Changing the provider later changes one function.
- The provider becomes a processor named on the privacy page. How to change it:
  [0027](0027-emails-through-resend.md).

### Sessions

- A random id in the `pb_session` cookie: `HttpOnly`, `Secure`, `SameSite=Lax` (so that the
  return of OAuth works), on the domain `pedalboards.issoufi.fr`, so that the admin host receives
  it too.
- The session lives in D1, for 30 days, renewed while the member comes back. Signing out, deleting
  the account and a suspension revoke it.
- Every write checks the `Origin` header against the site and the admin. The account routes send
  no CORS header; the read routes of the catalogue keep `Access-Control-Allow-Origin: *`.

### Roles

- `member`: any account. `author`: granted by the owner, or by the first approved proposal of a
  member. `owner`: given once, by the owner, with a command of the checklist that changes their own
  account in D1. Never from the UI, and no email address in the repository or in the config.
- Every route checks the role on the server, and `pnpm check:bundle` fails when a route of an
  account or of the owner is mounted without its check.
- A suspended member cannot sign in; their public boards are hidden and their proposals paused.
- An append-only log keeps the owner's decisions on proposals and every role change.

### The admin leaves Cloudflare Access, the owner's choice

- The admin signs in through the site, and its routes check the `owner` or the `author` role.
  The two Access applications (the admin and its favicon) are removed.
- Today Access trusts a code sent to the owner's mailbox; the link by email trusts the same
  mailbox, and GitHub or Google add their own second factor. What protects the owner's routes is
  then the role check, tested route by route.

### Data

- Tables: the users (email, display name, role, status, created), their sign-in
  methods, the sessions and the verifications of Better Auth; the boards (owner, name, the ordered
  chain with each pedal on or off, description, public flag, public slug, updated); the
  favourites; the submissions (author, new or update, target plugin, proposed fields in JSON,
  picture key, status, owner note, dates); the log.
- The limits of today stay: 100 favourites, 100 pedals and a name of 60 characters for a board.
- A public slug is random, so that it reveals neither the name nor the number of boards. A
  private board is never reachable by it.
- Routes, all JSON: `/api/auth/*`; `GET`, `PATCH` and `DELETE /api/me`; `GET /api/me/export`;
  `/api/me/boards` and `/api/me/favourites`; `GET /api/boards/:slug`, public; `/api/me/submissions`
  for authors; `/api/admin/submissions`, `/api/admin/submissions/:id/decision` and
  `/api/admin/members` for the owner.
- Approving a proposal writes the plugin and its picture together: the picture is copied first,
  then the plugin is written, and a failure removes the copy.

### Audience measurement: none, so no cookie banner

- The site measures no audience. What it keeps on the device is needed by the service the
  visitor asks for (the session, the theme, the boards, the favourites, the comparison), which the
  CNIL exempts from consent.
- So the banner and the cookie settings of the handoff do not ship, nor its link in the footer.
  Choosing a tool with cookies later reopens them.

### Privacy

- Collect only what the screens show: the accounts keep neither the picture of the GitHub or Google
  account nor the ID token of the sign-in, which holds its address (#460).
- Export: everything about the member in one JSON file, from the settings.
- Deletion: the profile, the sign-in methods, the sessions, the boards and the favourites go; the
  approved plugins stay, credited to "a former member"; pending proposals are dropped.
- Retention: a daily Cron Trigger of the Worker erases the ended sessions, the unused sign-in
  links and the rate limit records, which hold IP addresses and email addresses (#304).
- The privacy page names the processors (Cloudflare, the email provider, GitHub and Google) and
  the right to complain to the CNIL. A legal notice page says who publishes and who hosts the site.
- The owner fills in the highlighted parts of the privacy page and of the terms before they go
  live: the contact address, the durations, the dates and the email provider.

## Alternatives considered

- **Keep Access as the way in, or as a second sign-in for the owner.** A closed list cannot let
  members in, and authors need the admin. As a second layer on the owner's routes only, the owner
  would sign in twice, and the admin would have to handle the redirect of Access on calls of its
  API.
- **A code by email**, the first draft of this record. The owner's screens chose a link.
- **Passwords.** A hash to keep, and a reset that needs an email anyway.
- **A hosted service, such as Clerk or Auth0.** The members would live at a third party, under
  its prices and its terms.
- **Cloudflare Web Analytics, or Matomo set up for the exemption of the CNIL.** No proof that the
  first fits the exemption, and the second needs a host of its own. Nothing asks for figures yet.

## Consequences

- Members find their boards and favourites on every device, share a board, and propose plugins
  that the owner reviews before they reach the site.
- The site keeps personal data, and the privacy page, the export and the deletion ship with the
  accounts.
- The owner creates, from the checklist of
  [#291](https://github.com/AIssoufi/pedalboards/issues/291), before the sign-in screen goes live:
  - a GitHub OAuth application and a Google OAuth client;
  - the account of the email provider and its DNS records;
  - a Turnstile widget;
  - the Worker secrets: the auth secret, the two OAuth clients, the email key and the Turnstile
    key.
- The Worker bundle grows by Better Auth: the measured step goes to
  [`docs/evolution/member-accounts.md`](../evolution/member-accounts.md) with
  [#292](https://github.com/AIssoufi/pedalboards/issues/292).

## Way out

Added on 2026-12-26 ([#507](https://github.com/AIssoufi/pedalboards/issues/507)), for the sign-in:
Better Auth, GitHub and Google. The emails have theirs in [0027](0027-emails-through-resend.md),
the check against robots in [0028](0028-check-against-robots-with-turnstile.md).

- **Port**, in `pedalboards-core-service`: `createSessionCheck` and `createRoleCheck` of
  `src/session.js`, which give the routes our own member (`id`, `email`, `name`, `role`).
- **Adapter:** `src/auth.js`, which knows GitHub and Google, and `src/routes/auth.js`. The lint
  refuses `better-auth` elsewhere, but for the first two leaks.
- **Leaks**, in the same folder: `src/session.js` and `src/routes/me.js`, which import it; its
  paths, cookies and codes in `src/constants.js`; its secret in `src/worker-app.js`; its tables in
  `src/db/` (`accounts.js`, `members.js`, `purge.js`, `sign-in-emails.js`).
- **Leaks in the apps:** its routes in `src/services/constants.js` of both, and in the frontend in
  `src/services/account.service.js` and `smoke/constants.mjs`; its refusal of an unlink in
  `src/pages/account-settings/sign-in-methods/constants.js`; its cookies on the privacy page.

| Replacement | What it lacks |
| --- | --- |
| Sessions and OAuth calls of our own | All the security code to write and keep: links by email, linked accounts, limits. Arctic, the library compared above, is deprecated since July 2026 |
| Clerk, hosted, free up to 50,000 users a month | The members at a third party, the reason for its refusal above, and its screens and scripts in the site |

The steps to change:

1. **Code:** the adapter, the two imports, the paths of both apps. The routes keep their checks.
2. **Settings:** the callback addresses at GitHub and Google, their secrets and the new keys.
3. **Data:** `users` stays, and its id stays the key of the boards, the favourites and the
   proposals. `accounts` gives the GitHub or Google id of each member. No password to move.
4. **Members:** one new sign-in, with the same button or a link by email.

**Expensive to leave:** the links by email, the linking of accounts and the limits, which Better
Auth gives today. GitHub or Google alone costs little to drop: their members sign in with a link
sent to the same address.

## Tickets

Issues [#290](https://github.com/AIssoufi/pedalboards/issues/290) to
[#299](https://github.com/AIssoufi/pedalboards/issues/299), under
[#288](https://github.com/AIssoufi/pedalboards/issues/288).
