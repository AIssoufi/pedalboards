# pedalboards-cms

The admin app of the plugins: the owner creates, edits and deletes them, with their image,
reviews the proposals of the members and manages the members, and members propose theirs in the
author space. React 19 and the data router of React Router 8, built with Vite and tested with
Vitest (decision records [0015](../docs/decisions/0015-the-admin-on-vite-and-react-19.md) and
[0016](../docs/decisions/0016-data-router-in-the-admin.md)). Cloudflare Pages deploys it from
`master` to https://admin.pedalboards.issoufi.fr, where the owner signs in on the site
([decision record](../docs/decisions/0017-member-accounts-and-plugin-authors.md)). Locally, it
runs against the local API.

## Run it against the local API

1. From the root, start the local API, on a local D1 and an R2 bucket that wrangler simulates,
   with no Cloudflare account. It has no sign-in: a fixed owner calls its admin routes. Add
   `--var LOCAL_ROLE:author` or `--var LOCAL_ROLE:member` to open the admin as someone else
   ([Local API](../pedalboards-core-service/docs/local-api.md)).

   ```bash
   pnpm start:core-service:local
   ```

2. Start the CMS on [localhost:3002](http://localhost:3002). Its development server passes the
   `/api` requests to the local API ([`vite.config.mjs`](vite.config.mjs)), so that the CMS calls
   the API on its own origin, as once deployed: the admin routes send no CORS header.

   ```bash
   pnpm start:cms
   ```

- Its production build ([`.env.production`](.env.production)) leaves `VITE_CORE_SERVICE` empty,
  so the CMS calls the API on its own origin, and links to the site at `VITE_FRONTEND`,
  `https://pedalboards.issoufi.fr`.
- [Admin routes](../pedalboards-core-service/docs/admin-routes.md) describes the routes under
  `/api/admin` and the form fields that the CMS sends.

## Pages

Every page shows the side bar: the links to the pages of the space of the member and to the site,
then who is signed in, the Sign out button and the theme button of the site. On a computer it stays
in view while the page scrolls. On a phone, the side bar becomes a bar at the top, whose Menu
button shows the rest.

- The admin has no sign-in screen of its own. It first asks `GET /api/me` who is signed in, with
  the session cookie of the site, which reaches its host too, and says "Checking who is signed in…"
  meanwhile.
- A person signed out leaves at once for the sign-in of the site, `/signin?next=<the admin page>`,
  which comes back to that page once signed in.
- The owner gets the space of the catalogue, under the badge "Admin". A member or an author gets
  the author space, under the badge "Author" ([decision
  record](../docs/decisions/0017-member-accounts-and-plugin-authors.md)). An account of another
  role, or a suspended one, gets a screen that says why, with a link to the site and Sign out.
  When the API gives no answer, the screen offers to try again.
- The card of the side bar shows the initials and the name of the member, or their email until
  they set a name, and their role: "Owner", "Plugin author" or "Member".
- Sign out ends the session of the site and of the admin, then opens the site. When the API cannot
  end it, the admin stays and says so.

| Route | What it shows |
| --- | --- |
| `/plugins` | The counts of the catalogue and the state of the API, then the plugins, 10 a page |
| `/plugins/new` | The form that creates a plugin, with two sample controls and a required picture |
| `/plugins/:id/edit` | The same form, filled with the plugin, with an optional picture |
| `/review` | The proposals of the members by status, with their checks and where each stands |
| `/review/:submissionId` | A proposal beside the site, its checks, its author and the decision |
| `/members` | The members, their role, boards, plugins and status, and the actions on them |
| `/hidden-boards` | The public boards that the owner hid, with their author, reason and day |
| `/my-plugins` | The plugins of a member or an author and their proposals, with where each stands |
| `/my-plugins/new` | The form that proposes a plugin, with a required picture |
| `/my-plugins/:id/changes` | The form that proposes changes to a live plugin of the member |
| `/my-plugins/proposals/:submissionId` | An open proposal, which the member fixes and sends again |

The first six routes are the space of the owner, the others the author space. Each space leads
the other roles to its first page: `/plugins` for the owner, `/my-plugins` for anyone else.

The search of the list finds a text in the title, the name, the brand or the id of the plugins. It
searches as you type and keeps the search and the page in the address, such as
`/plugins?q=reverb&page=2`, so that a reload, a link or Back shows the same list. Each row links to
the form of the plugin and to its page on the site, and deletes it.

A delete, from a row or from the form of the plugin, first asks in a dialog beside the
picture of the pedal, with the focus on "Keep it"; Escape keeps the plugin and gives the
focus back to the button that asked. Once the API deletes it, the list loads again and a
toast says so. A failed delete keeps the dialog open with the message of the API.

The form groups the identity, the description and the author, and the controls of the plugin,
beside a preview of the pedal as the site shows it and the field of its picture, which takes a
click or a dropped file. The name gives the id of a new plugin, shown as it is typed. A save
shows the problems under their fields, sums them up above the form and focuses the first one; a
name that gives the id of another plugin says so in the bar at the bottom, beside the button, with
a link to its form, and so does a save that fails for another reason. While a field holds
an unsaved change, a pill says so, and leaving through a link or Back asks first, as the browser
does on a reload. A created plugin opens in its edit form; each save ends with a toast.

The save of an edited plugin sends only the fields that changed since the form opened or was last
saved, so it leaves alone what another tab, or an approved proposal, changed meanwhile: the form
then shows both. When the same field changed on both sides, the last save wins, without a warning.
Any future form that edits something follows the same rule
([#487](https://github.com/AIssoufi/pedalboards/issues/487)).

"Where to get it" holds the published facts of the plugin: its official page, the systems it runs
on with their formats, its price, its licence and the name of its download. Each is optional: one
left empty is saved as unknown, which the site says. The official page must be a full `http://` or
`https://` address, or the form refuses it.

Any other address leads to the first page of the space of the member. Saved without a new
picture, an edited plugin keeps its own, as it keeps the fields of its author that the form does
not show. A new picture goes with WebP copies of it, 200 and 400 pixels wide at most, that the
browser makes on save and that the cards of the site load in its place
([decision 0021](../docs/decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)).
Safari cannot write WebP, so a picture saved from Safari goes alone, and the cards load it
whole. Every browser sends the width and the height of the new picture with it, which the cards
reserve before it loads ([#388](https://github.com/AIssoufi/pedalboards/issues/388)).

### Author space

`/my-plugins` reads `GET /api/me/submissions` and shows a card for each live plugin of the member,
with its open update if it has one, then a card for each other proposal: the ones that wait for
the member first, the rejected ones last. A card shows the picture, the status ("Live", "In
review", "Changes requested" or "Rejected"), where it stands, such as "Live since 14 November.
Update sent 2 days ago: description.", and the note of the owner. Its actions open the page of a
live plugin on the site, propose changes, view a proposal or fix it and send it again, and
withdraw a proposal in review or delete a rejected one, after a dialog. A member without a plugin
gets an invitation to propose one.

The form of a proposal is the form of the plugin, without the delete: the published facts are in it
too. It sends a new plugin, whose id follows its name until the owner approves it, or the changes to
a live plugin, whose id stays; the API keeps only the fields that changed, so the form opens each
other field, a fact too, with the value of the site. A proposal that the owner sent back shows their note
above the form. A send that fails without a field to fix, or with nothing to send, says so in the
bar at the bottom. Once sent, the form leads back to `/my-plugins` with a toast. The address of the
changes to a plugin whose update is already open leads to that proposal, since a plugin has one
open proposal at most. The picture of a proposal comes from the API, to the member alone.

### Review and members

The side bar of the owner shows beside "Review queue" the count of the proposals waiting, read
from `GET /api/admin/submissions/counts` on each change of page and after each decision.
`/review` lists the proposals of one status, "Pending" first, with a tab and a count for each
status in the address, such as `/review?status=approved`. A row shows the picture, the kind of
proposal, its author, when it was sent or answered and how many automatic checks fail.

`/review/:submissionId` shows what the proposal changes beside the site, field by field and
control by control, or every field of a new plugin, and names the fields that it leaves unchanged or
empty; its automatic checks in sentences; its picture and its author. The official page is written
in full, with a link that opens it in a new tab when it is an `http://` or `https://` address. The owner approves and publishes it, asks for changes or rejects it: the last two
need a note. Approving a picture first reads its size and makes its WebP copies, as the plugin
form does, the copies except from Safari. The author gets the decision by email, with the note,
and reads it on the proposal. The decision names the version reviewed: when the author sent a new
one meanwhile, the page offers to load it again. Once saved, the card leads to the next proposal
waiting. An answered proposal shows the decision and its note. A suspended author first needs to
be restored on `/members`.

`/members` lists the members whose name or email holds the search, the owner first, with their
role, their boards, the plugins credited to them and their status. The owner makes a member an
author or removes that role, suspends a member or restores them; each change shows in its row
and in a toast. The row of the owner has no action.

`/hidden-boards` lists the public boards that the owner hid, the last hidden first, with their
author, the reason and the day. "Open" opens a board on the site in a new tab, where "Show it
again" is; the list loads again when the owner comes back to its tab, so that the board leaves it.

### Loading and errors

While a page of the list without rows loads, grey rows hold the place of the plugins and the
count says it loads. When the API gives no answer, or a gateway answers 502, 503 or 504, the
list and the edit page show a red banner with the request that failed, such as
`GET /api/plugins failed, status 503`, and "Try again"; once the try loads, the search or the
name of the plugin takes the focus. Any other failed request shows the message of the API.

## Look

The CMS shares the design of the site: its fonts, the tokens of
[`tokens.css`](../pedalboards-frontend/src/styles/tokens.css), its theme button, with the dark and
the light theme that the site keeps in `localStorage`, and its logo: the mark before the name in
the side bar, and the tab and iOS home screen icons, which [`vite.config.mjs`](vite.config.mjs)
serves from the `public/` folder of the site. It adds the colors of the delete actions, the
errors, the confirmations and the proposals sent back for changes in
[`src/styles/tokens-admin.css`](src/styles/tokens-admin.css).

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm start` or `pnpm dev` | Serves the CMS on port 3002 |
| `pnpm test` | Runs the tests with Vitest, once |
| `pnpm lint` | Lints the CMS with ESLint, failing on any warning |
| `pnpm build` | Builds the CMS into `build` |
| `pnpm preview` | Serves the build, to check it before a deploy |
| `pnpm check:bundle` | Fails when a stylesheet of the build holds a `data:` URL, or `_headers` lacks a security or cache header |
| `pnpm check:dev-server` | Checks that the dev server starts and serves the page and its scripts |
