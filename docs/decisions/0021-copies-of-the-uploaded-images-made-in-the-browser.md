# 0021. The admin makes the resized copies of the images it uploads, in the browser

- Date: 2026-12-08
- Status: Accepted ([#373](https://github.com/AIssoufi/pedalboards/issues/373),
  [#387](https://github.com/AIssoufi/pedalboards/issues/387))

## Context

- The cards of `/plugins` load WebP copies of the 50 seed screenshots, 200 and 400 pixels wide,
  which `pnpm screenshots:generate` writes with sharp (decision
  [0020](0020-resized-copies-of-the-screenshots.md)). An image that the owner uploads in the
  admin, up to 5 MiB, went into the R2 bucket without copies: its card loaded it whole.
- The Worker runs on the free plan, whose 10 ms of CPU per request leave no room to decode and
  encode an image, and Cloudflare Images is a paid product.
- The owner decided (#373) that the browser of the admin writes the copies when the image is
  uploaded, that they are stored and served as the image is, and that the API gives them in
  `screenshotCopies`, as it does for the seed. The pictures of the proposals of the members, which
  the owner approves in the admin, get theirs at the approval, in the browser of the owner (#387).

## Decision

- When the owner saves the plugin form with a new image, the CMS decodes it with
  `createImageBitmap`, draws it on a canvas 200 and 400 pixels wide at most, never enlarged, with
  the smoothing of high quality, and writes each copy with `toBlob` as WebP of quality 0.85, the
  quality of the seed copies. An image narrower than 200 pixels gives one copy. The form sends
  them as `imageCopy200` and `imageCopy400` beside `image`.
- A copy that the browser cannot make is left out. Safari writes PNG in place of WebP, so an
  image uploaded from Safari goes alone, and its card loads it whole, as before; the owner keeps
  it so ([#386](https://github.com/AIssoufi/pedalboards/issues/386)).
- The API takes a copy only along with an image, of type `image/webp`, of 512 KiB at most, and no
  wider than its slot. It reads the width of the copy from its WebP header, whatever the form
  says, so a file that is not WebP is refused. A form now stops at 7 MiB.
- The copies go into R2 under the key of the image, `plugins/<id>/copies/200` and `…/400`, and
  `GET /api/images/:id/copies/:slot` serves them with the headers of the image. A new image
  replaces them and deletes the slot it has no copy for; a deleted plugin sets them aside under
  `deleted/<id>/copies/`, with its image.
- The new column `screenshotCopies` of the plugins table holds their addresses and widths,
  `[{ url, width }]`, under the version of the image (`?v=`). The read routes give them in
  `screenshotCopies`, or the seed copies when the column holds none.
- Approving a proposal with a picture, the CMS loads the picture from
  `/api/admin/submissions/:id/image`, makes its copies as the plugin form does, and sends the
  decision as a multipart form with `imageCopy200` and `imageCopy400`, which the API checks as
  above. The approval puts them under the plugin with the picture, and puts the former ones back
  when it fails. Without copies, from Safari or when the picture does not load, the decision goes
  as JSON and the new picture empties `screenshotCopies`, since the copies of the former image no
  longer match. The member who sends the proposal sends no copy.

## Alternatives considered

- **A route of the Worker that resizes**: it needs the paid plan, as decision 0020 says.
- **Cloudflare Images**: a paid product, which the owner set aside (#372).
- **An encoder in WebAssembly for Safari**, such as `@jsquash/webp`: a dependency of a few
  hundred KB for the CMS and `'wasm-unsafe-eval'` in its security policy, for one browser that the
  owner may avoid when uploading (#386).
- **The widths of the copies sent as form fields**: the API would trust them. Reading them from
  the WebP header costs 30 bytes and refuses any other file.
- **Copies named by their width in R2**: a new image of another width would leave the former
  copies behind. Named by their slot, they are replaced, and the slots left empty are deleted.

## Consequences

- The cards of a plugin whose image the owner uploads from Chrome, Edge or Firefox load a copy
  of a few KB, as those of the seed do.
- The cards of a plugin whose proposed picture the owner approves from Chrome, Edge or Firefox
  load its copies too ([#387](https://github.com/AIssoufi/pedalboards/issues/387)).
- Restoring a deleted plugin within 7 days brings back its copies from `deleted/<id>/copies/`,
  as its image ([Undo a change](../development.md#undo-a-change)).
- Undoing this decision is a revert: the images stay served, the cards load them whole, and the
  column `screenshotCopies` stays empty for the seed plugins.
