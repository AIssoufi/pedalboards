# Pedalboards accounts, plugin authors and cookies: handoff for the coding agent

This package adds **member accounts** to Pedalboards, a **plugin author** role whose proposals
the owner reviews, and the **privacy, terms and cookie** pieces that accounts bring. It builds on
the two earlier packages: the "studio dark" redesign of the site and the online admin. The owner,
Issoufi ADAM, has approved the direction.

- Design canvas (owner's account): https://claude.ai/artifact/CNh6Br2WNeNp5dq1JAozd8, pages
  "Accounts and cookies" and "Admin (CMS)" (row "Roles: plugin authors and owner review").
- Repository: https://github.com/AIssoufi/pedalboards

Read the root `CLAUDE.md` first: its rules win over anything here (JavaScript with JSDoc, one
folder per component, English, no em dash in the UI, one issue per change, `Refs: PEDAL-<n>`,
visual test at 390 px and 1280 px in both themes).

## Decisions since this package (6 December 2026)

These win over the rest of this brief and over the screenshots.

- **Name.** The owner's name is written "Issoufi ADAM"; his avatar initials are "IA".
- **Avatar.** No picture is taken from GitHub or Google: every avatar shows the member's
  initials. The settings no longer say where the picture comes from.
- **Email sending.** Resend, as recorded in the repository.
- **No consent banner.** The site measures no audience, so it sets only the cookies it needs.
  Do not build the banner, the cookie settings dialog or the "Cookie settings" footer link
  (screenshots 14 and 15, `CookieBanner`, `CookiePrefs`, `CookieConsent` in `design-source/`).
  The privacy page keeps its cookie table.
- **No Cloudflare Access.** It was removed on 6 December 2026. The site sign-in with the `owner`
  role is the only way into the admin.
- **The agent's questions**, answered by the designer:
  - P2 and P3: done as the agent proposed. P5, P7, E1, C1 and C2: kept as they are.
  - P1, reporting a public board: a visible "Report this board" link on the shared board page.
    It opens an email to the owner with the subject "Report: <board name>", the board URL and the
    line "Why should it be removed?". No report queue for now. The owner always answers the
    person who reported (EU Digital Services Act, articles 16 and 17).
  - P4: the rule stays. Making a board public also offers to set a display name, which stays
    optional.
  - P6: the check stays. The message reads "For your safety, disconnecting needs a recent
    sign-in." with a "Sign in again" button that comes back to Sign-in methods.
  - E2: suspending a member or hiding a board sends an email with the reason and the contact
    address to appeal; "Suspend" asks for a required reason. Restoring sends an email too.
    Removing the author role sends none.
  - P8, hiding a public board: on the shared board page, the signed-in owner gets a "Hide this
    board" button, placed by C3. It opens the same window as "Suspend", with a required reason.
    The board then answers 404 to everyone else. The owner still sees it, under the banner
    "Hidden from the public: <reason>" with a "Show it again" button, which sends the restoration
    email. On My pedalboards, the author's card reads "Hidden by the owner", without the Public
    toggle, with the reason and the contact address. Hiding and showing again each send the email
    of E2 and go in the log of the owner's decisions.
  - P9, the window of P4: only for a member without a display name, switching a board to Public
    opens "Sign your public board?": an optional "Display name" field, the line "Without a name,
    the board shows no author.", then "Make it public" and "Cancel". A member who has a name
    switches in one click.
  - P10, reporting a plugin: the page of each plugin has the link of P1, "Report this plugin",
    under its boxes. It opens an email to the owner with the subject "Report: <plugin name>", the
    address of the page and the line "Why should it be removed?". Nothing reports a proposal,
    which only its author and the owner see.
  - P11, finding the hidden boards: a "Hidden boards" page in the sidebar of the admin, under
    Members, lists every board the owner hid, the last hidden first. Each row shows the name of the
    board, its author, the reason, the day, and an "Open" link to its page `/b/:slug` on the site,
    where "Show it again" is. An empty list reads "No board is hidden.", and a board shown again
    leaves the list.
  - C3, where the owner hides a board: no banner on a board that is shown, as it would show on
    every public board the owner opens. The owner sees "Hide this board", a discreet red button,
    where everyone else sees "Report this board", under "About this board": a visitor sees
    "Report", the owner sees "Hide". The window stays as delivered: "Hide this board?", "Everyone
    else will find no page at its link. Its author gets an email with your reason and the address
    to appeal.", the field "Reason, sent to the author", then "Hide this board" and "Cancel".
    "Suspend" in the admin follows it, with "Reason, sent to the member".
  - C4, a hidden board on My pedalboards: the red of the error tokens stays, as a hidden board is
    a sanction, marked as a suspension is. The label "Hidden by the owner" takes the place of the
    Private / Public pill, at its size. The name of every card keeps one line, cut with an
    ellipsis when it is too long, and shows whole on hover.
  - C5, the line under the name on My pedalboards: on every card, the line of the pedal count and
    the last change ("No pedal, updated today") keeps one line too, cut with an ellipsis as the
    name, and shows whole on hover.

## What is in the package

| Path | What it is |
| --- | --- |
| `README.md` | This brief |
| `TICKETS.md` | The issues to open, in order, with their acceptance criteria |
| `screenshots/site/` | Sign in, account menu, save prompt, my pedalboards, shared board, settings, cookies, legal pages |
| `screenshots/admin/` | Author space, propose a plugin, changes requested, review queue and decision, members |
| `design-source/` | The mockup files: exact values and intended behaviour, not production code |

The mockups use inline styles, hard coded data and a templating syntax of the design tool
(`{{ }}`, `<sc-if>`, `<sc-for>`, `<dc-import>`). Read them for values; never copy their structure.
They reuse the tokens of the site; the admin adds the `--pb-danger` and `--pb-ok` tokens of the
admin package.

## 1. What changes from the admin package

The admin package recommended Cloudflare Access, which lets a closed list of people in. Members
sign up freely, so the site now needs **its own accounts**, and the owner signs in like everyone
else. The admin routes check the `owner` role instead. Cloudflare Access is not used any more. The sign-in screen of the admin package is
replaced by the site sign-in (`admin/Login` is marked as replaced on the canvas).

## 2. Decisions to take first (decision record)

Write one decision record before any code, and have the owner approve it:

1. **Sign-in.** GitHub, Google, and a one-time link sent by email; no passwords. Use a maintained
   auth library that runs on Workers and D1 (for instance Better Auth, or Arctic for OAuth with
   sessions of our own). The record compares them on size, maintenance and D1 support.
2. **Email sending** for the sign-in links: Resend, sender domain `issoufi.fr`. It is a
   processor named on the privacy page.
3. **Sessions.** A random id in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie (Lax so that the
   OAuth return works), the session stored in D1 with an expiry, revoked on sign out and on
   account deletion. Writes check the `Origin` header. Rate limits on sign-in and on the link
   emails.
4. **Roles.** `member` (any account), `author` (granted by the owner, or after a first approved
   proposal), `owner` (set by a migration or an environment variable, never from the UI). Every
   route checks the role on the server.
5. **Audience measurement.** None, so **no consent banner** (the CNIL exempts the cookies the
   site needs: session, theme, boards kept in the browser).

## 3. Data

New D1 tables (names to settle in the record): users (email, display name, avatar URL, role,
status, created), the sign-in methods of each user, sessions, boards (owner, name, ordered chain
with on/off, public flag, public slug, updated), favourites, and submissions (author, kind new or
update, target plugin, proposed fields as JSON, picture key, status pending / changes requested /
approved / rejected, owner note, timestamps). Keep an append-only log of the owner's decisions
and of role changes.

Routes, all JSON: `/api/auth/*` (from the library), `GET /api/me`, `PATCH /api/me`,
`GET /api/me/export`, `DELETE /api/me`, `/api/me/boards` (list, create, update, delete, import),
`/api/me/favourites`, `GET /api/boards/:slug` (public, read only), `/api/me/submissions` (author),
`/api/admin/submissions` and `/api/admin/submissions/:id/decision` (owner),
`/api/admin/members` (owner). Approving a submission writes the plugin and its picture in one go.

## 4. Screens

### Site (screenshots/site)

- **Header** (04, 05): signed out, a "Sign in" button; signed in, an avatar button that opens a
  menu: name, email, role badge, My pedalboards, Favourites, My plugins (authors), Admin and
  Review queue with its count (owner), Account settings, Sign out. A real `menu` with arrow keys
  and Escape.
- **Footer** on every page: "Pedalboards, made by Issoufi ADAM", Privacy and cookies, Terms of
  use, Source on GitHub.
- **Sign in** `/signin` (01, 02, 03): the benefits on the left; on the right GitHub, Google, or an
  email that gets a link. After sending: "Check your inbox", the address, "It works once, for 15
  minutes", resend (disabled once used), "Use another email". Invalid email message. Consent line
  with links to the terms and the privacy page. After sign-in, go back to the page the visitor
  came from.
- **Save prompt** (06): "Save board" while signed out opens "Keep this board everywhere": sign in
  to save it, or keep it in this browser (today's behaviour). Signed in, the toast says "saved to
  your account" with a link to My pedalboards.
- **My pedalboards** `/me/boards` (07, 08, 09): cards with the chain of pedals, name, count and
  date, a Public / Private pill that toggles, Open, Public page (when public), Delete with an
  `alertdialog` that warns when the public page goes too. After the first sign-in, a banner offers
  to import the boards kept in the browser. Empty state with "Build my first board".
- **Shared board** `/b/:slug` (10, 11): title, author, chain read only (bypassed pedals faded),
  description, other public boards of the author, "Copy the link", and "Copy to my pedalboards"
  (signed in) or "Sign in to copy it" (signed out). Set Open Graph tags for previews. A hidden or
  deleted board answers the 404 page.
- **Account settings** `/me/settings` (12, 13): profile (display name, avatar with the initials),
  sign-in methods (connect or disconnect GitHub and Google, email link always on), plugins
  (propose one, link to My plugins for authors), your data (download a JSON export), delete the
  account (type DELETE to confirm, then a goodbye screen and sign out).
- **Privacy and cookies** `/privacy` and **Terms of use** `/terms` (16, 17): drafts. The
  highlighted parts (contact address, durations, dates, providers) are for the owner to fill in,
  and the texts must be checked before going live. The cookie table lists `pb_session`,
  `pb-theme`, `pb-board`, `pb-favourites`, `pb-compare`.
- **Cookies** (14, 15), not built (see the decisions at the top), kept for the record: the banner asks "May we count your visit?" with Refuse and
  Accept as equal buttons and "Choose"; the settings dialog has the always-on group and an
  audience switch off by default, then Refuse all, Accept all, Save my choice. Nothing is set
  before consent; the choice is kept 6 months, then asked again; the footer link reopens it.

### Admin (screenshots/admin)

- **Sidebar by role**: the owner sees Plugins, Review queue (count), Members, Add a plugin; an
  author sees My plugins and Propose a plugin. Both: View the site, the person (links to account
  settings), Sign out, theme.
- **My plugins** (author): one card per plugin or proposal with its status: Live, In review,
  Changes requested (with the owner's note and "Fix and send again"), Rejected (with the reason
  and "Delete the proposal"). A proposal in review can be withdrawn.
- **Propose a plugin / propose changes** (author): the plugin form of the admin package; the
  button reads "Send for review" or "Send changes for review", the owner's note shows at the top
  when changes were requested, there is no delete, and the id of an existing plugin stays fixed.
  An author may only propose changes to their own plugins.
- **Review queue** (owner): tabs Pending, Changes requested, Approved, Rejected with counts; each
  row shows the plugin, new or update, author, age, the result of the automatic checks.
- **Review a proposal** (owner): for an update, a field by field comparison (now on the site,
  proposed); for a new plugin, the full form read only. Automatic checks (control values, id
  free or unchanged, author owns the plugin, picture type and size). Decision: approve and
  publish, ask for changes, or reject; a note is required for the last two and is emailed to the
  author. Then "Next in the queue".
- **Members** (owner): search, role, boards and plugins counts, status, "Make author" or "Remove
  author role", "Suspend" or "Restore". A suspended member cannot sign in, their public boards
  are hidden and their proposals paused.

## 5. Privacy obligations to build in (RGPD)

- Collect only what the screens show; no tracking without consent.
- Export: everything about the member in one JSON file, from the settings.
- Deletion: erases the profile, sign-in methods, sessions, boards and favourites; approved plugins
  stay, credited to "a former member"; pending proposals are dropped. Done within the delay
  written on the privacy page.
- The privacy page names the processors (Cloudflare, the email provider, GitHub and Google for
  sign-in) and the right to complain to the CNIL.
- A French site also needs a legal notice ("mentions légales": who publishes the site and who
  hosts it). It is not designed yet: add it as a simple page linked from the footer.

## 6. Gaps not designed (ask the owner)

- Emails themselves (sign-in link, decision on a proposal, role change): plain, short, in the
  look of the site.
