# Since 2026: member accounts on Better Auth

[All the steps](../evolution.md)

The API signs members in ([#292](https://github.com/AIssoufi/pedalboards/issues/292)), the first
step of the accounts. Better Auth serves `/api/auth/*` on D1: GitHub, Google and a one-time link by
email, sent by Resend, behind a Turnstile check and rate limits by IP address and by address. A
session cookie shared by the site and the admin identifies the member on `/api/me`, and a role
check stands ready for the routes of the authors and of the owner. The admin routes keep Cloudflare
Access until the admin signs in through the site
([#297](https://github.com/AIssoufi/pedalboards/issues/297)).

Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The bundle is the `dist/index.js` of
`pnpm run build`, gzipped by `gzip -c`, and the test run the duration that Vitest prints.

| Figure | Before (`3b0a140c`) | After |
| --- | --- | --- |
| Ways to sign in | Access, for the owner only | Access for the admin; GitHub, Google or a link by email for members |
| Worker bundle, raw / gzipped | 1,256,722 / 320,552 B | 3,165,940 / 661,136 B |
| Tests of the core service, all passing | 453 | 591 |
| Core service test run, median of 3 | 2.56 s | 13.96 s |
| Core service direct dependencies | 10 (2 + 8 dev) | 11 (3 + 8 dev) |
| Workspace audit advisories, critical / high / moderate / low | 1 / 3 / 2 / 0 | the same |

- The bundle doubles: Better Auth brings Kysely, Zod and its providers. Its gzipped size stays far
  under the 3 MB of a Worker on the free plan.
- The test run grows sixfold: Vitest transforms the modules of Better Auth for each test file that
  imports them. Bundling them once with the dependency optimizer of Vitest fails, since it cannot
  load the `node:` modules of the Workers runtime.

Decision: [0017. Member accounts, plugin authors and no audience measurement](../decisions/0017-member-accounts-and-plugin-authors.md)
