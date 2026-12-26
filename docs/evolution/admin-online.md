# Since 2026: the admin online

[All the steps](../evolution.md)

The admin goes online on `admin.pedalboards.issoufi.fr`
([#269](https://github.com/AIssoufi/pedalboards/issues/269)). It runs in a second Pages project,
`pedalboards-admin`, which builds `pedalboards-cms` from its own folder, behind the Access
application of the admin routes ([#262](https://github.com/AIssoufi/pedalboards/issues/262)).
The side bar shows who is signed in
([#268](https://github.com/AIssoufi/pedalboards/issues/268)). The `_headers` of the admin send
the security headers of the site, with `X-Robots-Tag: noindex` and a policy that also allows the
`blob:` preview of a chosen picture. Its new `check:bundle`, run in the CI, fails when one of them
is missing, or when a stylesheet holds a `data:` URL.

Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0. The sizes
sum the files of the build, gzipped by `gzip -c`.

| Figure | Before (`449792fd`) | After |
| --- | --- | --- |
| Admin online | no, local only | `admin.pedalboards.issoufi.fr`, behind Cloudflare Access |
| Security headers of the admin | none | 7 on every file, and a one-year cache on `/assets/*` |
| Checks of the admin build in the CI | lint, tests, build, dev server | the same, and `check:bundle` |
| CMS JS, raw / gzipped | 367,197 / 114,493 B | 369,102 / 115,063 B |
| CMS CSS, raw / gzipped | 36,057 / 7,109 B | 37,036 / 7,258 B |
| Tests of the CMS, all passing | 861 | 897 |

Decision: [0014. Put the admin online behind Cloudflare Access](../decisions/0014-put-the-admin-online.md)
