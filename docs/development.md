# Development guide

The details behind the [README](../README.md): how the API runs locally, how the pnpm workspace is
set up, why the Node.js version matters, how commits are checked, what the CI runs and how the
site is deployed. The conventions that contributors and coding agents follow are in
[`CLAUDE.md`](../CLAUDE.md).

## Core service

- The API is a Cloudflare Worker: Express 5 on a D1 database. `pnpm start:core-service` applies
  the migrations to a local D1, kept in `pedalboards-core-service/.wrangler`, then serves the
  Worker with `wrangler dev` on port 8080, with no Cloudflare account.
- It serves the read routes to everyone (`GET /api/plugins`, `GET /api/plugins/count`,
  `GET /api/plugin/:id`, `GET /api/facets` and `GET /api/images/:id`), and the admin routes,
  under `/api/admin`, to the owner signed in on the site only. Locally, the sign-in has no
  secret, so they answer `401`.
- `pnpm start:core-service:local` serves a local API instead, whose admin and account routes take
  a fixed member, the owner by default, on a local D1 and an R2 bucket that wrangler simulates.
  Add `--var LOCAL_ROLE:author` or `--var LOCAL_ROLE:member` to its command to open the admin as
  someone else. The development server of the CMS passes its `/api` requests to it, since the
  admin routes send no CORS header. The [README](../pedalboards-core-service/README.md) of the API
  describes both.
- The migrations, in `pedalboards-core-service/migrations`, create the `plugins` table and fill it
  with the records of `data/plugins.json`. After a change to that file, run
  `pnpm db:seed:generate` in `pedalboards-core-service` to write the seed migration again, and
  `pnpm generate:sitemap` in `pedalboards-frontend` to write the sitemap again: the tests of the
  frontend fail while it disagrees with that file.

## pnpm workspace

- The three apps and `tools` form a pnpm workspace ([`pnpm-workspace.yaml`](../pnpm-workspace.yaml))
  with a single lockfile, `pnpm-lock.yaml`, that `pnpm install` installs from the root or from any
  app's folder.
- `tools` is a package so that it holds its own ESLint, whose config lints that folder alone, as
  each app does.
- Run a script of one app with `pnpm <script>` in its folder, or with
  `pnpm --filter <app> <script>` from the root (`pnpm --filter pedalboards-cms test`).
- Each app declares every package it imports: unlike npm, pnpm does not put the dependencies of
  dependencies within its reach.

