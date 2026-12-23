# Admin routes

The routes of the admin live under `/api/admin`, for the owner signed in on the site
([decision record](../../docs/decisions/0017-member-accounts-and-plugin-authors.md)):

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
| `POST /api/admin/submissions/:id/decision` | JSON `{ decision, note, updatedAt }`: `approve`, `ask_changes` or `reject`, the note required for the last two, and the `updatedAt` of the version reviewed. An approval of a proposal with a picture may come as a multipart form of the same fields with the `imageCopy200` and `imageCopy400` copies of that picture, and gives the size of the picture, in JSON or in the form, as `imageWidth` and `imageHeight`, checked as those of the [plugin form](#plugin-form). `{ msg, data: { submission, nextId } }`; a `409` when the proposal is no longer pending, the author sent a new version, the author is suspended, or the plugin changed |
| `GET /api/admin/members?query=` | `{ msg, data: { members, total } }`: the members whose name or address holds the search, the owner first, then by sign-up, 200 at most, each with `boardCount` and `pluginCount` |
| `PATCH /api/admin/members/:id` | JSON `{ role }` (`member` or `author`), `{ status: 'suspended', reason }` with a required reason of 500 characters at most, which the member reads by email, or `{ status: 'active' }`: `{ msg, data }`, a `400` for a suspension without a reason or a reason with another change, a `403` for the owner, or a `404` |
| `GET /api/admin/boards` | `{ msg, data: { boards, total } }`: the pedalboards that the owner hid, the last hidden first, 200 at most, each with `slug`, `name`, `author` (`name` and `email`), `reason` and `hiddenAt`; a board deleted since, or of a member suspended since, is not listed |
| `GET /api/admin/boards/:slug` | `{ msg, data }`: a public pedalboard as `GET /api/boards/:slug` gives it, hidden or not, with `isHidden`, `hiddenReason` and `isOwnBoard`, or a `404` |
| `PATCH /api/admin/boards/:slug` | JSON `{ isHidden: true, reason }` (the reason required, 500 characters at most) or `{ isHidden: false }`: `{ msg, data }`, a `403` for a board of the owner, or a `404` |

## Plugin form

- The form fields are `name` (required to create, it gives the id: `MDA Overdrive` becomes
  `mda-overdrive`), `label`, `brand`, `description`, `uri`, `version`, `pedalboardCount`,
  `categories` (separated by commas), `author` (a JSON object), `controlPorts` (a JSON array of
  objects) and the published facts below.
- The [published facts](read-routes.md#published-facts-of-the-plugins) are `officialUrl` (an
  `http://` or `https://` address), `systems` (a JSON object of the formats of each system, such as
  `{"linux":["lv2"],"macos":[]}`, whose list is empty when the formats are not known), `price`
  (`free` or `paid`), `licence` and `package`. An empty one, or `{}` for the systems, becomes
  `null`; one that the form leaves out keeps its value. A member proposes them in the same fields
  ([Proposals](member-routes.md)), and an approval writes those that the proposal changes.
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
  copy that is not a WebP image of its slot, a side of the size alone, a side that is not a whole
  number of pixels above 0, an official page with another scheme or none, and a system, a format or
  a price out of the lists (`PLUGIN_FORMATS` and `PLUGIN_PRICES` of
  [`src/constants.js`](../src/constants.js)).
- A delete moves the image of the plugin to `deleted/<id>`, and its copies to
  `deleted/<id>/copies/<slot>`, where a lifecycle rule of the bucket removes them after 7 days: a
  restore of the database within that window finds them again
  ([Undo a change](../../docs/development/undo-a-change.md)).

## Sign-in

- The owner signs in on the site, as every member does
  ([Sign-in, sessions and roles](sign-in.md)): the session cookie reaches the admin host too.
- Three checks of [`src/worker-app.js`](../src/worker-app.js) run in turn on every path under
  `/api/admin`, the unknown ones included: a change from a page of another site answers `403`, a
  request without a session `401`, and a member who is not the owner `403`.
- The `owner` role is given once, by the command of the
  [checklist](../../docs/development/sign-in-settings.md#the-owner-role), never by a page.
- The admin routes send no CORS header, since the admin calls them on its own origin. The read
  routes keep `Access-Control-Allow-Origin: *`, with `GET` only.
- `pnpm check:bundle`, which the CI runs, fails when the bundle lacks the role check or the
  session and origin checks.
