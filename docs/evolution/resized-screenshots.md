# Since 2026: resized copies of the plugin screenshots

[All the steps](../evolution.md)

The cards of `/plugins` loaded the full PNG screenshots of `api.moddevices.com`, 85 to 255 KB
each, to show them about 200 pixels wide, and one of them was the largest contentful paint of the
page ([#69](https://github.com/AIssoufi/pedalboards/issues/69)). The core service now holds WebP
copies of the 50 seed screenshots, 200 and 400 pixels wide or the width of the screenshot when it
is narrower, which `pnpm screenshots:generate` writes with sharp. The Worker deploys them as
static assets under `/api/screenshots`, cached for a year, and gives each plugin their addresses
in `screenshotCopies`. The cards list them in a `srcset`, with the width of their pedal in
`sizes`; the plugin page keeps the full screenshot.

| Figure | Before (`26a997e4`) | After |
| --- | --- | --- |
| Screenshots that `/plugins` loads on a phone | 7 PNG files, 1,440,849 B | 7 WebP copies, 140,136 B |
| Heaviest of them | 255,774 B | 24,792 B |
| Copies of 200 pixels, lightest / heaviest | none | 1,936 / 19,174 B |
| Largest contentful paint of `/plugins`, each run | 11.3, 11.0, 8.0 s | 4.0, 3.9, 3.9 s |
| Largest contentful paint of `/plugins`, median of 3 | 11.0 s | 3.9 s |
| First contentful paint of `/plugins`, median of 3 | 2.5 s | 2.5 s |
| Worker bundle `dist/index.js`, raw / gzipped | 3,271,776 / 684,994 B | 3,285,496 / 687,580 B |
| Static assets of the Worker | none | 100 copies, 1,379,500 B |
| Core service development dependencies | 9 | 10, with sharp |
| Tests of the core service / the frontend, all passing | 1,298 / 3,694 | 1,337 / 3,762 |
| Tests run in a real browser | 10 | 12 |
| Workspace audit advisories, critical / high / moderate / low | 0 / 0 / 0 / 0 | the same |

Measured on 2026-12-08 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, base and
branch in turn, three runs each. Lighthouse could not run in this session
([#378](https://github.com/AIssoufi/pedalboards/issues/378)), so the paints come from Chromium,
driven by Playwright 1.65.2 with the mobile settings of Lighthouse applied through the DevTools
protocol: a phone of 412 by 823 pixels at 1.75x, the "Slow 4G" network of its devtools
throttling (562.5 ms of request latency, 1,474.56 Kbps down, 675 Kbps up), a CPU slowed down 4
times, and no cache. Both builds called the same local API, `wrangler dev` of the branch on the
local D1 of the seed, so only the pictures differ: the base loads the screenshots from
`api.moddevices.com`, the branch the copies from the local API. The machine was busy with other
work (a load average of 180 to 250), which slows both sides alike.

- The largest contentful paint stays the screenshot of the first card, abGate: 23,626 B at 1.75x,
  the copy of 261 pixels, in place of its PNG file of 190 KB. A screen of density 1 loads the
  copy of 200 pixels, 13,424 B.
- The first contentful paint, the text of the page, does not change: the copies only shorten the
  wait for the pictures, which also varied with the remote host (8.0 to 11.3 s before).
- The bundle of the Worker grows by 2.6 KB gzipped, mostly the list of the copies; the copies
  themselves are static assets, which Cloudflare serves without running the Worker.

Decision: [0020. The Worker serves resized WebP copies of the seed screenshots](../decisions/0020-resized-copies-of-the-screenshots.md)
