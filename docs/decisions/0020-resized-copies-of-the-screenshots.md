# 0020. The Worker serves resized WebP copies of the seed screenshots

- Date: 2026-12-08
- Status: Accepted, until the owner answers on the choice of the option
  ([#372](https://github.com/AIssoufi/pedalboards/issues/372))

## Context

- The cards of `/plugins` show the screenshot of each pedal 190 pixels high, at most about 200
  pixels wide. The 50 plugins of the seed, all of the live catalogue today, take their screenshot
  from `api.moddevices.com`: full PNG files of 85 to 255 KB, such as `abgate`, 261 by 430 pixels
  for 190 KB ([#69](https://github.com/AIssoufi/pedalboards/issues/69)). Their `thumbnailUrl`, 38
  by 64 pixels, is too small for a card.
- Lighthouse names one of these screenshots as the largest contentful paint of `/plugins`, and
  they make its performance score vary from one run to the next.
- The ticket offers three options and leaves the choice open: a route of the Worker that resizes
  and caches the screenshots, Cloudflare Images, which it calls a paid product and the owner's
  decision, or copies made when the plugins are imported.
- The Worker runs on the free plan of Workers (decision
  [0005](0005-cloudflare-pages-and-d1-worker.md)), whose 10 ms of CPU per request leave no room to
  decode a PNG and encode a WebP file. Workers Builds deploys it from `master`
  with `pnpm run deploy`.
- A Worker can deploy static assets with its code: Cloudflare serves a file whose path matches
  the request without running the Worker
  ([static assets](https://developers.cloudflare.com/workers/static-assets/)).

## Decision

- `pnpm screenshots:generate` downloads the screenshot of each plugin of `data/plugins.json` and
  writes, with sharp, WebP copies of quality 85, 200 and 400 pixels wide, or the width of the
  screenshot when it is narrower, never enlarged. Each file is named after its plugin, its width
  and a hash of its bytes, such as `abgate-200w-d3e57da8.webp`, in
  `pedalboards-core-service/public/api/screenshots`, and `data/screenshot-copies.json` lists them
  by the address of their screenshot. Both are committed.
- `wrangler.jsonc` deploys `public` as the static assets of the Worker. Its routes match
  `/api/*`, so Cloudflare serves the copies under `/api/screenshots/`, with the headers of
  `public/_headers`: cached for a year as immutable, since a new copy gets a new name, and
  `nosniff`. Any other path goes on to the Worker as before.
- The read routes give each plugin `screenshotCopies`, `[{ url, width }]`, from that list and
  `PUBLIC_ORIGIN`. A screenshot is found by its whole address, so a plugin whose screenshot the
  owner replaced gets no copy, rather than the copies of the former one.
- The card of a plugin loads its narrowest copy, lists every copy in a `srcset`, and gives the
  width of its pedal in `sizes`, so that a screen of twice the density loads the copy of 400
  pixels. Without copies, it loads the screenshot as before. The plugin page, the compare table and
  the pedalboards keep the full screenshots.
- `pnpm check:screenshots`, run by the CI, fails when a listed copy lacks its file, when a copy of
  200 pixels weighs more than 30 KB, or when the folder holds a file that nothing lists.

## Alternatives considered

- **A route of the Worker that resizes the screenshots**: decoding and encoding images in
  WebAssembly takes far more than the 10 ms of CPU of the free plan, and its code would join the
  bundle. A paid plan is the owner's decision.
- **Cloudflare Images**: the transformations would resize every picture, the uploads of the owner
  included, without a file in the repository, but the ticket leaves this paid product to the
  owner, and it must be turned on in the dashboard.
- **Copies in the R2 bucket**: the deployment would need a step that writes to the remote bucket,
  and the local API and the tests a second way to fill theirs.
- **Copies in the frontend, served by Pages**: the frontend would have to know which plugin has
  copies, and keep that list in step with the data of the API.
- **AVIF**: smaller still (8 KB at quality 60 for the copy of `abgate` at 200 pixels, 13 KB in
  WebP at 85), but its scale of quality differs, so each pedal would need another visual check,
  and serving both formats in a `<picture>` would double the files. WebP already keeps every copy
  of 200 pixels under 20 KB, the same as the PNG files to the eye.

## Consequences

- The repository holds 100 copies of 1.4 MB, and sharp joins the development dependencies of the
  core service: the CI installs its binary, never the Worker.
- A change of `data/plugins.json` needs `pnpm screenshots:generate`, which needs the network;
  `pnpm check:screenshots` and the tests of the API say when the copies no longer match.
- The pictures that the owner uploads in the admin, and those of the accepted proposals, get no
  copy: the cards load them whole, as before. Since decision
  [0021](0021-copies-of-the-uploaded-images-made-in-the-browser.md), the browser of the admin
  makes the copies of the images that the owner uploads
  ([#373](https://github.com/AIssoufi/pedalboards/issues/373)) and of the proposed pictures
  that the owner approves ([#387](https://github.com/AIssoufi/pedalboards/issues/387)).
- The Pages preview deployments show the copies of the production Worker, since `PUBLIC_ORIGIN`
  names it, and the local API serves its own.
