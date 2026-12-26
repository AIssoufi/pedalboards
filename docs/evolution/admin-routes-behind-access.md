# Since 2026: the admin routes behind Cloudflare Access

[All the steps](../evolution.md)

The deployed Worker gains the routes of the admin, under `/api/admin`
([#262](https://github.com/AIssoufi/pedalboards/issues/262)), which until now ran in a local API
only. Cloudflare Access signs the owner in, and the Worker verifies its token with `jose`: a
request without a valid token gets a `401`, and so does every request while the team domain and
the audience tag are missing. The pictures move to an R2 bucket of the account, and a deleted
plugin keeps its picture for 7 days, so that a restore of D1 brings both back. The CMS calls the
API on its own origin, through the proxy of its development server locally, since the admin
routes send no CORS header.

Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The bundle is the `dist/index.js` of
`pnpm run build`, gzipped by `gzip -c`, and the test run the duration that Vitest prints.

| Figure | Before (`449792fd`) | After |
| --- | --- | --- |
| Routes of the deployed Worker that change the catalogue | none | 3, and `GET /api/admin/me`, behind the token check |
| Worker bundle, raw / gzipped | 1,204,384 / 307,263 B | 1,256,722 / 320,552 B |
| Tests of the core service, all passing | 360 | 453 |
| Core service test run, median of 3 | 2.03 s | 2.48 s |
| Core service direct dependencies | 9 (1 + 8 dev) | 10 (2 + 8 dev) |
| Workspace audit advisories, critical / high / moderate / low | 1 / 3 / 2 / 0 | the same |

Decision: [0014. Put the admin online behind Cloudflare Access](../decisions/0014-put-the-admin-online.md)
