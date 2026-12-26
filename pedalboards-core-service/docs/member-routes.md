# Accounts of the members

Members sign in with GitHub, Google or a one-time link by email, with no password
([decision record](../../docs/decisions/0017-member-accounts-and-plugin-authors.md)). Better Auth
serves the sign-in on D1 ([`src/auth.js`](../src/auth.js)), which
[Sign-in, sessions and roles](sign-in.md) describes:

| Route | Answer |
| --- | --- |
| `/api/auth/*` | The sign-in of Better Auth, such as `POST /api/auth/sign-in/social`, `POST /api/auth/sign-in/magic-link`, `GET /api/auth/get-session` and `POST /api/auth/sign-out`, and the sign-in methods of the member: `GET /api/auth/list-accounts`, with the GitHub login or the Google address of each account in `providerLogin` (`null` until the next sign-in for an account linked before it was kept), `POST /api/auth/link-social` and `POST /api/auth/unlink-account`, which may remove the last GitHub or Google account, as the sign-in link to the address always stays |
| `GET /api/me` | `{ msg, data: { id, email, name, role, signInMethod, pluginCount } }`: the signed-in member, with how their session was opened (`github`, `google`, `email` or `null`) and the count of the plugins credited to them, or a `401` |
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
  its PNG, JPEG, GIF or WebP type. The limits live in [`src/proposal-limits.js`](../src/proposal-limits.js),
  and the way a text is counted in [`src/utils/proposal-text.js`](../src/utils/proposal-text.js):
  trimmed, a simple emoji and a line break as one character each. The form of the admin panel
  imports both files, so that it names the field to fix before it sends anything.
- **Facts of a proposal**: `officialUrl`, `systems`, `price`, `licence` and `package` are read as
  in the [plugin form](admin-routes.md#plugin-form) of the owner, with a limit of 300 characters
  for the official page, 80 for the licence and 60 for the package. All are optional: an empty one
  is kept as `null`, not known. For changes to a plugin, a fact equal to the one of the site is
  left out, and a proposal sent without them leaves the facts of the plugin as they are.
- **Pedalboards and favourites**: a pedalboard holds a name of 1 to 60 characters, a chain of up to
  100 pedals `{ id, isOn }` with each plugin once, and a description of up to 500 characters. An
  account holds 100 pedalboards and 100 favourites at most: past them, the API answers `409`. The
  slug of the public page is random, 12 letters, and never changes; the id of a pedalboard of
  another member answers `404`, as one that does not exist.
