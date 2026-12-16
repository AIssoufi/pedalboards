# Pedalboards admin: handoff for the coding agent

This package holds the design of the new admin of Pedalboards, the app that creates, edits and
deletes the plugins (today `pedalboards-cms`), and what it takes to **put it online**. The owner,
Issoufi ADAM, wants it deployed, while today it runs locally only.

- Design canvas (owner's account), page "Admin (CMS)":
  https://claude.ai/artifact/CNh6Br2WNeNp5dq1JAozd8
- Repository: https://github.com/AIssoufi/pedalboards

It follows the "studio dark" redesign of the site (issue #231 and its tickets, decision record
0013): same tokens, same fonts, same theme switch. Read the root `CLAUDE.md` first: its rules win
over anything here (JavaScript with JSDoc, one folder per component, English, no em dash in the
UI, one issue per change, `Refs: PEDAL-<n>`, visual test at 390 px and 1280 px).

## Decisions since this package (6 December 2026)

- The sign-in of this package (Cloudflare Access, or the `Login` screen) is replaced by the site
  sign-in of the accounts package: the admin checks the `owner` role. Cloudflare Access was
  removed on 6 December 2026. See `../accounts/README.md`.
- 16 December 2026, under 360 px of width: the menu button of the top bar shows its icon alone, in
  a 40 px square, and screen readers still name it "Menu"; the mark, the name and the badge keep
  their size, and nothing changes from 360 px to 767 px
  ([#419](https://github.com/AIssoufi/pedalboards/issues/419)).

## What is in the package

| Path | What it is |
| --- | --- |
| `README.md` | This brief: going online, screens, behaviour, data |
| `TICKETS.md` | The issues to open, in order, with their acceptance criteria |
| `design/tokens-admin.css` | The few tokens the admin adds to `src/styles/tokens.css` of the site |
| `screenshots/` | Every screen and state at 1440 px, dark, and two in light |
| `design-source/` | The mockup files: exact values and intended behaviour, not production code |

The mockups use inline styles, hard coded data and a templating syntax of the design tool
(`{{ }}`, `<sc-if>`, `<sc-for>`, `<dc-import>`). Read them for values, never copy their structure.

## 1. Going online: what changes, and the choices to make first

Today the write routes are local on purpose (decision record 0005): the deployed Worker mounts
the read router only, `pnpm check:bundle` fails when a write route ships, the CORS headers allow
any origin with `GET` only, and the images live in an R2 bucket that wrangler simulates. Putting
the admin online reverses that decision, so it needs a **new decision record** and the owner's
answers to these questions before any code:

### 1.1 Who may sign in, and how (the main risk)

Once online, anyone who reaches the write routes can change or delete the catalogue. Two ways:

- **Option A, recommended: Cloudflare Access** in front of the admin and of the write routes.
  Cloudflare shows its own login (one-time code by email, or GitHub), only the owner's address
  is allowed, and the Worker checks the `Cf-Access-Jwt-Assertion` header of each write request
  against the team's public keys. No password is stored in the project. The site already runs on
  Cloudflare. With this option the "Sign in" screen of the design is replaced by the login page
  of Cloudflare; "Sign out" goes to `/cdn-cgi/access/logout`; the sidebar shows the email read
  from the token.
- **Option B: an own sign-in** (screens 01 and 10): one owner account, a password hash kept as a
  Worker secret, an `HttpOnly`, `Secure`, `SameSite=Strict` session cookie, a limit on failed
  attempts, and CSRF protection on every write. More code, more to get wrong.

Either way: every write route refuses a request without a valid identity (`401`), the check runs
in the Worker and not only in the admin app, and its tests cover a missing, expired and forged
token.

### 1.2 Where the admin lives

- **Option A, recommended:** its own Pages project on `admin.pedalboards.issoufi.fr`, which keeps
  the admin code out of the public site and lets Cloudflare Access protect the whole host.
- **Option B:** an `/admin` part of the frontend, lazily loaded. One build, but the admin code
  and its routes sit inside the public app, and Access must protect a path rather than a host.

### 1.3 The API in production

- Mount the write routes in the deployed Worker under a protected prefix, for instance
  `POST /api/admin/plugins`, `PUT /api/admin/plugins/:id`, `DELETE /api/admin/plugins/:id`,
  so that Access can protect `/api/admin/*` by path (Access matches paths, not methods).
- Change `check:bundle`: it stops forbidding the write routes, and fails instead when a write
  route is mounted without the identity check.
- CORS: the write routes answer only the admin origin, never `*`, and allow `POST`, `PUT`,
  `DELETE` there only. The read routes keep their current headers.
- Create the production R2 bucket for the pedal pictures and bind it to the Worker; keep the
  current limits (PNG, JPEG, GIF or WebP, 5 MiB a file, 6 MiB a form).
- Deleting a plugin cannot be undone from the admin. Before going online, check how D1 restores a
  past state, and write the steps down in `docs/development.md`.

### 1.4 The app itself

The CMS runs on Create React App 2 and React 16 and does not start on Node.js 26 (#45). Rebuild
it on the stack of the frontend (Vite, React 19, Redux Toolkit, React Router, Vitest), which
closes #45, and reuse the tokens, the fonts, the theme script and the components of the frontend as they come
(select menu, buttons, and the toast and dialog of the redesign) rather than copying them.

## 2. Screens

The admin has a left sidebar on every page but the sign in: logo with an amber "ADMIN" badge,
links Plugins (with the count), Add a plugin, View the site; at the bottom the signed in person
and the Sign out and theme buttons. On a phone the sidebar becomes a top bar with a menu button.

### Sign in (01, 10), only with option B

Left half: the pedals on a stage and the line "Backstage, where the pedals are added, tuned and
retired." Right half: "Sign in", email, password with a Show/Hide button, "Sign in", "Back to the
site", theme button. Errors: "Enter your email and your password." when a field is empty, "Wrong
email or password. Try again." after a refusal, never saying which one was wrong.

### Plugins `/plugins` (02, 07, 08, 09, 11)

- Title "Plugins" with the "Add a plugin" primary button.
- Four tiles: number of plugins, of brands, of categories, and the API status (Connected in green,
  Unreachable in red), read from the facets route of the API (#232).
- Table in a card: search field (name, brand or id), count; columns Pedal (thumbnail), Name and
  id (mono), Brand, Categories (tags), Actions: Edit, View on the site (opens
  `https://pedalboards.issoufi.fr/plugin/<id>`), Delete. Rows highlight on hover. Pagination
  "Page X of Y" with Previous and Next, 10 per page. The table scrolls sideways on a phone.
- No result: "0 results" badge, "No plugin matches "fuzz"", Clear search, Add a plugin.
- API unreachable: a red banner above the table with the failed request and "Try again"; the
  tiles show 0 and the status Unreachable; nothing can be saved.
- Delete (07): an `alertdialog` with the pedal unlit, "Delete AutoFilter?", what it removes and
  that it cannot be undone, "Keep it" (focused first) and a red "Delete plugin". After the
  request succeeds, the row goes and a toast says "AutoFilter deleted".

### Add and edit a plugin `/plugins/new`, `/plugins/:id/edit` (03 to 06, 12)

- Breadcrumb, title "Edit AutoFilter" or "Add a plugin", one line on what saving does, an
  "Unsaved changes" pill as soon as a field changes. Leaving with unsaved changes asks first, in a dialog built like
  the delete one ("Leave without saving?", "Stay", "Leave").
- Card **Identity**: Name (required), Label ("Leave empty to reuse the name"), Brand (required),
  Version (mono), the id (made from the name when adding, "MDA Overdrive" gives `mda-overdrive`;
  fixed and read only when editing), LV2 identifier (URI, mono), Categories as chips: type and
  press Enter or a comma to add, a cross removes one; the first one sets the pedal color.
- Card **Description and author**: description (with a character count), author name, author
  avatar URL.
- Card **Controls**: one row per control port, #, Name, Default, Min, Max (mono, decimal
  keyboard) and a remove button; "Add a control". A new plugin starts with the two sample ports
  of today's CMS (Blend 1, Blend 2). No control: a dashed note that the page will show no panel.
- Right column, sticky: **Preview** of the pedal and its name, updated as you type (in production
  the uploaded picture, else the current one), with a link to the page on the site; **Pedal
  picture** drop zone ("Replace the picture" when editing, required "Add the pedal picture" when
  adding), its accepted types and size; "Delete this plugin" when editing.
- Sticky bottom bar: a status ("Fields with * are required.", "You have unsaved changes.",
  "3 problems to fix", "Saved, everything is up to date."), Cancel, and "Save changes" or
  "Create plugin".
- Validation runs on submit, then live: name and brand required; each control needs a name,
  numeric values, min not above max, default between min and max (message under the row);
  picture required to create. A summary banner counts the problems; the first invalid field gets
  the focus. A `409` from the API shows "This plugin already exists" with the id and a link to
  edit that plugin.
- Success: toast "Changes to AutoFilter saved" (or "MDA Overdrive created") with "Back to the
  list"; after a creation, go to the edit page of the new plugin.

## 3. Data

The form maps to the fields that the write routes already accept: `name` (gives the id),
`label`, `brand`, `description`, `uri`, `version`, `pedalboardCount` (not shown, keep its value),
`categories` (comma separated), `author` (JSON `{ name, avatarUrl }`), `controlPorts` (JSON
array of `{ name, default, min, max }`) and the `image` file. Send numbers as numbers in
`controlPorts`. The list uses `GET /api/plugins` with `filterby[name]` and the facets route.

## 4. Interaction states

Same rules as the site (see the redesign package): primary hover `#FFC24D`, secondary hover
`--pb-hover` with `--pb-line-heavy`, nav hover `--pb-control`, table row hover `--pb-raised`,
danger buttons a little brighter, focus ring `2px solid var(--pb-focus)` on `:focus-visible`,
150 ms transitions, none under `prefers-reduced-motion`. Fields: see `tokens-admin.css`.

## 5. Mockup shortcuts not to copy

- The sign in button only shows "Signed in" and a link: wire it to the chosen auth.
- Every "Edit" opens the AutoFilter form, and the list data is hard coded.
- The CSS pedals stand for the real pictures (`thumbnailUrl` in the table, `screenshotUrl` in
  the preview).
- The initials "AI" in the sidebar come from the owner's name; use the signed in identity.
