# pedalboards-core-service

The REST API of the plugins: Express 5 running in a Cloudflare Worker, on a D1 database and an R2
bucket of pictures, with the resized copies of the seed screenshots as static assets. The
deployed Worker serves the read routes to everyone, the sign-in and the account of the members,
and the admin routes to the owner signed in on the site, on `pedalboards.issoufi.fr/api/*` and
`admin.pedalboards.issoufi.fr/api/*`. It also serves the pages of the public pedalboards,
`pedalboards.issoufi.fr/b/*`, with their link previews (decision records
[0005](../docs/decisions/0005-cloudflare-pages-and-d1-worker.md),
[0014](../docs/decisions/0014-put-the-admin-online.md),
[0017](../docs/decisions/0017-member-accounts-and-plugin-authors.md),
[0018](../docs/decisions/0018-link-previews-of-the-public-pedalboards.md) and
[0020](../docs/decisions/0020-resized-copies-of-the-screenshots.md)).

## Read routes

| Route | Answer |
| --- | --- |
| `GET /api/plugins?page=1&pagesize=10` | `{ msg, data, count, currentPage, numberPages }`, sorted by label whatever the case of ASCII letters, then by id |
| `GET /api/plugins?filterby[name]=gate` | The same, for the plugins whose `name` holds `gate` |
| `GET /api/plugins?brand=MDA&brand=TAP&category=Reverb` | The same, for the reverbs of MDA or of TAP |
| `GET /api/plugins?id=abgate&id=mda-ambience` | The same, for these two plugins: the favourites of a visitor |
| `GET /api/plugins?orderby=brand` | The same, sorted by brand, then by label |
| `GET /api/plugins/count?name=gate` | `{ msg, data }`, where `data` is the number of plugins whose name holds `gate` |
| `GET /api/plugin/:id` | `{ msg, data }`, or a `404` |
| `GET /api/facets` | `{ msg, data: { brands, categories } }`: each brand and each category, as `{ name, count }`, with its number of plugins |
| `GET /api/images/:id` | The image that the admin uploaded for a plugin, with its type, or a `404` |
| `GET /api/images/:id/copies/:slot` | The WebP copy of that image for the slot `200` or `400`, which the browser of the admin made, or a `404` |
| `GET /api/screenshots/:file` | A resized WebP copy of a seed screenshot, such as `abgate-200w-d3e57da8.webp`, or the JSON `404` of an unknown route |
| `GET /api/boards/:slug` | `{ msg, data: { slug, name, description, pedals, updatedAt, author: { name }, otherBoards } }`: a public pedalboard, with the display name of its author and up to 6 of their other public boards as `{ slug, name, pedalCount }`, or a `404` |

- `page` and `pagesize` fall back to 1 and 10 unless they are integers of at least 1, and
  `pagesize` stops at 100.
- The filters (`filterby[<field>]`) search `brand`, `categories`, `id`, `label` and `name` only,
  and another field answers `400`. A plugin matches when one of the filtered fields holds its text,
  taken literally (`%` and `_` included), whatever the case of ASCII letters.
