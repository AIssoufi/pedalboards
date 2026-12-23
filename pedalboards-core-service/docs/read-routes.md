# Read routes

The routes that everyone may call, with no session. The routes of a signed-in member are in
[Accounts of the members](member-routes.md).

| Route | Answer |
| --- | --- |
| `GET /api/plugins?page=1&pagesize=10` | `{ msg, data, count, currentPage, numberPages }`, sorted by title whatever the case of ASCII letters, then by id |
| `GET /api/plugins?filterby[name]=gate` | The same, for the plugins whose `name` holds `gate` |
| `GET /api/plugins?brand=MDA&brand=TAP&category=Reverb` | The same, for the reverbs of MDA or of TAP |
| `GET /api/plugins?system=windows` | The same, for the plugins known to run on Windows |
| `GET /api/plugins?id=abgate&id=mda-ambience` | The same, for these two plugins: the favourites of a visitor |
| `GET /api/plugins?orderby=brand` | The same, sorted by brand, then by title |
| `GET /api/plugins/count?name=gate` | `{ msg, data }`, where `data` is the number of plugins whose name holds `gate` |
| `GET /api/plugin/:id` | `{ msg, data }`, or a `404` |
| `GET /api/facets` | `{ msg, data: { brands, categories } }`: each brand and each category, as `{ name, count }`, with its number of plugins |
| `GET /api/images/:id` | The image that the admin uploaded for a plugin, with its type, or a `404` |
| `GET /api/images/:id/copies/:slot` | The WebP copy of that image for the slot `200` or `400`, which the browser of the admin made, or a `404` |
| `GET /api/screenshots/:file` | A resized WebP copy of a seed screenshot, such as `abgate-200w-d3e57da8.webp`, or the JSON `404` of an unknown route |
| `GET /api/boards/:slug` | `{ msg, data: { slug, name, description, pedals, updatedAt, author: { name }, otherBoards } }`: a public pedalboard, with the display name of its author and up to 6 of their other public boards as `{ slug, name, pedalCount }`, or a `404` |

## Search and sort

- `page` and `pagesize` fall back to 1 and 10 unless they are integers of at least 1, and
  `pagesize` stops at 100.
- The filters (`filterby[<field>]`) search `brand`, `categories`, `id`, `label` and `name` only,
  and another field answers `400`. A plugin matches when one of the filtered fields holds its text,
  taken literally (`%` and `_` included), whatever the case of ASCII letters.
- A searched text answers `400` when its LIKE pattern exceeds the 50 UTF-8 bytes that D1 takes:
  the text, a `%` on each side and a `\` before each `%`, `_` and `\`. So 48 ASCII letters is
  the longest text, and an `é` costs two bytes.
- The facets (`brand`, `category` and `system`) keep the plugins that have the whole value,
  whatever the case of ASCII letters: `brand=mda` finds MDA, `brand=MD` finds nothing. A facet may
  repeat, and a plugin then needs one of its values; the search and each facet must all match.
  Empty values are ignored, and a facet answers `400` past 32 values (3 for `system`) or a value of
  over 100 characters.
- `system` takes `linux`, `windows` or `macos`, the keys of the published `systems`, whatever the
  formats offered there. A plugin whose systems are not known (`null`) matches none of them, and
  another system answers an empty list.
- `id` keeps the plugins of the ids it lists, exactly, together with the search and the facets.
  It may repeat up to 100 times, as many as the largest page, and binds its ids as one JSON array,
  so that the query stays under the 100 bound parameters that D1 takes. An empty id is ignored.
- `orderby` takes `label` (the default), `label-desc`, `brand` or `category` (the first category
  of each plugin). Each compares the texts whatever the case of ASCII letters, then the titles,
  then the ids, so that pages never overlap; the plugins without a brand or a category come last.
  Another value, or a repeated `orderby`, answers `400`.
- The title that sorts a plugin is the one of its card: its `label`, else its `name` when the label
  is empty or made of spaces, else "Unnamed plugin". The answer holds both fields as they are stored.
- `GET /api/facets` sorts each list by name whatever the case of ASCII letters, merges the names
  that only differ by that case, and leaves out the empty ones. Its counts are those of the
  facets: `count` plugins answer `brand=<name>`.

## Public pedalboards

- `GET /api/boards/:slug` answers the same `404` to a private pedalboard, a deleted one, one that
  the owner hid, one of a suspended member and a slug that the API cannot draw, so that it tells
  nothing of them. The other boards of the author leave out the hidden ones too.
- It gives neither the id of the board nor anything of its author but the display name, empty when
  they set none, and sends `Cache-Control: no-store`, so that a board made private leaves at once.

## Published facts of the plugins

- Each plugin of `/api/plugins` and `/api/plugin/:id` carries what its author publishes, `null` for
  what is not known: `officialUrl`, `systems` (the formats offered on each of `linux`, `windows`
  and `macos`, among `lv2`, `vst2`, `vst3`, `au`, `ladspa` and `standalone`), `price` (`free` or
  `paid`), `licence` (an SPDX identifier, or the name that the author gives it) and `package` (the
  download that holds the plugin with others).
- The values start as those of [`data/plugin-facts.json`](data.md), which also holds their proofs.
  The owner changes them, and sets those of the plugins that they add, in the
  [plugin form](admin-routes.md#plugin-form) of the admin.

## Copies of the screenshots

- Each plugin of `/api/plugins` and `/api/plugin/:id` carries `screenshotCopies`, the resized
  copies of its screenshot as `{ url, width }`, narrowest first: 200 and 400 pixels wide, or the
  width of the screenshot when it is narrower. The cards of the site load them in place of the
  PNG files of `api.moddevices.com`. An image that the owner uploaded gets the copies that the
  admin sent with it, as does an approved picture of a proposal, which the column
  `screenshotCopies` holds (decision
  [0021](../../docs/decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)). Any other
  screenshot that `data/screenshot-copies.json` does not list gets an empty list. Their addresses
  start with `PUBLIC_ORIGIN`.
- `/api/screenshots/*` are static assets of the Worker, the files of `public/api/screenshots`:
  Cloudflare serves them before the Worker runs, with the headers of `public/_headers`, so
  `Cache-Control: public, max-age=31536000, immutable`, since each name holds a hash of its
  file, and `X-Content-Type-Options: nosniff`. A path that no file matches goes on to the Worker.

## Errors and headers

- Errors are short JSON messages, never a stack: `400` for bad input, `503` when the database
  fails, `500` otherwise, and a JSON `404` for an unknown route.
- Every answer carries `X-Content-Type-Options: nosniff`. A successful `GET` or `HEAD` of
  `/api/plugins`, `/api/plugins/count`, `/api/plugin/:id` and `/api/facets`, and a plugin picture
  of `/api/images/:id` or one of its copies, send `Cache-Control: public, max-age=60`, so that a
  browser spares D1. Every other answer sends `no-store`: errors, public boards, the account and
  admin routes. The admin reads with `cache: 'no-store'`, so that the owner sees a plugin as they
  just saved it, and a new picture gets a new address (`?v=`).
