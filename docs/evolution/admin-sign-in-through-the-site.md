# Since 2026: the admin signs in through the site

[All the steps](../evolution.md)

The admin leaves Cloudflare Access ([#297](https://github.com/AIssoufi/pedalboards/issues/297)).
The owner signs in on the site, as every member does, and the admin takes that session, whose cookie
reaches its host. Its routes check the origin, the session and the `owner` role, in place of the
token of Access, and the admin sends a person signed out to the sign-in of the site, which comes
back to the admin page. The two Access applications were deleted on 6 December 2026, once this
was live.

Measured on 2026-12-06 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The bundle is the `dist/index.js` of
`pnpm run build`, gzipped by `gzip -c`, and the test run the duration that Vitest prints.

| Figure | Before (`ea947da8`) | After |
| --- | --- | --- |
| Ways to sign in to the admin | the login of Access, by a code sent by email | the sign-in of the site: GitHub, Google or a link by email |
| What the admin routes check | the token of Access | the origin, the session and the `owner` role |
| Worker bundle, raw / gzipped | 3,193,723 / 667,842 B | 3,191,175 / 666,937 B |
| Admin main script, raw / gzipped | 369.10 / 116.28 kB | 371.92 / 117.14 kB |
| Tests of the core service, all passing | 820 | 773 |
| Core service test run, median of 3 | 16.43 s | 16.22 s |
| Core service direct dependencies | 11 (3 + 8 dev) | 11 (2 + 9 dev) |

- The tests of the core service drop by 47: those of the token of Access go, with the refused
  tokens that each admin route was tried with. The admin routes are now tried with a visitor
  signed out, a member who is not the owner and a page of another site.
- `jose`, which verified the token, moves to the dev dependencies: only the tests of the sign-in
  still sign tokens with it. Better Auth keeps it in the bundle for its own use.
- The admin grows by 2.8 kB: the screens of the session, while it checks who is signed in, for a
  person signed out and for an account that may not open it.

Decision: [0017. Member accounts, plugin authors and no audience measurement](../decisions/0017-member-accounts-and-plugin-authors.md)
