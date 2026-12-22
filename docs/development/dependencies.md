# Dependencies

## Updates

Dependabot opens its pull requests each week ([config](../../.github/dependabot.yml)):

- one per ecosystem (npm, GitHub Actions) for the minor and patch updates, and one per major update;
- one for `eslint` and the `@eslint/*` packages, majors included, since the engine and its
  recommended config move together;
- one for the `@fortawesome/*` packages, majors included, since the core, the icons and the React
  component share their version.

## Audit check

The Repository tools job of the CI keeps the known vulnerabilities in the CMS, where #113 and
#128 left the last ones: a new dependency, or the optional peer of a test tool, that brings a
vulnerable package into another app fails the pull request.

1. `pnpm audit --json` writes the report of the whole lockfile, whatever the install, into
   `$RUNNER_TEMP/audit.json`. Its exit code is ignored: it is 1 as soon as there is an advisory,
   and also when the registry fails, which leaves the report empty.
2. `pnpm check:audit-paths <report>`
   ([`tools/audit-check`](../../tools/audit-check/check-audit-paths.mjs)) reads each path of each
   advisory, such as `pedalboards-cms>vite>esbuild`, and prints a `FAIL` line for every path
   whose first step is not `pedalboards-cms`: another app, `tools`, or `.`, the root. It fails
   when there is one, and when the report is empty or unreadable.

To run it locally: `pnpm audit --json > audit.json`, then `pnpm check:audit-paths audit.json`
from the root. The CMS is the only project allowed in `ALLOWED_PROJECT` of
[`tools/audit-check/constants.mjs`](../../tools/audit-check/constants.mjs).