| Root script                 | What it does                                                       |
|-----------------------------|--------------------------------------------------------------------|
| `pnpm start`                | Starts the API (port 8080), the frontend (3001) and the CMS (3002) |
| `pnpm start:<app>`          | Starts one of them: `core-service`, `frontend` or `cms`            |
| `pnpm start:core-service:local` | Starts the local API of the CMS, signed in as a fixed identity, on port 8080 |
| `pnpm test`                 | Runs the tests below, then those of the three apps, once           |
| `pnpm test:commit-messages` | Runs the tests of the [commit message](#commit-messages) tools     |
| `pnpm test:dev-server-check`| Runs the tests of the helpers of the dev server check              |
| `pnpm test:live-check`      | Runs the tests of the [live check](#live-check)                    |
| `pnpm test:audit-check`     | Runs the tests of the [audit check](#audit-check)                  |
| `pnpm test:eslint-react`    | Runs the tests of the [React lint rules](#react-lint-rules)        |
| `pnpm build`                | Builds the frontend and the CMS                                    |
| `pnpm lint`                 | Lints the frontend, the CMS, the API and `tools`, failing on any warning |
| `pnpm check:dev-server`     | Checks that the dev servers of the frontend and the CMS start and serve them |
| `pnpm check:live-site`      | Checks that the live site and its API answer, as the [live check](#live-check) does |
| `pnpm check:audit-paths <report>` | Fails when the report of `pnpm audit --json` reaches a vulnerable package through another project than the CMS, as the [audit check](#audit-check) does |

- `pnpm start` keeps the other processes running when one of them stops (`--no-bail`), as
  `concurrently` did.
- `pnpm-workspace.yaml` runs no install script of the dependencies (`allowBuilds`), since none is
  needed. `unrs-resolver`, the resolver of `eslint-plugin-import-x`, is listed there too: its
  script only downloads a binary that its platform package already installs.

## Node.js version

- The three apps install, test and build on the Node.js LTS that [`.nvmrc`](../.nvmrc) pins, and the
  `engines` field of every `package.json` requires it. A new LTS is adopted on purpose
  ([decision record](decisions/0011-node-26-lts.md)).
- The frontend and the CMS run on Vite and Vitest
  ([decision records](decisions/0006-vite-and-vitest.md) and
  [0015](decisions/0015-the-admin-on-vite-and-react-19.md)), so their development servers start
  on this version, and the CI checks them.

## Commit messages

Every commit follows [Conventional Commits](https://www.conventionalcommits.org/) and names its
ticket in a `Refs: PEDAL-<number>` trailer, in the last paragraph of the message, next to
`Co-Authored-By`:

```text
feat(cms): add the pedal editor

Lets the user add, move and remove the pedals of a pedalboard.

Refs: PEDAL-47
Co-Authored-By: Claude <noreply@anthropic.com>
```

- [`commitlint.config.mjs`](../commitlint.config.mjs) extends `@commitlint/config-conventional`, so
  the header and the body lines stay within 100 characters, and adds the `ticket-reference-exists`
  rule of [`tools/commit-messages`](../tools/commit-messages). Older commits, where a blank line
  follows `Refs:`, still pass.
- Merge commits, `fixup!` and `squash!` commits, the commits signed off by a bot such as
  Dependabot and the release commits (`chore(master): release 1.2.0`) need no reference.
- `pnpm install` turns on two [husky](https://typicode.github.io/husky/) hooks, in
  [`.husky`](../.husky):
  - `prepare-commit-msg` adds `Refs: <branch>` on a ticket branch, such as `PEDAL-47`, unless the
    message has a `Refs:` line already or is a merge or `fixup!` commit;
  - `commit-msg` runs commitlint and refuses a message that breaks the rules.
- On another branch, or on a detached HEAD during a rebase, write the trailer yourself.
  `git commit --no-verify` skips the `commit-msg` check, but the CI still checks the commits.
- The [commit messages workflow](../.github/workflows/commit-messages.yml) checks every commit of a
  pull request and its title, which needs no reference since the body says `Closes #<number>`.
- Check a message by hand with `printf 'feat: x\n\nRefs: PEDAL-47\n' | pnpm exec commitlint`.

## Continuous integration

The [CI workflow](../.github/workflows/ci.yml) runs on the Node.js version of `.nvmrc` for every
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
  ([decision 0022](decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md)).
- `pnpm run check:dev-server` starts the dev server of the app on a free port, checks that the
  page answers with HTML and each of its scripts with JavaScript, then stops it.
- The Smoke test job serves the build of the frontend with `vite preview` and opens it with
  Playwright in Chromium and WebKit, 390 px wide: `/plugins`, a search for `gate`, and the page
  of each plugin of `smoke/fixtures/plugins.json`. A test fails on a sideways scroll, naming the
  elements that stick out, and on a console error, an uncaught exception or a request to another
  site. Playwright answers every `/api/` route from those fixtures and the pictures of the pedals
  with gray rectangles of their size, so the job reaches neither the live site nor MOD Devices; a
  route without a fixture answers 501 and fails the test. A failed run keeps the traces of its
  failed tests in the `smoke-test-traces` artifact for 7 days: download it, then
  `pnpm exec playwright show-trace <trace.zip>` replays a test step by step
  ([decision 0019](decisions/0019-a-smoke-test-in-real-browsers.md)).
- The job keeps the browsers in the cache of GitHub Actions, keyed on the Playwright version of
  the lockfile, so it downloads them only when that version changes; it installs the system
  libraries of WebKit on every run, which the cache does not hold.
- To run the smoke test locally, install Chromium once with
  `pnpm exec playwright install chromium` in `pedalboards-frontend`, then run
  `pnpm run build` and `pnpm run test:smoke` there, or `pnpm build` and `pnpm test:smoke` at the
  root. It picks a free port, or the one of `SMOKE_PORT`. Outside the CI it runs Chromium alone,
  one test at a time; `CI=true pnpm run test:smoke` runs WebKit too, as the CI does, once
  `pnpm exec playwright install webkit` has installed it.
- The Repository tools job installs only the packages of the root and of `tools`: the ESLint of
  `tools`, and the commitlint that its tests import from the root. The tests of `tools` run in
  the Frontend and CMS jobs, in the commit messages workflow, in the [live check](#live-check)
  workflow and, for the [audit check](#audit-check) and the [React lint rules](#react-lint-rules),
  in the Repository tools job.
- To reproduce a failing job, run its steps in the app's folder, or in `tools`.

The [commit messages workflow](../.github/workflows/commit-messages.yml) runs for every pull request
to `master`, and again when its title changes. Its job, Commit messages:

1. installs only the tools of the workspace root, without a pnpm cache:
   `pnpm install --frozen-lockfile --filter pedalboards`;
2. runs `pnpm test:commit-messages`;
3. runs commitlint on the commits of the pull request, then on its title, except for the pull
   requests of bots, such as Dependabot's `Bump x from 1 to 2`, whose commits pass as commits of
   a bot.

Dependabot opens its pull requests each week ([config](../.github/dependabot.yml)):

- one per ecosystem (npm, GitHub Actions) for the minor and patch updates, and one per major update;
- one for `eslint` and the `@eslint/*` packages, majors included, since the engine and its
  recommended config move together;
- one for the `@fortawesome/*` packages, majors included, since the core, the icons and the React
  component share their version.

### Live check

The [live check workflow](../.github/workflows/live-check.yml) checks the live site and its API
between two deploys, so that an outage of Cloudflare Pages, of the Worker route or of D1 does not
wait for a visitor. It runs every hour at minute 17, on demand (the Run workflow button of its
page in the Actions tab, or `gh workflow run live-check.yml`), and on the pull requests that change
it. Its job, Live check, needs no install:

1. runs `node --run test:live-check`;
2. runs `node --run check:live-site`, which requests each route of `CHECKS` in
   [`tools/live-check/constants.mjs`](../tools/live-check/constants.mjs) on
   [pedalboards.issoufi.fr](https://pedalboards.issoufi.fr), prints one line per route and fails
   when one of them does not answer as expected:

| Route | Expected answer |
| --- | --- |
| `/`, `/plugins`, `/plugin/abgate` | HTTP 200 and an HTML page with a `<title>` |
| `/api/plugins?page=1&pagesize=10` | HTTP 200 and JSON whose `data` is an array |
| `/api/plugins/count` | HTTP 200 and JSON whose `data` is a number above 0 |
| `/api/plugin/abgate` | HTTP 200 and JSON whose `data` is an object |
| `/api/plugin/does-not-exist` | HTTP 404 |

- A route that fails gets two more attempts, 5 seconds apart, as `curl --retry 2` would, so that
  an outage of a few seconds does not fail the run. Each attempt waits 15 seconds at most.
- GitHub emails a failed scheduled run to the last person who changed its `cron` line, the
  owner, unless the notification settings of that account turn off the emails of Actions.
- GitHub turns off the scheduled workflows of a public repository after 60 days without any
  activity in it. The Enable workflow button of its page in the Actions tab turns it back on.
- To check another route, add it to `CHECKS`; the tests of `tools/live-check` check that each
  route appears once and that its expectation is known.

### Audit check

The Repository tools job of the CI keeps the known vulnerabilities in the CMS, where #113 and
#128 left the last ones: a new dependency, or the optional peer of a test tool, that brings a
vulnerable package into another app fails the pull request.

1. `pnpm audit --json` writes the report of the whole lockfile, whatever the install, into
   `$RUNNER_TEMP/audit.json`. Its exit code is ignored: it is 1 as soon as there is an advisory,
   and also when the registry fails, which leaves the report empty.
2. `pnpm check:audit-paths <report>`
   ([`tools/audit-check`](../tools/audit-check/check-audit-paths.mjs)) reads each path of each
   advisory, such as `pedalboards-cms>vite>esbuild`, and prints a `FAIL` line for every path
   whose first step is not `pedalboards-cms`: another app, `tools`, or `.`, the root. It fails
   when there is one, and when the report is empty or unreadable.

To run it locally: `pnpm audit --json > audit.json`, then `pnpm check:audit-paths audit.json`
from the root. The CMS is the only project allowed in `ALLOWED_PROJECT` of
[`tools/audit-check/constants.mjs`](../tools/audit-check/constants.mjs).

### React lint rules

The frontend and the CMS lint their React code on ESLint 10 with the recommended presets of
`@eslint-react/eslint-plugin`, `eslint-plugin-jsx-a11y-x` and `eslint-plugin-react-hooks`
([decision 0023](decisions/0023-lint-react-with-eslint-react-on-eslint-10.md)). Both
`eslint.config.mjs` import the rest from [`tools/eslint-react`](../tools/eslint-react/index.mjs),
so that each check of `eslint-plugin-react`, which they used until ESLint 10, still runs:

- the rules of @eslint-react that replace one of its rules, raised to errors;
- `no-restricted-imports`, `no-restricted-properties` and `no-restricted-syntax` for what no rule
  of @eslint-react checks in JavaScript: an anonymous component exported by default, the APIs
  that React 19 removed, string refs, `isMounted`, a straight quote in a JSX text and a `render`
  method without `return`;
- `pedalboards/jsx-no-duplicate-props`, a local rule that reports a prop given twice.

`typescript` is a dev dependency of both apps only because @eslint-react declares it as a peer;
the code stays in JavaScript. It is `npm:@typescript/typescript6`, which only exists in 6.x, since
typescript-eslint accepts TypeScript below 6.1 only: Dependabot never proposes TypeScript 7 for
it. `pnpm test:eslint-react` runs the tests of these rules, which lint JSX snippets with them.

## Deployment

The site runs on Cloudflare at [pedalboards.issoufi.fr](https://pedalboards.issoufi.fr), on one
origin ([decision record](decisions/0005-cloudflare-pages-and-d1-worker.md)):

| Part | Host | Built from | Configuration |
| --- | --- | --- | --- |
| Frontend | Pages project `pedalboards` | the repository root, `pnpm --filter pedalboards-frontend build` | [`wrangler.jsonc`](../wrangler.jsonc) |
| API | Worker `pedalboards-api` on `pedalboards.issoufi.fr/api/*`, `admin.pedalboards.issoufi.fr/api/*` and the pages of the public pedalboards, `pedalboards.issoufi.fr/b/*`, D1 database `pedalboards`, R2 bucket `pedalboards-images` | `pedalboards-core-service`, `pnpm run deploy` | [`pedalboards-core-service/wrangler.jsonc`](../pedalboards-core-service/wrangler.jsonc) |
| Admin | Pages project `pedalboards-admin` on `admin.pedalboards.issoufi.fr`, which takes the session of the site | `pedalboards-cms`, `pnpm install --frozen-lockfile && pnpm run build` | [`pedalboards-cms/wrangler.jsonc`](../pedalboards-cms/wrangler.jsonc) |

- Cloudflare builds and deploys all three on each push to `master`, through its GitHub
  connection: Pages for the frontend and the admin, Workers Builds for the API. Nothing in
  GitHub holds a Cloudflare token.
- `pnpm run deploy` applies the D1 migrations that the remote database lacks, then deploys the
  Worker.
- `.env.production` sets `VITE_CORE_SERVICE` to `https://pedalboards.issoufi.fr` for every
  build. The production frontend calls `/api` on its own origin, and the Pages preview
  deployments, on `*.pages.dev`, call it across origins, which the CORS headers of the Worker
  allow. The Preview variables of the Pages settings did not reach the build.
- `.env.production` sets `VITE_BACKEND` to the admin, which only the account menu of the owner
  links, once the API tells the site that the member signed in is the owner. The admin routes of
  the API answer the owner signed in on the site only ([Online admin](#online-admin)).
- [`pedalboards-frontend/public/_headers`](../pedalboards-frontend/public/_headers) sets the
  headers that Pages sends with the site: `Strict-Transport-Security`, `X-Frame-Options`, a
  `Permissions-Policy`, a `Content-Security-Policy` that blocks what it does not allow and logs
  each violation in the console, and allows the script and the frame of Cloudflare Turnstile on
  the sign-in page, and a one-year `immutable` cache on `/assets/*`, whose file
  names hold a hash of their content. The Worker sends its own headers on `/api`: the CORS
  headers on the read routes, `X-Content-Type-Options: nosniff` everywhere, and
  `Cache-Control: public, max-age=60` on a successful read of the catalogue and on a plugin
  picture, `no-store` on everything else: errors, public boards, the account and admin routes.
- [`pedalboards-cms/public/_headers`](../pedalboards-cms/public/_headers) sets the same headers
  for the admin, with `X-Robots-Tag: noindex`, `X-Content-Type-Options: nosniff` and
  `Referrer-Policy: same-origin`. Its policy also allows the pictures of the public site and
  the `blob:` address of the picture chosen in the form, which its preview shows.
- `robots.txt` names [`sitemap.xml`](../pedalboards-frontend/public/sitemap.xml), which lists
  `/plugins` and the page of each plugin. Each page renders one canonical link on
  https://pedalboards.issoufi.fr with no query string, on a preview deployment too, so the
  filters and the pages of the list share one address for search engines.
- [`manifest.json`](../pedalboards-frontend/public/manifest.json) gives the installed app the
  page color of the dark theme, `#0C0C0E`, 192 and 512 px icons of the logo mark on that color,
  and a 512 px maskable one, which launchers crop to their own shape. The tab icon,
  `favicon.svg`, with `favicon.ico` at 16, 32 and 48 px for the browsers that read no SVG, and
  the 180 px home screen icon of iOS, `apple-touch-icon.png`, show the same mark. They are copies
  of the files of the [logo package](design/logo/README.md), and the tests of the frontend fail
  while an icon of `public/` differs from its file there. The one `theme-color` tag of
  [`index.html`](../pedalboards-frontend/index.html) gives the address bar of phone browsers the
  page color of the theme shown, so that the bar continues the page: `#0C0C0E` in the dark
  theme, `#F5F4F0` in the light one. `public/theme-init.js` sets it before the first paint and the
  theme button at each switch, from `THEME_COLOR` of `src/utils/theme/constants.js`; a test fails
  when a color leaves `--pb-bg` of its theme, or when the tag starts with another color than the
  manifest.
- Pages answers an unknown path with `index.html`, so deep links such as `/plugin/<id>` load the
  app, which shows its missing page, marked `noindex`, for a path it has no route for and for a
  plugin id that the API answers with a 404. The exception is `/assets/`:
  [`pedalboards-frontend/public/assets/404.html`](../pedalboards-frontend/public/assets/404.html)
  answers a missing file there with a 404. A tab opened before a deploy asks for chunks that the
  new build no longer has: when one fails to load, the app reloads the page once, to get the new
  build, and shows its error if the chunk fails again within a minute.

## Online admin

[Decision record 0014](decisions/0014-put-the-admin-online.md) put the admin online, behind
Cloudflare Access. Since [decision record 0017](decisions/0017-member-accounts-and-plugin-authors.md)
([#297](https://github.com/AIssoufi/pedalboards/issues/297)), the owner signs in on the site, whose
session the admin shares, and the admin routes of the API check the `owner` role. The owner applies
these settings in the Cloudflare dashboard: the repository holds no Cloudflare token, no email
address and no secret.

### Cloudflare settings

1. **Pictures bucket.** R2 must first be enabled on the account, once: in Storage & databases,
   R2 Object Storage, click Add R2 subscription to my account. Nothing is due while the usage
   stays within the free monthly limits: 10 GB stored, 1 million writes and 10 million reads.
   Until then, wrangler answers `Please enable R2 through the Cloudflare Dashboard. [code: 10042]`.

   Then, in R2, create the bucket `pedalboards-images`, location Automatic. In its settings, add a
   lifecycle rule `Deleted pictures`: prefix `deleted/`, delete the objects 7 days after their
   upload. With wrangler, from any folder of the repository, both steps are:

   ```bash
   pnpm --filter pedalboards-core-service exec wrangler r2 bucket create pedalboards-images
   pnpm --filter pedalboards-core-service exec wrangler r2 bucket lifecycle add pedalboards-images deleted-pictures deleted/ --expire-days 7
   ```

2. **Pages project of the admin.** In Workers & Pages, create a Pages project from the GitHub
   repository, with these build settings:
   - project name `pedalboards-admin`, production branch `master`;
   - framework preset None, root directory `pedalboards-cms`. Pages then reads
     [`pedalboards-cms/wrangler.jsonc`](../pedalboards-cms/wrangler.jsonc), whose output folder
     is `build`, rather than the `wrangler.jsonc` of the site at the repository root;
   - build command `pnpm install --frozen-lockfile && pnpm run build`: the lockfile sits at the
     repository root, above the root directory, so the build installs the workspace itself;
   - no build variable: once Pages has found the Wrangler file, it ignores those of the dashboard
     (its log prints `Build environment variables: (none found)`). It takes the Node.js version
     from `pedalboards-cms/.nvmrc`, a link to the `.nvmrc` of the root. Without it, the first build
     ran on Node.js 22.

   The first deploy serves the admin on `pedalboards-admin.pages.dev`. Then add the custom domain
   `admin.pedalboards.issoufi.fr`, whose `/api/*` the Worker serves. The admin of `pages.dev` and
   of its previews finds no API there, and the session cookie of the site does not reach it: it
   opens no page.

To check the admin routes, ask for one without a session: the API answers `401`, and the
admin page loads, then leaves for the sign-in of the site.

```bash
curl -s https://pedalboards.issoufi.fr/api/admin/me
curl -sI https://admin.pedalboards.issoufi.fr/plugins | head -3
```

Then open https://admin.pedalboards.issoufi.fr and sign in on the site: the side bar shows your
name, or your email until you set one. Edit a plugin, save, and open its page on the site with the
On the site link: it shows the change.

### Undo a change

D1 Time Travel restores the whole database of the site to any minute of the last 7 days on the
free plan (30 on Workers Paid). The restore replaces it whole: every change made after that
minute is lost too, so restore only to undo a mistake, never to try the steps.

The commands run from any folder of the repository: `pnpm --filter pedalboards-core-service
exec` runs the wrangler of the API, which the root does not install. Sign in first:

```bash
pnpm --filter pedalboards-core-service exec wrangler login
```

1. Note the bookmark of the current state, to come back to it. This command and the next one
   only read, and change nothing:

   ```bash
   pnpm --filter pedalboards-core-service exec wrangler d1 time-travel info pedalboards
   ```

2. Find the time just before the mistake, in UTC, written as `YYYY-MM-DDTHH:MM:SSZ`: `date -u`
   gives the current one. Check that the database has a state at that time, in place of
   `<time before the mistake>`:

   ```bash
   pnpm --filter pedalboards-core-service exec wrangler d1 time-travel info pedalboards --timestamp=<time before the mistake>
   ```

3. Restore the database to that time:

   ```bash
   pnpm --filter pedalboards-core-service exec wrangler d1 time-travel restore pedalboards --timestamp=<time before the mistake>
   ```

4. Bring back the picture of each plugin deleted since then. The admin moves the picture of a
   deleted plugin to `deleted/<id>` in the bucket, where it stays 7 days. Give the copy the type
   of the picture (`image/png`, `image/jpeg`, `image/gif` or `image/webp`), which the API serves
   it with:

   ```bash
   pnpm --filter pedalboards-core-service exec wrangler r2 object get pedalboards-images/deleted/<id> --file picture --remote
   pnpm --filter pedalboards-core-service exec wrangler r2 object put pedalboards-images/plugins/<id> --file picture --content-type image/png --remote
   ```

   `--file picture` writes and reads the file `picture` in `pedalboards-core-service`. A picture
   uploaded with its resized copies (decision
   [0021](decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)) has them in
   `deleted/<id>/copies/200` and `deleted/<id>/copies/400`: bring each one back the same way, to
   `plugins/<id>/copies/<slot>`, with `--content-type image/webp`. Without them, the cards show a
   broken picture: either bring them back, or upload the picture again in the admin, which makes
   new copies.
5. To cancel the restore, go back to the bookmark of step 1:

   ```bash
   pnpm --filter pedalboards-core-service exec wrangler d1 time-travel restore pedalboards --bookmark=<the bookmark of step 1>
   ```

## Member accounts

[Decision record 0017](decisions/0017-member-accounts-and-plugin-authors.md) lets members sign in
with GitHub, Google or a link by email. The owner creates the applications and the keys below, and
sets the secrets of the Worker on their own machine: the repository holds no secret and no email
address. Until `BETTER_AUTH_SECRET` is set, the sign-in answers `503` and nothing else changes.
Apply steps 1 to 5 before the sign-in screen goes live
([#293](https://github.com/AIssoufi/pedalboards/issues/293)).

### Sign-in settings

1. **GitHub.** In GitHub, Settings, Developer settings, OAuth Apps, click New OAuth App:
   - application name `Pedalboards`, homepage URL `https://pedalboards.issoufi.fr`;
   - authorization callback URL `https://pedalboards.issoufi.fr/api/auth/callback/github`.

   Then generate a client secret, and keep the client ID and the secret for step 5.
2. **Google.** In the Google Cloud console, create a project `Pedalboards`, then open Google Auth
   Platform:
   - Branding: app name `Pedalboards`, your support email, the authorized domain `issoufi.fr`.
     Add the links of the privacy page and of the terms once they are online
     ([#290](https://github.com/AIssoufi/pedalboards/issues/290));
   - Audience: External, then Publish app. The sign-in asks for `openid`, `email` and `profile`
     only, which need no review by Google;
   - Clients: create a Web application client, with the authorized JavaScript origin
     `https://pedalboards.issoufi.fr` and the authorized redirect URI
     `https://pedalboards.issoufi.fr/api/auth/callback/google`.

   Keep its client ID and its secret for step 5.
3. **Resend.** Create an account on the free plan (100 emails a day, 3,000 a month). In Domains,
   add `pedalboards.issoufi.fr`, in the region closest to France when Resend offers one, then add
   the records that it lists to the DNS of `issoufi.fr` in Cloudflare, DNS only (grey cloud), and
   click Verify. They sit on their own names (`send.pedalboards` and
   `resend._domainkey.pedalboards`), apart from the record of the site. Then, in API Keys, create
   a key `Pedalboards Worker` with the Sending access to that domain only, and keep it for step 5.
4. **Turnstile.** In the Cloudflare dashboard, Turnstile, add a widget `Pedalboards sign-in`, on
   the hostname `pedalboards.issoufi.fr`, in the Invisible mode. Keep its secret key for step 5,
   and give the agent its site key: it is not a secret, the sign-in page of the site shows it.
   `VITE_TURNSTILE_SITE_KEY` of `pedalboards-frontend/.env.production` holds it.
5. **Secrets of the Worker.** From any folder of the repository, signed in with
   `pnpm --filter pedalboards-core-service exec wrangler login`, run each command below. Each
   asks for its value and shows nothing of it; the Worker takes it at once, without a deploy.

   ```bash
   openssl rand -base64 32
   pnpm --filter pedalboards-core-service exec wrangler secret put BETTER_AUTH_SECRET
   pnpm --filter pedalboards-core-service exec wrangler secret put GITHUB_CLIENT_ID
   pnpm --filter pedalboards-core-service exec wrangler secret put GITHUB_CLIENT_SECRET
   pnpm --filter pedalboards-core-service exec wrangler secret put GOOGLE_CLIENT_ID
   pnpm --filter pedalboards-core-service exec wrangler secret put GOOGLE_CLIENT_SECRET
   pnpm --filter pedalboards-core-service exec wrangler secret put RESEND_API_KEY
   pnpm --filter pedalboards-core-service exec wrangler secret put TURNSTILE_SECRET_KEY
   ```

   The first line writes a random secret for `BETTER_AUTH_SECRET`: paste it at its prompt, and
   keep it nowhere else. A new one signs every member out.

To check steps 1 to 5, ask for the session and for the address of each provider. The first answers
`null` (it answered `503` before step 5), and the two others a `url` at GitHub and at Google:

```bash
curl -s https://pedalboards.issoufi.fr/api/auth/get-session
curl -s -X POST https://pedalboards.issoufi.fr/api/auth/sign-in/social -H 'Content-Type: application/json' -H 'Origin: https://pedalboards.issoufi.fr' -d '{"provider":"github"}'
curl -s -X POST https://pedalboards.issoufi.fr/api/auth/sign-in/social -H 'Content-Type: application/json' -H 'Origin: https://pedalboards.issoufi.fr' -d '{"provider":"google"}'
```

### The owner role

Once the sign-in screen is live, sign in on the site once, with the method of your choice. Then
give your own account the `owner` role, in place of `<your address>`:

```bash
pnpm --filter pedalboards-core-service exec wrangler d1 execute pedalboards --remote --command "UPDATE users SET role = 'owner' WHERE email = '<your address>'"
pnpm --filter pedalboards-core-service exec wrangler d1 execute pedalboards --remote --command "SELECT name, role FROM users WHERE role = 'owner'"
```

The second command lists the owners: your name only. No page of the site or of the admin can give
this role.

### Reports of public boards and plugins

Every public board has a "Report this board" link
([#330](https://github.com/AIssoufi/pedalboards/issues/330)), and every plugin page a "Report this
plugin" link ([#346](https://github.com/AIssoufi/pedalboards/issues/346)). Each opens an email to
`contact@issoufi.fr` with the subject "Report: " and the name of the board or the plugin, the
address of its page and the line "Why should it be removed?". No queue keeps the reports.

Answer every report, whatever you decide, and say what you did and why: the EU Digital Services Act
asks it of a host (articles 16 and 17). To take a board down, open its page while signed in as the
owner and use "Hide this board", under the description, where visitors see the report link
([#334](https://github.com/AIssoufi/pedalboards/issues/334)). It answers `404` to everyone else, and
its author gets an email with your reason and the address to appeal. "Show it again" on the same
page undoes it and tells the author. The Hidden boards page of the admin lists every board you hid,
with its reason, and opens each one on the site
([#349](https://github.com/AIssoufi/pedalboards/issues/349)), so that none stays hidden by
oversight. To take a plugin down, delete it from the Plugins page of the admin.

### Leaving Cloudflare Access

The admin signs in through the site since
[#297](https://github.com/AIssoufi/pedalboards/issues/297). Once the owner's account had the
`owner` role (above), the two Access applications of the admin were deleted on 6 December 2026, in
Zero Trust, Access, Applications: `Pedalboards admin`, which also covered
`pedalboards.issoufi.fr/api/admin` and the `pages.dev` addresses of the admin, and
`Pedalboards admin icon`. An admin page without a session now shows the sign-in of the site, and
an admin route of the API answers `401`:

```bash
curl -sI https://admin.pedalboards.issoufi.fr/plugins | head -3
```
