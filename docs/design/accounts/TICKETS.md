# Proposed issues

One GitHub issue each, in this order. Tickets 1 and 2 need the owner's answer before any screen.
Screenshot numbers refer to `screenshots/site/`; names to `screenshots/admin/`.

## 1. Decision record: accounts, roles and audience measurement

- The choices of README section 2: auth library, email provider, sessions, roles, audience tool
  (and so whether a cookie banner is needed). It supersedes the Cloudflare Access choice of the
  admin package.
- Acceptance: the owner approves the record.

## 2. Legal texts

- The owner fills in the highlighted parts of the privacy page and the terms, and the legal
  notice; the agent turns them into the `/privacy`, `/terms` and `/legal` pages (16, 17).
- Acceptance: no placeholder left; the pages are linked from the footer and from the sign-in.

## 3. Database and accounts API

- Migrations of README section 3, the auth library wired on `/api/auth/*`, sessions, role checks,
  rate limits, `GET` and `PATCH /api/me`.
- Acceptance: tests for sign-in by each method, an expired or revoked session, a member calling an
  owner route (`403`), the rate limits.

## 4. Sign in, header menu and footer (screenshots 01 to 05)

- `/signin` with its three states, return to the previous page, the avatar menu by role, sign out,
  the footer on every page.
- Acceptance: the menu works with the keyboard; signed out, no account link leads to a dead end.

## 5. Boards in the account (screenshots 06 to 09)

- Save prompt, saving to the account, My pedalboards with visibility, delete and the import of
  the boards kept in the browser.
- Acceptance: a board saved on one device appears on another; importing twice adds nothing twice.

## 6. Shared board page (screenshots 10, 11)

- `/b/:slug`, copy the link, copy to my pedalboards, sign-in prompt, Open Graph tags, 404 when
  private or deleted.
- Acceptance: a private board is never reachable by its slug.

## 7. Account settings (screenshots 12, 13)

- Profile, sign-in methods (never remove the last one), JSON export, account deletion with its
  confirmation and goodbye screen.
- Acceptance: after deletion the member's data is gone from every table but the approved plugins,
  and the session no longer works.

## 8. Author space (my-plugins, propose-plugin, changes-requested)

- Sidebar by role, My plugins with statuses and notes, propose a plugin, propose changes to an own
  plugin, withdraw, `/api/me/submissions`.
- Acceptance: an author cannot propose changes to another author's plugin; a proposal never
  changes the site before approval.

## 9. Review queue and members (review-queue, review-detail, review-ask-changes, members)

- Queue with tabs, comparison of fields, automatic checks, the three decisions with the required
  note, emails to the author, decision log; members page with roles and suspension.
- Acceptance: approving publishes plugin and picture together; every decision and role change is
  in the log.

## 10. Cookie consent (screenshots 14, 15), only if ticket 1 picks a tool with cookies

- Banner, settings dialog, nothing set before consent, choice kept 6 months, footer link.
- Acceptance: refusing is as quick as accepting; with no choice made, no audience cookie exists.

## 11. Emails

- Sign-in link, decision on a proposal, author role granted, account deleted: short, plain,
  in the look of the site, in English.
- Acceptance: each email has a text version and works without images.
