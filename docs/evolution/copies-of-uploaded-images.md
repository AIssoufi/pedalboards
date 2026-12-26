# Since 2026: the admin makes the copies of the images it uploads

[All the steps](../evolution.md)

The copies of decision 0020 covered the 50 seed screenshots only: an image that the owner
uploaded in the admin, up to 5 MiB, reached the cards whole
([#373](https://github.com/AIssoufi/pedalboards/issues/373)). The CMS now makes WebP copies of a
new picture in the browser when the plugin form is saved, 200 and 400 pixels wide at most, with a
canvas and the quality of the seed copies. The API reads their width from their WebP header,
keeps them in R2 beside the image, serves them under `/api/images/:id/copies/:slot`, and gives
their addresses in `screenshotCopies`, which a new column of the plugins table holds. Safari
writes no WebP, so a picture saved from Safari goes without copies, as before. Approving the
picture of a proposal makes its copies the same way, in the browser of the owner, and the approval
publishes them with it ([#387](https://github.com/AIssoufi/pedalboards/issues/387)).

| Figure | Before (`fba7631c`) | After |
| --- | --- | --- |
| abGate (261 by 430 pixels, PNG of 189,946 B) uploaded: what its card loads at density 1 | 189,946 B | 13,056 B |
| Its copies made in Chromium / by sharp for the seed, 200 pixels | none / 13,424 B | 13,056 / 13,424 B |
| Its copies made in Chromium / by sharp for the seed, 261 pixels | none / 23,626 B | 24,212 / 23,626 B |
| Nekobi (985 by 161 pixels, PNG of 87,491 B): its copies of 200 / 400 pixels made in Chromium | none | 2,116 / 4,738 B |
| Time to make the two copies of abGate / Nekobi in Chromium | none | 31 / 5 ms |
| Worker bundle `dist/index.js`, raw / gzipped | 3,285,496 / 682,299 B | 3,293,570 / 684,081 B |
| CMS scripts of `build/assets`, raw / gzipped | 425,807 / 130,411 B | 427,748 / 131,169 B |
| Tests of the core service / the CMS, all passing | 1,337 / 1,692 | 1,425 / 1,753 |
| Dependencies | none added | the same |

Measured on 2026-12-08 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, base and
branch in turn. The copies come from the module of the CMS run in the headless Chromium of
Playwright 1.65.2, on the screenshots of `api.moddevices.com`; the seed copies are the files of
`public/api/screenshots`.

- Chromium writes copies within 10% of those of sharp, so an uploaded picture weighs on the cards
  what a seed screenshot does.
- The bundles grow by 1.8 KB gzipped for the Worker, the reader of the copies, their route and
  their approval, and by 0.8 KB for the CMS, the making of the copies on save and on approval.

Decision: [0021. The admin makes the resized copies of the images it uploads, in the browser](../decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)
