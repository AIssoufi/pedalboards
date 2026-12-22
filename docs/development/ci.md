# Continuous integration

The [CI workflow](../../.github/workflows/ci.yml) runs on the Node.js version of `.nvmrc` for every
pull request to `master` and every push to `master`, with one job per app and one for the smoke
test of the frontend, which cache the pnpm store, and one job for `tools`, which does not:

| Job              | Steps                                                                       |
|------------------|-----------------------------------------------------------------------------|
| Frontend         | `pnpm install --frozen-lockfile`, `pnpm run lint`, `CI=true pnpm test`, `CI=true pnpm run build`, `pnpm run check:bundle`, `pnpm --workspace-root run test:dev-server-check`, `pnpm run check:dev-server` |
| CMS              | `pnpm install --frozen-lockfile`, `pnpm run lint`, `CI=true pnpm test`, `CI=true pnpm run build`, `pnpm run check:bundle`, `pnpm --workspace-root run test:dev-server-check`, `pnpm run check:dev-server` |
| Core service     | `pnpm install --frozen-lockfile`, `pnpm run lint`, `pnpm run check:screenshots`, `pnpm test`, `pnpm run build`, `pnpm run check:bundle` |
| Repository tools | `pnpm install --frozen-lockfile --filter pedalboards --filter pedalboards-tools`, `pnpm run lint`, `pnpm --workspace-root run test:audit-check`, `pnpm --workspace-root run test:eslint-react`, `pnpm audit --json > "$RUNNER_TEMP/audit.json" \|\| true`, `pnpm --workspace-root run check:audit-paths "$RUNNER_TEMP/audit.json"` |
| Smoke test       | `pnpm install --frozen-lockfile --filter pedalboards-frontend`, the browsers restored from the cache of their Playwright version, or `pnpm exec playwright install --only-shell chromium webkit` when it misses, `pnpm exec playwright install-deps chromium webkit`, `CI=true pnpm run build`, `pnpm run test:smoke` |

- The core service runs its tests with Vitest in the Workers runtime, against a local D1 that the
  migrations fill. `pnpm run build` bundles the Worker into `dist` without publishing it, and
  `pnpm run check:bundle` fails when that bundle lacks the role check of the admin routes or the
  session and origin checks, or holds the code of the local API, whose fixed member opens the
  admin routes.
- The `pnpm run check:bundle` of the frontend fails when the scripts of its build hold
  development-only code, such as the state checks of Redux Toolkit, when its stylesheets hold a
  `data:` URL, which the Content Security Policy refuses, or when its `_headers` file lacks a
  security or cache header: a report-only Content Security Policy does not count.
- The `pnpm run check:bundle` of the CMS, with the helpers of that check, fails when its
  stylesheets hold a `data:` URL, or when its `_headers` file lacks a security or cache header,
  `X-Robots-Tag` included.
- Both apps run Vitest once (`vitest run`); `CI=true` tells it that it runs in a CI, with no
  interactive output and the number of workers that Vitest picks. Elsewhere, Vitest runs 2 test
  files at once, in the frontend, the CMS and the core service, so that a run leaves room for the
  other sessions of the server that runs the agents
  ([decision 0022](../decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md)).
- `pnpm run check:dev-server` starts the dev server of the app on a free port, checks that the
  page answers with HTML and each of its scripts with JavaScript, then stops it.
- The Repository tools job installs only the packages of the root and of `tools`: the ESLint of
  `tools`, and the commitlint that its tests import from the root. The tests of `tools` run in
  the Frontend and CMS jobs, in the commit messages workflow, in the [live check](live-check.md)
  workflow and, for the [audit check](dependencies.md#audit-check) and the [React lint rules](react-lint-rules.md),
  in the Repository tools job.
- To reproduce a failing job, run its steps in the app's folder, or in `tools`.