- A searched text answers `400` when its LIKE pattern exceeds the 50 UTF-8 bytes that D1 takes:
  the text, a `%` on each side and a `\` before each `%`, `_` and `\`. So 48 ASCII letters is
  the longest text, and an `é` costs two bytes.
- The facets (`brand` and `category`) keep the plugins that have the whole value, whatever the
  case of ASCII letters: `brand=mda` finds MDA, `brand=MD` finds nothing. A facet may repeat, and
  a plugin then needs one of its values; the search and each facet must all match. Empty values
  are ignored, and a facet answers `400` past 32 values or a value of over 100 characters.
- `id` keeps the plugins of the ids it lists, exactly, together with the search and the facets.
  It may repeat up to 100 times, as many as the largest page, and binds its ids as one JSON array,
  so that the query stays under the 100 bound parameters that D1 takes. An empty id is ignored.
- `orderby` takes `label` (the default), `label-desc`, `brand` or `category` (the first category
  of each plugin). Each compares the texts whatever the case of ASCII letters, then the labels,
  then the ids, so that pages never overlap; the plugins without a brand or a category come last.
  Another value, or a repeated `orderby`, answers `400`.
- `GET /api/facets` sorts each list by name whatever the case of ASCII letters, merges the names
  that only differ by that case, and leaves out the empty ones. Its counts are those of the
  facets: `count` plugins answer `brand=<name>`.
- `GET /api/boards/:slug` answers the same `404` to a private pedalboard, a deleted one, one that
  the owner hid, one of a suspended member and a slug that the API cannot draw, so that it tells
  nothing of them. The other boards of the author leave out the hidden ones too. It
  gives neither the id of the board nor anything of its author but the display name, empty when
  they set none, and sends `Cache-Control: no-store`, so that a board made private leaves at once.
- Each plugin of `/api/plugins` and `/api/plugin/:id` carries `screenshotCopies`, the resized
  copies of its screenshot as `{ url, width }`, narrowest first: 200 and 400 pixels wide, or the
  width of the screenshot when it is narrower. The cards of the site load them in place of the
  PNG files of `api.moddevices.com`. An image that the owner uploaded gets the copies that the
  admin sent with it, as does an approved picture of a proposal, which the column
  `screenshotCopies` holds (decision
  [0021](../docs/decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)). Any other
  screenshot that `data/screenshot-copies.json` does not list gets an empty list. Their addresses
  start with `PUBLIC_ORIGIN`.
- `/api/screenshots/*` are static assets of the Worker, the files of `public/api/screenshots`:
  Cloudflare serves them before the Worker runs, with the headers of `public/_headers`, so
  `Cache-Control: public, max-age=31536000, immutable`, since each name holds a hash of its
  file, and `X-Content-Type-Options: nosniff`. A path that no file matches goes on to the Worker.
- Errors are short JSON messages, never a stack: `400` for bad input, `503` when the database
  fails, `500` otherwise, and a JSON `404` for an unknown route.
- Every answer carries `X-Content-Type-Options: nosniff`. A successful `GET` or `HEAD` of
  `/api/plugins`, `/api/plugins/count`, `/api/plugin/:id` and `/api/facets`, and a plugin picture
  of `/api/images/:id` or one of its copies, send `Cache-Control: public, max-age=60`, so that a
  browser spares D1;
  every other answer, errors included, sends `no-store`. The admin reads with
  `cache: 'no-store'`, so that the owner sees a plugin as they just saved it, and a new picture
  gets a new address (`?v=`).

## Pages of the public pedalboards

Robots that build link previews read the HTML of a page without running its scripts. So the Worker
also serves `pedalboards.issoufi.fr/b/*`
([decision 0018](../docs/decisions/0018-link-previews-of-the-public-pedalboards.md)): it reads the
page of the site at `/`, which its routes do not cover, from Cloudflare Pages, and writes the
title, the description and the Open Graph tags of the board into it with `HTMLRewriter`. The site
then draws the page as for any other address.

- A path without a public board, `/b/<slug>` of a private one included, keeps the page of the site
  with a `404`, which robots leave out.
- The page keeps the headers of the site, its security headers among them, without its `ETag`.
- When D1 fails, the page of the site goes as it is, and the site reads the board itself.
- The local API has no such page: `pnpm dev` of the site serves `/b/*` itself.

## Admin routes

The routes of the admin live under `/api/admin`, for the owner signed in on the site
([decision record](../docs/decisions/0017-member-accounts-and-plugin-authors.md)):

| Route | Answer |
| --- | --- |
| `GET /api/admin/me` | `{ msg, data: { id, email, name, image, role } }`: the signed-in owner |
| `POST /api/admin/plugins` | Creates a plugin from a multipart form: `201` with `{ msg, data }`, or `409` when its id is taken |
| `PUT /api/admin/plugins/:id` | Changes the fields of the form, and keeps the others: `{ msg, data }`, or a `404` |
| `DELETE /api/admin/plugins/:id` | Deletes the plugin and sets its image aside: `{ msg }`, or a `404` |
| `GET /api/admin/submissions?status=` | `{ msg, data: { counts, submissions } }`: the count of each status, and the proposals of one status, `pending` by default (the oldest first) or `changes_requested`, `approved` or `rejected` (the last answer first), 50 at most. Each item is `{ submission, plugin, checks }`: the proposal with its `author`, the plugin that holds its id, and the automatic checks of an open proposal |
| `GET /api/admin/submissions/counts` | `{ msg, data }`: the count of each status alone, which the menus show |
| `GET /api/admin/submissions/:id` | `{ msg, data: { submission, plugin, checks, nextId } }`: one proposal, its author with their `pluginCount`, and the next one in the queue, or a `404` |
| `GET /api/admin/submissions/:id/image` | The proposed picture, with `Cache-Control: private, no-store`, or a `404` |
| `POST /api/admin/submissions/:id/decision` | JSON `{ decision, note, updatedAt }`: `approve`, `ask_changes` or `reject`, the note required for the last two, and the `updatedAt` of the version reviewed. An approval of a proposal with a picture may come as a multipart form of the same fields with the `imageCopy200` and `imageCopy400` copies of that picture, and gives the size of the picture, in JSON or in the form, as `imageWidth` and `imageHeight`, which the plugin form checks as below. `{ msg, data: { submission, nextId } }`; a `409` when the proposal is no longer pending, the author sent a new version, the author is suspended, or the plugin changed |
| `GET /api/admin/members?query=` | `{ msg, data: { members, total } }`: the members whose name or address holds the search, the owner first, then by sign-up, 200 at most, each with `boardCount` and `pluginCount` |
| `PATCH /api/admin/members/:id` | JSON `{ role }` (`member` or `author`), `{ status: 'suspended', reason }` with a required reason of 500 characters at most, which the member reads by email, or `{ status: 'active' }`: `{ msg, data }`, a `400` for a suspension without a reason or a reason with another change, a `403` for the owner, or a `404` |
| `GET /api/admin/boards` | `{ msg, data: { boards, total } }`: the pedalboards that the owner hid, the last hidden first, 200 at most, each with `slug`, `name`, `author` (`name` and `email`), `reason` and `hiddenAt`; a board deleted since, or of a member suspended since, is not listed |
| `GET /api/admin/boards/:slug` | `{ msg, data }`: a public pedalboard as `GET /api/boards/:slug` gives it, hidden or not, with `isHidden`, `hiddenReason` and `isOwnBoard`, or a `404` |
| `PATCH /api/admin/boards/:slug` | JSON `{ isHidden: true, reason }` (the reason required, 500 characters at most) or `{ isHidden: false }`: `{ msg, data }`, a `403` for a board of the owner, or a `404` |

- The form fields are `name` (required to create, it gives the id: `MDA Overdrive` becomes
  `mda-overdrive`), `label`, `brand`, `description`, `uri`, `version`, `pedalboardCount`,
  `categories` (separated by commas), `author` (a JSON object) and `controlPorts` (a JSON array of
  objects).
- An `image` file, PNG, JPEG, GIF or WebP of at most 5 MiB, goes into the R2 bucket
  `pedalboards-images`, and `screenshotUrl` becomes its address on the public site
  (`PUBLIC_ORIGIN`), never on the admin host.
- With it, the `imageCopy200` and `imageCopy400` files are its WebP copies, at most 200 and 400
  pixels wide and 512 KiB each, which the browser of the admin makes. The API reads their width
  from their WebP header, keeps them in R2 under `plugins/<id>/copies/<slot>`, and gives their
  addresses in `screenshotCopies`, under the version of the image. A new image without a copy for
  a slot deletes the former copy of that slot. A form stops at 7 MiB.
- With it too, `imageWidth` and `imageHeight` give its size in pixels, which the browser of the
  admin reads, and which the API saves in the columns of the same names: the cards of `/plugins`
  reserve the place of the image with it. A new image without a size empties the former one; a
  form without a new image keeps it ([#388](https://github.com/AIssoufi/pedalboards/issues/388)).
- A bad field answers `400`, as the read routes do; so do copies or a size without an image, a
  copy that is not a WebP image of its slot, a side of the size alone, and a side that is not a
  whole number of pixels above 0.
- A delete moves the image of the plugin to `deleted/<id>`, and its copies to
  `deleted/<id>/copies/<slot>`, where a lifecycle rule of the bucket removes them after 7 days: a
  restore of the database within that window finds them again
  ([Undo a change](../docs/development.md#undo-a-change)).

### Review and members

- The automatic checks of an open proposal look at what the site holds at review time: the
  controls (a name, and a default between min and max), the id (free for a new plugin, still on
  the site for changes), for changes the member credited with the plugin, and the type and size of
  the proposed picture. Each check is `pass`, `fail` or `none`; the admin writes its sentence.
- Approving copies the proposed picture under the plugin first, then writes, in one D1 batch, the
  proposal, the plugin credited to its author, the `author` role on a first approval, and their
  rows of the log. When the batch fails, or meets a change made in between (a plugin that took the
  id, a plugin credited to someone else, a new version of the proposal), the former picture comes
  back and nothing else changes. Then the private picture goes.
- The copies of the proposed picture, which the browser of the admin makes when approving, go
  under the plugin with it, checked as those of the plugin form, and `screenshotCopies` takes
  their addresses; the former copies come back with the former picture. An approval without
  copies, from Safari for one, empties `screenshotCopies`. Copies sent with another decision, or
  for a proposal without a picture, answer `400`
  ([decision 0021](../docs/decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)).
- The open proposals of a suspended member are paused: they leave the queue and its counts, and a
  decision on them answers `409` until the owner restores the account. Suspending a member also
  ends their sessions.
- The `admin_log` table keeps every decision, every change of a role or a status, and every
  public board hidden or shown again, with the owner, the member, the proposal, the plugin and the
  board, but no note and no reason. Triggers refuse to change or delete a row; deleting an account
  or a board only forgets it in the log.

### Hidden boards

- The owner hides a public pedalboard from its page on the site (#334, decision P8 of the
  [accounts design](../docs/design/accounts/README.md)). It then answers `404` to everyone else,
  its link preview included, and leaves the other boards of its author. The reason stays on the
  board, which keeps its visibility: showing it again makes it public as it was.
- Its author still lists it, with `isHidden` and the reason, and may rename or delete it, but its
  visibility answers `409` until the owner shows it again.
- Hiding and showing again each write a row of the log and send the author an email: the reason
  and the address to appeal, or the link of the board. A change to the state that the board
  already has sends nothing. The owner never hides one of their own boards: they make it private.

### Sign-in

- The owner signs in on the site, as every member does ([Accounts of the members](#accounts-of-the-members)):
  the session cookie reaches the admin host too. Three checks of
  [`src/worker-app.js`](src/worker-app.js) run in turn on every path under `/api/admin`, the
  unknown ones included: a change from a page of another site answers `403`, a request without a
  session `401`, and a member who is not the owner `403`.
- The `owner` role is given once, by the command of the
  [checklist](../docs/development.md#the-owner-role), never by a page.
- The admin routes send no CORS header, since the admin calls them on its own origin. The read
  routes keep `Access-Control-Allow-Origin: *`, with `GET` only.
- `pnpm check:bundle` fails when the bundle written by `pnpm build` lacks the role check or the
  session and origin checks, or holds the code of the local API below. The CI runs it.

### Local API

The local API serves the same routes on a local D1 and an R2 bucket that wrangler simulates on
disk, with no Cloudflare account:

```bash
pnpm start:local
```

- It applies the migrations, then serves the `local` environment of
  [`wrangler.jsonc`](wrangler.jsonc) on port 8080. The development server of the CMS passes it
  the `/api` requests.
- It has no sign-in: a fixed member, whose account it creates in the local D1, calls its admin
  and account routes. `LOCAL_ROLE`, among the `vars` of its environment, gives their role: the
  owner by default. `pnpm start:local --var LOCAL_ROLE:author` opens the admin as an author, and
  `--var LOCAL_ROLE:member` as a member. The deployed bundle never holds this member.
- Its D1 and its R2 bucket live in `.wrangler`, apart from those of `pnpm start`. The admin and
  account routes of `pnpm start`, the deployed entry, answer `401`, since the sign-in has no secret
  there.

## Accounts of the members

Members sign in with GitHub, Google or a one-time link by email, with no password
([decision record](../docs/decisions/0017-member-accounts-and-plugin-authors.md)). Better Auth
serves the sign-in on D1 ([`src/auth.js`](src/auth.js)):

| Route | Answer |
| --- | --- |
| `/api/auth/*` | The sign-in of Better Auth, such as `POST /api/auth/sign-in/social`, `POST /api/auth/sign-in/magic-link`, `GET /api/auth/get-session` and `POST /api/auth/sign-out`, and the sign-in methods of the member: `GET /api/auth/list-accounts`, with the GitHub login or the Google address of each account in `providerLogin` (`null` until the next sign-in for an account linked before it was kept), `POST /api/auth/link-social` and `POST /api/auth/unlink-account`, which may remove the last GitHub or Google account, as the sign-in link to the address always stays |
| `GET /api/me` | `{ msg, data: { id, email, name, image, role, signInMethod, pluginCount } }`: the signed-in member, with how their session was opened (`github`, `google`, `email` or `null`) and the count of the plugins credited to them, or a `401` |
| `PATCH /api/me` | Changes the display name, from a JSON body `{ name }` of 1 to 50 characters: `{ msg, data }` |
| `DELETE /api/me` | Deletes the account at once, from a JSON body `{ confirmation: 'DELETE' }`: its sessions, sign-in methods, pedalboards, favourites and proposals with their pictures go with it, and the session cookie is cleared; its approved plugins stay, credited to a former member. `{ msg }`, a `400` without the word, or a `403` for the owner |
| `GET /api/me/export` | A copy of the data of the member, as a file `pedalboards-data.json`: `{ msg, data: { exportedAt, profile, signInMethods, sessions, boards, favourites, plugins, submissions } }`, without any token nor picture |
| `GET /api/me/boards` | `{ msg, data }`: the pedalboards of the member, the last changed first, each `{ id, name, pedals, description, isPublic, slug, createdAt, updatedAt, isHidden, hiddenReason }` |
| `POST /api/me/boards` | Saves a pedalboard from `{ name, pedals, description?, isPublic? }`, private by default: `201` and `{ msg, data }` |
| `PATCH /api/me/boards/:boardId` | Changes any of `name`, `pedals`, `description` and `isPublic`: `{ msg, data }`, a `404` for a pedalboard of another member, or a `409` for the visibility of a board that the owner hid |
| `DELETE /api/me/boards/:boardId` | Deletes a pedalboard, and its public page with it: `{ msg }`, or a `404` |
| `POST /api/me/boards/import` | Adds the pedalboards kept in the browser, `{ boards: [{ name, pedals }] }` (1 to 20), private, apart from those the account holds with the same name and chain: `{ msg, data: { added, boards } }` |
| `GET /api/me/favourites` | `{ msg, data }`: the ids of the favourite plugins, the oldest first |
| `PUT /api/me/favourites/:pluginId`, `DELETE /api/me/favourites/:pluginId` | Adds or removes a favourite: `{ msg, data }`, the ids once changed |
| `POST /api/me/favourites/import` | Adds the favourites kept in the browser, `{ ids }`, each once: `{ msg, data: { added, ids } }` |
| `GET /api/me/submissions` | `{ msg, data: { plugins, submissions } }`: the plugins credited to the member, each with `liveSince`, and their proposals that are not approved, the last sent first, each `{ id, kind, pluginId, fields, hasImage, status, note, createdAt, updatedAt, decidedAt }` |
| `POST /api/me/submissions` | Sends a multipart form for review, the plugin form of the admin: a new plugin, whose picture is required, or with a `pluginId` field, changes to a plugin credited to the member, of which only the changed fields are kept. `201` and `{ msg, data }`; a `403` for a plugin of someone else, a `404` for an unknown one, a `409` for a name that the site holds, a plugin with a proposal in review, or a full account |
| `PUT /api/me/submissions/:submissionId` | Sends a proposal again, corrected, while it is in review or the owner asked for changes; a new picture is optional. `{ msg, data }`, a `404`, or a `409` once approved or rejected |
| `DELETE /api/me/submissions/:submissionId` | Withdraws a proposal, or clears a rejected one, with its picture: `{ msg }`, a `404`, or a `409` once approved |
| `GET /api/me/submissions/:submissionId/image` | The proposed picture, to its author alone, with `Cache-Control: private, no-store` |

- **Session**: a random id in the `__Secure-pb_session` cookie, `HttpOnly`, `Secure`,
  `SameSite=Lax`, on the domain `pedalboards.issoufi.fr` (`COOKIE_DOMAIN`), so that the admin
  host receives it too. It lasts 30 days, renewed once a day while the member comes back, and
  signing out deletes it in D1.
- **Sign-in link**: it works once, for 15 minutes, and D1 keeps only its hash. Resend sends it
  from `EMAIL_FROM`. One address receives 1 link a minute and 5 an hour, and one IP address asks
  for 10 an hour; the other sign-in routes take 60 requests a minute from one IP address. A
  Turnstile check guards the form: the deployed Worker sends no link without it.
- **Emails** ([`src/email.js`](src/email.js)): Resend also sends, from `EMAIL_FROM`, the notices of
  the accounts: a decision on a proposal to its author (with the note of the owner and a link to
  the plugin, the proposal or the plugins of the author), the author role that the owner gives on
  the members page, the suspension of a member (with the reason of the owner and the address to
  contest it) and their restoration, the hiding of a public board and its return, and the deletion
  of an account, to its former address. Removing the author role sends none. Each one is short, in
  the light colors of the site, with a text version and no image. They need `RESEND_API_KEY` and
  `EMAIL_FROM` only, and a failure to send one is logged without the address: the decision, the
  change or the deletion stays. The local API writes them to the console of `wrangler dev`.
- **Linked methods**: GitHub, Google and the link lead to one account when they give the same
  address, and only when the provider has verified it.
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
  ([`src/session.js`](src/session.js)): `401` without a session, `403` for another role or a
  suspended account.
- **Origins**: the account routes answer `403` to a change from a page of another site, or with no
  `Origin` header. Like the admin routes, they send no CORS header.
- **Proposals**: the `/api/me/submissions` routes take a `member` or an `author`; the owner adds
  plugins in the admin. A proposal never changes the site: its fields wait in the `submissions`
  table, and its picture under `submissions/` in R2, which no public route serves, until the owner
  approves it. A member may propose changes only to the plugins credited to them
  (`plugins.memberId`), keeps 10 proposals that are not approved at most, and each plugin has one
  proposal in review at a time. The fields are checked for their length and shape (a name of 60
  characters, a description of 2,000, 8 categories, 64 controls whose default lies between their
  min and max, an author picture on https), and the picture for its first bytes, which must match
  its PNG, JPEG, GIF or WebP type.
- **Pedalboards and favourites**: a pedalboard holds a name of 1 to 60 characters, a chain of up to
  100 pedals `{ id, isOn }` with each plugin once, and a description of up to 500 characters. An
  account holds 100 pedalboards and 100 favourites at most: past them, the API answers `409`. The
  slug of the public page is random, 12 letters, and never changes; the id of a pedalboard of
  another member answers `404`, as one that does not exist.
- **Settings**: the secrets, which the owner sets with `wrangler secret put` and never go to the
  repository, are `BETTER_AUTH_SECRET` (32 characters or more), `GITHUB_CLIENT_ID` and
  `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY` and
  `TURNSTILE_SECRET_KEY`. Without the first, `/api/auth/*` answers `503` and `/api/me` `401`;
  without a pair, its provider is not offered.
- **Daily purge**: every day at 03:00 UTC, a Cron Trigger of `wrangler.jsonc` runs
  [`src/db/purge.js`](src/db/purge.js). It deletes the ended sessions (with their IP address and
  browser), the expired sign-in links (with the address they went to) and the rate limit records
  and sign-in emails older than an hour, which Better Auth would only delete when it reads them
  again. The privacy page of the site promises that they go within a day.
- `pnpm check:bundle` also fails when the bundle lacks the session and origin checks.

## Data

- [`migrations/0001_create_plugins.sql`](migrations/0001_create_plugins.sql) creates the `plugins`
  table. Its `author`, `categories` and `controlPorts` columns hold JSON.
- [`migrations/0002_seed_plugins.sql`](migrations/0002_seed_plugins.sql) inserts the 50 records of
  [`data/plugins.json`](data/plugins.json). `pnpm db:seed:generate` writes it from that file, with
  ids made from the plugin names (`MDA Overdrive` becomes `mda-overdrive`). A test fails when the
  two differ.
- [`migrations/0003_index_plugins_by_label.sql`](migrations/0003_index_plugins_by_label.sql)
  replaces the index of the name with the index of the label, which the list pages sort on.
- [`migrations/0004_create_accounts.sql`](migrations/0004_create_accounts.sql) creates the tables
  of the accounts: `users` (with the `role` and the `status`), `sessions`, `accounts` (the sign-in
  methods), `verifications`, `rate_limits`, and `sign_in_emails`, which keeps the SHA-256 of each
  address for one hour.
- [`migrations/0005_create_boards_and_favourites.sql`](migrations/0005_create_boards_and_favourites.sql)
  creates the `boards` table (the chain in JSON) and the `favourites` table, both deleted with
  the account.
- [`migrations/0006_create_submissions.sql`](migrations/0006_create_submissions.sql) creates the
  `submissions` table of the proposals, deleted with the account, and adds `plugins.memberId`, the
  member credited with a plugin, which goes back to `NULL` when they delete their account.
- [`migrations/0007_create_admin_log.sql`](migrations/0007_create_admin_log.sql) creates the
  `admin_log` table, append-only, of the decisions on the proposals and the changes of the
  members.
- [`migrations/0008_hide_boards.sql`](migrations/0008_hide_boards.sql) adds `boards.hiddenAt` and
  `boards.hiddenReason`, which the owner sets to hide a public board, and lets `admin_log` record
  `hide_board` and `show_board` with the board they concern.
- [`migrations/0009_record_sign_in_method.sql`](migrations/0009_record_sign_in_method.sql) adds
  `sessions.signInMethod`, how each session was opened.
- [`migrations/0010_record_provider_login.sql`](migrations/0010_record_provider_login.sql) adds
  `accounts.providerLogin`, the GitHub login or the Google address of each linked account, which
  the account settings show and the export gives.
- [`migrations/0011_record_suspension_reason.sql`](migrations/0011_record_suspension_reason.sql)
  adds `users.suspensionReason`, the reason of the owner while a member is suspended, erased on
  their restoration.
- [`migrations/0012_correct_wov_image_size.sql`](migrations/0012_correct_wov_image_size.sql)
  gives `wov` the real size of its screenshot on a database that `0002` seeded before the fix,
  and leaves any other size, such as one that the owner set in the admin.
- [`migrations/0013_add_screenshot_copies.sql`](migrations/0013_add_screenshot_copies.sql) adds
  `plugins.screenshotCopies`, the copies of an image that the owner uploads, as JSON, empty for
  every plugin until then.
- A change to the data after the deployment goes into a new migration: D1 applies each migration
  once. Write `data/plugins.json` and `0002` again too, so that a new database gets the same rows.
- [`data/screenshot-copies.json`](data/screenshot-copies.json) lists the copies of each seed
  screenshot, by its address, and `public/api/screenshots` holds them: WebP files of quality 85,
  under 30 KB at 200 pixels wide. After a change of `data/plugins.json`, run
  `pnpm screenshots:generate`, which downloads the screenshots, and commit both;
  `pnpm check:screenshots` and a test fail when they no longer match.
- The tests cannot compare the stored `imageWidth` and `imageHeight` with the screenshots: these
  are on `api.moddevices.com`, and the tests run without the network. Measure the image itself
  (`sips -g pixelWidth -g pixelHeight <file>` on macOS) before storing its size.

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm start` | Applies the migrations to a local D1, then serves the Worker on port 8080 with `wrangler dev` |
| `pnpm start:local` | Applies the migrations to the local D1 of the `local` environment, then serves the local API, whose admin and account routes take a fixed member, on port 8080 |
| `pnpm db:migrate:local` | Applies the migrations to the local D1, kept in `.wrangler` |
| `pnpm db:seed:generate` | Writes `migrations/0002_seed_plugins.sql` from `data/plugins.json` |
| `pnpm screenshots:generate` | Downloads the seed screenshots and writes their resized WebP copies to `public/api/screenshots`, and their list to `data/screenshot-copies.json` |
| `pnpm check:screenshots` | Fails when a listed copy lacks its file, a copy of 200 pixels weighs more than 30 KB, or `public/api/screenshots` holds a file that nothing lists |
| `pnpm test` | Runs the tests with Vitest in the Workers runtime, against a local D1 filled by the migrations |
| `pnpm lint` | Lints the service with ESLint, tabs included, and fails on any warning |
| `pnpm build` | Bundles the Worker into `dist`, as the deployment does, without publishing it |
| `pnpm check:bundle` | Fails when the bundle lacks the role check of the admin routes or the session and origin checks, or holds code of the local API |
| `pnpm run deploy` | Applies the migrations to the remote D1, then deploys the Worker (Workers Builds runs it) |

`pnpm deploy`, without `run`, is a built-in command of pnpm, not this script.

`pnpm build` and `pnpm run deploy` pass `--env=""` to Wrangler. The empty name targets the
top-level environment of `wrangler.jsonc`, the production Worker. Without it, Wrangler warns that
no environment was given, since `env.local` is defined.

Only `pnpm run deploy` needs a Cloudflare account. Workers Builds runs it on each push to `master`.
