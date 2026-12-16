# Evolution

The tools and the architecture of the project over time, oldest first. Each step links the
decision record that explains it.

The figures of the eras before pnpm are counted from the files of the commit named in each table:
the `package.json` and npm lockfiles, the test files, and `npm audit --package-lock-only` run on
2026-10-20 on every era with the same advisory database. The advisories are the distinct GitHub
advisories of the four npm lockfiles. No build or test time is given for these eras: their apps
do not install on the Node.js versions in use today (`node-sass` 4 has no build for them), and
nothing recorded a time when they ran.

## 2018: three apps on Create React App 2, Express and MongoDB

The project starts on 2018-11-05 as one React app, split on 2018-11-20 into three folders:
- `pedalboards-frontend` and `pedalboards-cms`: Create React App 2.1.1, React 16.6,
  React Router 4, styles in Sass compiled by `node-sass` 4;
- `pedalboards-core-service`: a REST API on Express 4 and the MongoDB driver 3, run with
  `nodemon` in development;
- the root `package.json` installs and starts the three apps with `concurrently`.

Each folder holds both an npm and a Yarn lockfile. In December 2018, Dockerfiles based on
`node:11.0.0` package each app, and the API moves from a local MongoDB to a hosted one. The apps
are deployed on Heroku, and nothing tests or builds them automatically.

| Figure | End of the era (`3a002239`, 2018-12-17) |
| --- | --- |
| Direct dependencies (root + frontend + CMS + core service) | 30 (1 + 11 + 11 + 7) |
| Lockfiles | 4 npm files of 39,271 lines, and 4 Yarn files of 20,887 lines |
| Packages in the npm lockfiles | 4,660 |
| Tests (frontend + CMS) | 9 (7 + 2), one per test file |
| Audit advisories, critical / high / moderate / low | 31 / 121 / 77 / 24 |
| CI | none |

## 2019: Redux in the frontend, then a pause

In June 2019, the frontend moves to React 16.8 and manages its state with Redux (`react-redux`,
`redux-thunk`, `reselect`) and higher-order components from `recompose`, its components are
regrouped into `components/` and `pages/`, and both React apps add the Airbnb ESLint config. The
Yarn lockfiles are deleted, so npm alone installs the apps. In December 2019, Dependabot bumps
`lodash` and `mixin-deep`, and the repository then gets no commit until October 2026.

| Figure | Before (`3a002239`, 2018-12-17) | After (`7e3f5272`, 2019-12-28) |
| --- | --- | --- |
| Direct dependencies | 30 | 45 (1 + 22 + 15 + 7) |
| Lockfiles | 8 files (4 npm, 4 Yarn), 60,158 lines | 4 npm files, 42,482 lines |
| Packages in the npm lockfiles | 4,660 | 5,031 |
| Tests (frontend + CMS) | 9 (7 + 2) | 9 (7 + 2) |
| Audit advisories, critical / high / moderate / low | 31 / 121 / 77 / 24 | 30 / 120 / 75 / 25 |

The next step came because, in 2026, the apps no longer installed on the current Node.js LTS, and
no CI would have said so.

## 2026: a CI on Node.js 24, with Dart Sass

The frontend and the CMS compile their styles with Dart Sass in place of `node-sass`, and a GitHub
Actions workflow installs, tests and builds the three apps on Node.js 24 for every pull request.
On the same day, the core service stops holding its database URL in its `start` script: it reads
it from the environment, documented in `.env.example`
([#23](https://github.com/AIssoufi/pedalboards/pull/23)).

| Figure | Before (`7e3f5272`) | After (`638b73b6`) |
| --- | --- | --- |
| `npm ci` of the frontend and the CMS on Node.js 24 | fails | passes |
| Checks on a pull request | none | 3 CI jobs |
| Tests run on a pull request | 0 | 9 (7 + 2), plus a start check of the core service |
| CI run, whole workflow | none | 39 s |
| Lockfiles | 4 npm files, 42,482 lines | 4 npm files, 41,965 lines |
| Packages in the npm lockfiles | 5,031 | 4,981 |
| Compiled CSS of the frontend and the CMS | reference | byte-identical |
| Audit advisories, critical / high / moderate / low | 30 / 120 / 75 / 25 | 30 / 118 / 73 / 25 |

Decisions:
- [0003. Compile the styles with Dart Sass in place of node-sass](decisions/0003-dart-sass-in-place-of-node-sass.md)
- [0004. Install, test and build the three apps in a GitHub Actions CI](decisions/0004-github-actions-ci.md)

## Since 2026: pnpm workspace on Node.js 24

The three apps (frontend, CMS, core service) share one pnpm workspace and one lockfile, on the
Node.js version of `.nvmrc`. Before, each app had its own npm lockfile, and the root scripts ran
npm in every folder through `concurrently`.

| Figure | Before (npm) | After (pnpm) |
| --- | --- | --- |
| Lockfiles | 4 files, 41,965 lines | 1 file, 14,794 lines |
| Packages installed | 4,629 (82 + 389 + 2,159 + 1,999) | 1,603 |
| Install after deleting `node_modules` | 12.59 s | 1.43 s |
| Tests (frontend + CMS), all passing | 9 (7 + 2) | 9 (7 + 2) |
| Test run, frontend / CMS | 1.84 s / 1.62 s | 1.22 s / 0.94 s |
| Build, frontend / CMS | 6.27 s / 5.00 s | 5.11 s / 3.54 s |
| Frontend JS, raw / gzipped | 367,596 B / 113,856 B | 367,706 B / 113,913 B |
| Frontend CSS, raw / gzipped | 23,322 B / 3,741 B | 23,334 B / 3,738 B |
| CMS JS, raw / gzipped | 259,258 B / 77,877 B | 259,258 B / 77,878 B |
| CMS CSS, raw / gzipped | 19,887 B / 3,067 B | 19,899 B / 3,063 B |
| Direct dependencies | 45 | 45 |
| Audit advisories, critical / high / moderate / low | 30 / 118 / 73 / 25 | 26 / 102 / 69 / 24 |
| CI run | 35 s | 35 s |
| CI install step, frontend / CMS / core service | 11 s / 8 s / 5 s | 3 s / 3 s / 3 s |

Decision: [0001. Move to pnpm workspaces and pin Node.js 24](decisions/0001-pnpm-workspaces-and-node-24.md)

## Since 2026: checked commit messages

Every commit follows Conventional Commits and names its ticket in a `Refs: PEDAL-<number>`
trailer: commitlint checks it in a `commit-msg` hook of husky and in the CI of each pull request,
which checks its title too, and a `prepare-commit-msg` hook adds the trailer on a ticket branch.
Before, the convention was a habit that nothing checked.

| Figure | Before | After |
| --- | --- | --- |
| Packages installed | 1,603 | 1,669 |
| Direct dependencies | 45 | 50 |
| Install after deleting `node_modules` | 1.93 s | 2.18 s |
| Empty commit (`git commit --allow-empty`) | 0.02 s | 0.35 s |
| Audit advisories, critical / high / moderate / low | 28 / 112 / 72 / 25 | 28 / 112 / 72 / 25 |
| Tests of the commit message tools | none | 115, all passing |
| CI workflow run | 35 s | 34 s |
| Commit messages workflow run, next to the CI workflow | none | 22 s |

Decision: [0002. Check the commit messages with commitlint and husky](decisions/0002-commit-message-checks.md)

## Since 2026: deployed on Cloudflare, with a read-only API on D1

The site moves from its Heroku apps, which answer `404`, to `pedalboards.issoufi.fr`. Its three
parts are hosted as follows:
- **the frontend**: a Cloudflare Pages project;
- **the API**: a Worker on the `/api/*` paths of the same domain, running the read routes of the
  core service on Express 5, on a D1 database seeded from `plugins.json`;
- **the CMS**: not deployed. Its write routes run in a local API only, on a local D1 and an R2
  bucket that wrangler simulates
  ([#53](https://github.com/AIssoufi/pedalboards/issues/53)).

The MongoDB service is gone. The core service now tests its routes with Vitest in the Workers
runtime, against a local D1, and the CI checks that the deployed bundle holds no write route.

| Figure | Before (`04e4ed89`) | After |
| --- | --- | --- |
| Live site | none | `pedalboards.issoufi.fr` |
| Core service tests, all passing | 22 | 81 |
| Core service test run, median of 3 | 0.24 s | 1.77 s |
| Core service direct dependencies | 5 + 3 dev | 1 + 3 dev |
| Core service packages, production / all | 90 / 372 | 73 / 341 |
| Production advisories of the core service | 30 | 0 |
| Audit advisories of the workspace, critical / high / moderate / low | 28 / 112 / 72 / 25 | 27 / 103 / 69 / 24 |
| Install after deleting `node_modules` | 1.93 s | 1.95 s |
| Worker bundle, raw / gzipped | none | 1,167.60 KiB / 300.29 KiB |

Decision: [0005. Deploy the frontend on Cloudflare Pages and a read-only API Worker on D1](decisions/0005-cloudflare-pages-and-d1-worker.md)

## Since 2026: the frontend on Vite and Vitest

The frontend leaves Create React App 2: Vite serves and builds it, and Vitest runs its tests in
jsdom. Its development server starts again on Node.js 24, and the CI checks that it serves the
app. The build no longer needs the OpenSSL flag, the `node-sass` alias or a `NODE_PATH`, and its
environment variables take the `VITE_` prefix. `.env.production` now names the address of the
API, so the Pages previews show the plugins. React moves from 16.8.6 to 16.14.0, which the Fast
Refresh of Vite needs, and `packageExtensions` in the pnpm workspace give `react-redux` and
`react-tippy` the React of the frontend, so that the bundle holds a single copy of React. The CMS
still runs on Create React App ([#45](https://github.com/AIssoufi/pedalboards/issues/45)).

| Figure | Before (`c80ae2c3`) | After |
| --- | --- | --- |
| Frontend development server on Node.js 24 | fails | starts, checked in the CI |
| Frontend build, median of 3 | 3.36 s | 0.48 s |
| Frontend JS that the page loads, raw / gzipped | 370,400 B / 114,750 B | 358,515 B / 113,003 B |
| Frontend CSS, raw / gzipped | 23,380 B / 3,743 B | 20,431 B / 3,244 B |
| Frontend tests, all passing | 182 (Jest 23) | 191 (Vitest 5) |
| Frontend test run, median of 3 | 1.31 s | 0.96 s |
| Frontend direct dependencies | 22 | 25 |
| Packages installed | 1,681 | 1,588 |
| Install after deleting `node_modules` | 2.02 s | 2.23 s |
| Frontend audit advisories, critical / high / moderate / low | 27 / 103 / 69 / 24 | 2 / 26 / 14 / 3 |
| Workspace audit advisories, critical / high / moderate / low | 27 / 103 / 69 / 24 | 27 / 103 / 69 / 24 |

The advisories of the workspace stay the same because the CMS still installs `react-scripts` 2,
which reaches all those that the frontend left. The 21 advisories of the core service stay too,
all through `pedalboards-core-service>vitest>jsdom@15.1.1`: pnpm still resolves the optional
`jsdom` peer of Vitest with the jsdom 15.1.1 that `react-scripts` 2 brings into the workspace, so
they go when the CMS leaves Create React App
([#45](https://github.com/AIssoufi/pedalboards/issues/45)).

Decision: [0006. Build and test the frontend with Vite and Vitest](decisions/0006-vite-and-vitest.md)

## Since 2026: the frontend on React 19

The frontend moves from React 16.14 to React 19, and starts with `createRoot` in place of
`ReactDOM.render`. `react-redux` moves to 9, still on Redux 4
([#36](https://github.com/AIssoufi/pedalboards/issues/36) brings Redux 5), and React Router to
5.3, which keeps the API of React Router 4 but drops the legacy context that React 19 removes
(React Router 7 is [#35](https://github.com/AIssoufi/pedalboards/issues/35)). The tests render
with Testing Library. Two dependencies that call APIs React 19 removes leave the frontend:
`react-tippy`, replaced by a `Tooltip` component of the project that also shows on focus, and
`recompose`. The unused `redux-devtools`, whose peer dependencies stop at React 16, leaves too.
`react-fontawesome` moves to 0.2.6, which no longer relies on `defaultProps`. The tests and the
browser console print no React warning.

| Figure | Before (`cf297411`) | After |
| --- | --- | --- |
| React warnings in a frontend test run | 26 | 0 |
| React warnings in the browser console, plugins, search and details at two widths | 30 | 0 |
| Frontend tests, all passing | 191 | 280 |
| Frontend test run, median of 3 | 0.9 s | 0.9 s |
| Frontend build, median of 3 | 0.3 s | 0.3 s |
| Frontend JS that the page loads, raw / gzipped | 358,515 B / 113,368 B | 392,322 B / 127,177 B |
| Frontend CSS, raw / gzipped | 20,431 B / 3,217 B | 8,125 B / 2,083 B |
| Frontend direct dependencies | 25 | 24 |
| Install after deleting `node_modules`, median of 3 | 1.8 s | 1.8 s |
| Frontend audit advisories, critical / high / moderate / low | 2 / 26 / 14 / 3 | 2 / 21 / 13 / 3 |
| Workspace audit advisories, critical / high / moderate / low | 27 / 103 / 69 / 24 | 27 / 99 / 69 / 24 |
| Lighthouse of `/plugins` in the built frontend, performance / accessibility / best practices / SEO | 75 / 83 / 100 / 91 | 70 / 83 / 100 / 91 |

The base and the branch were measured in turn on an Apple M3 (8 cores), with Node.js 24.22.0 and
pnpm 12.14.0, three runs each: `node_modules` deleted before each install, and the build output
before each build. The JavaScript grows with React DOM 19, although the tooltip alone made
it smaller (see [0007](decisions/0007-in-house-tooltip-and-loader.md)). The performance score
follows: the first contentful paint goes from 2.7 s to 2.9 s in each run, and the largest one,
a plugin screenshot loaded from a remote host, varies between runs (5.3 to 5.6 s before, 5.5 to
7.3 s after), so the three scores of the branch are 70, 73 and 65. Apart from the ESLint
configuration and plugins of its development dependencies, the frontend now reaches only the 6
advisories of `lodash`: those of `recompose`, `react-router-dom` 4, `react-redux` 7 and
`redux-devtools` are gone.

Decision: [0007. Replace react-tippy and recompose with in-house code](decisions/0007-in-house-tooltip-and-loader.md)

## Since 2026: the frontend linted with ESLint 9

The frontend moves from an unused `.eslintrc.js`, built on the airbnb and Create React App
presets, to a flat `eslint.config.mjs` on ESLint 9, made of the recommended presets of ESLint,
React, React Hooks, jsx-a11y and `eslint-plugin-import-x`. `pnpm lint` exits 0 and runs in the
CI before the tests, with `import-x/no-cycle` as an error: the plugin grid now imports its card
from its own module rather than from the `components` barrel. The fixes follow the React
Compiler rules of React Hooks 7: the search form reads its fields from the event rather than a
ref, and the details page sets no state synchronously in its effect. The CMS keeps no lint until
it leaves Create React App ([#45](https://github.com/AIssoufi/pedalboards/issues/45)), whose
preflight check refuses ESLint 9.

| Figure | Before (`ec26dfff`) | After |
| --- | --- | --- |
| Frontend lint problems, errors / warnings | 99 (95 / 4) | 0 |
| `import/no-cycle` errors | 2 | 0 |
| Frontend lint run, median of 3 | 0.9 s | 1.1 s |
| Frontend tests, all passing | 287 | 303 |
| Frontend direct dependencies | 24 | 27 |
| Install after deleting `node_modules`, median of 3 | 1.7 s | 3.4 s |
| Frontend audit advisories, critical / high / moderate / low | 2 / 21 / 13 / 3 | 0 / 3 / 3 / 0 |
| Workspace audit advisories, critical / high / moderate / low | 27 / 99 / 69 / 24 | 27 / 99 / 69 / 24 |

The base and the branch were measured in turn on an Apple M3 (8 cores), with Node.js 24.22.0 and
pnpm 12.14.0. The lint of the base is `eslint --ext .js,.jsx src` with the ESLint 5.6.0 that the
frontend reached through the hoisted dependencies of the CMS, since it had no ESLint of its own:
most of its problems were `react/require-default-props`, the Vitest globals unknown to its
config, and a parsing error that stopped it from reading one test file. The lint of the branch
is `pnpm lint`, over `src`, `scripts` and the configuration files. The install takes longer with
the ESLint 9 plugins and their resolver, but the frontend no longer reaches the advisories of
the ESLint 5 tree: the 6 left are those of `lodash`, which
[#36](https://github.com/AIssoufi/pedalboards/issues/36) removes. The workspace keeps the same
advisories, those of the CMS.

Decision: [0008. Lint the frontend with ESLint 9 and its recommended presets](decisions/0008-eslint-flat-config.md)

## Since 2026: the frontend on React Router 8

The frontend moves from `react-router-dom` 5.3, which kept the API of React Router 4 (route props
and `withRouter`), to `react-router` 8 in library mode: version 8 removes `react-router-dom`, and
`react-router` holds the browser router, with the DOM components in `react-router/dom`. The move
goes through React Router 7 in its own commit, as the upgrade guide of version 8 advises, and
that guide changes nothing else in the declarative mode that the app uses.

The routes give their element to `Routes`, and an unknown path goes to `/plugins` with
`Navigate`. The pages no longer receive route props: the details page reads its id with
`useParams`, and the plugins page reads and writes its query string with `useSearchParams`, so
the search parameters still drive the list. The page keeps the search of the URL shown in a ref,
which the debounced search field reads, so that a search never adds the same URL twice to the
history. The routes no longer take a `component`, so the prop type warning that the `connect`
object of react-redux caused in React Router 4 and 5 cannot come back. The app tests now open
deep links (`/plugin/:id`, `/plugins?brand=MDA&page=2`) and check the redirect of an unknown
path.

| Figure | Before (`b692eff2`) | After |
| --- | --- | --- |
| Frontend tests, all passing | 303 | 310 |
| Frontend test run, median of 3 | 1.2 s | 1.0 s |
| Frontend build, median of 3 | 0.3 s | 0.4 s |
| Frontend JS that the page loads, raw / gzipped | 382,043 B / 123,364 B | 399,366 B / 129,526 B |
| Frontend direct dependencies | 27 | 27 |
| Frontend audit advisories, critical / high / moderate / low | 0 / 3 / 3 / 0 | 0 / 3 / 3 / 0 |
| Workspace audit advisories, critical / high / moderate / low | 27 / 99 / 69 / 24 | 27 / 99 / 69 / 24 |

The base and the branch were measured in turn on an Apple M3 (8 cores), with Node.js 24.22.0 and
pnpm 12.14.0, three runs each, the build output deleted before each build. The sizes are those of
the built script, gzipped with `gzip -9`. React Router 8 adds 17.3 kB of JavaScript, 6.2 kB
gzipped, which [#60](https://github.com/AIssoufi/pedalboards/issues/60) follows with the rest
of the bundle. The advisories left in the frontend are those of `lodash`, which
[#36](https://github.com/AIssoufi/pedalboards/issues/36) removes.

## Since 2026: the frontend store on Redux Toolkit

The frontend moves its store from hand-written Redux 4 (action types, creators, thunks with
`redux-thunk`, `reselect` selectors and `redux-logger` in development) to a slice of Redux
Toolkit, read with the hooks of react-redux in place of `connect`. The request helper now
rejects a failed request instead of resolving it with `undefined`, the store keeps the error of
the last load, and both pages show an alert when the API fails. The search form shows the
filter of the URL and debounces its search once, with a hook in place of `lodash`. The loader
moves from the `withLoader` higher-order component into the grid and the details, and the props
are typed with JSDoc in place of `prop-types`, which React 19 no longer checks.

| Figure | Before (`f8e72b82`) | After |
| --- | --- | --- |
| Frontend tests, all passing | 310 | 418 |
| Frontend test run, median of 3 | 1.0 s | 1.1 s |
| Frontend build, median of 3 | 0.3 s | 0.3 s |
| Frontend JS that the page loads, raw / gzipped | 399,366 B / 130,200 B | 340,244 B / 109,544 B |
| Frontend direct dependencies | 27 | 22 |
| Install after deleting `node_modules`, median of 3 | 1.7 s | 1.8 s |
| Frontend audit advisories, critical / high / moderate / low | 0 / 3 / 3 / 0 | 0 / 0 / 0 / 0 |
| Workspace audit advisories, critical / high / moderate / low | 27 / 99 / 69 / 24 | 27 / 99 / 69 / 24 |

The base and the branch were measured in turn on an Apple M3 (8 cores), with Node.js 24.22.0 and
pnpm 12.14.0, three runs each, the build output deleted before each build, with
`measure-migration.mjs`, which gzips at the default level of Node.js. The script that the page
loads loses 59,122 B, 20,656 B gzipped: `lodash` and `redux-logger` leave it, and Redux Toolkit
brings `immer`. `prop-types` stays in it, as a dependency of `@fortawesome/react-fontawesome`.
The frontend has no audit advisory left, since those of `lodash` are gone; the workspace keeps
the same ones, those of the CMS. The tests count the frontend and its scripts.

Decision: [0009. Run the frontend store on Redux Toolkit, with hooks and no prop-types](decisions/0009-redux-toolkit-and-hooks.md)

## Since 2026: a lighter plugins page

The plugins page no longer downloads the details of a plugin: the details page loads them, their
helpers and their style in their own chunk with `React.lazy`, and shows the loader in their card
meanwhile, or its error message when that chunk fails to load. The cards give their screenshot
the width and height that the API sends, so that the browser reserves its place before it
arrives, and load the screenshots below the first row only once they near the viewport. The page
opens its connection to `api.moddevices.com`, the host of the screenshots, while its scripts
load. `pnpm report:bundle` writes the share of each package and module in the scripts, with
rollup-plugin-visualizer.

| Figure | Before (`f280804e`) | After |
| --- | --- | --- |
| Frontend JS that `/plugins` loads, raw / gzipped | 339,878 B / 109,394 B | 338,627 B / 109,264 B |
| Frontend JS of the details, that only `/plugin/:id` loads, raw / gzipped | in the main script | 2,116 B / 785 B |
| Frontend CSS that `/plugins` loads, raw / gzipped | 8,125 B / 2,083 B | 6,204 B / 1,779 B |
| Frontend tests, all passing | 418 | 448 |
| Frontend test run, median of 3 | 1.4 s | 1.4 s |
| Frontend build, median of 3 | 0.3 s | 0.3 s |
| Install after deleting `node_modules`, median of 3 | 1.4 s | 1.5 s |
| Workspace audit advisories, critical / high / moderate / low | 27 / 99 / 69 / 24 | 27 / 99 / 69 / 24 |
| Lighthouse of `/plugins` in the built frontend, performance / accessibility / best practices / SEO | 72 / 83 / 100 / 91 | 77 / 83 / 100 / 91 |
| Lighthouse performance of `/plugins`, each run | 67, 72, 72 | 77, 77, 77 |
| Largest contentful paint of `/plugins`, median of 3 | 5.7 s | 5.3 s |
| Cumulative layout shift of `/plugins`, median of 3 | 0.104 | 0 |
| Screenshots that `/plugins` loads on a phone | 10 | 9 |

The base and the branch were measured in turn on an Apple M3 (8 cores), with Node.js 24.22.0 and
pnpm 12.14.0, three runs each, `node_modules` deleted before each install and the build output
before each build, with `measure-migration.mjs`, which gzips at the default level of Node.js.
Lighthouse 12.8.2 emulates a phone of 412 by 823 pixels, with a simulated slow network. The
JavaScript that `/plugins` loads was already below the 113,368 B gzipped of the frontend before
React 19, since `lodash` and `redux-logger` left it with Redux Toolkit. The details leave it,
but Vite adds the helper that loads the style of their chunk, the cards gain the attributes of
their screenshot and the page an error boundary, so it shrinks by 130 B gzipped only. React DOM
is 63.4% of it, React Router 11.5% and Font Awesome 8.3%, by the bundle report; the code of the
app is 4.4%. The performance score comes from the screenshots, loaded from a remote host: the
largest contentful paint, the first screenshot, ranges from 5.7 to 7.0 s before and from 5.1 to
5.3 s after, and the screenshots no longer move the cards as they arrive. The rendered pages are
the same in pixels at 390, 768, 1280 and 1920 pixels wide.

## Since 2026: security headers and cached assets

Cloudflare Pages sends the headers of `pedalboards-frontend/public/_headers`, which Vite copies
to the build and `pnpm check:bundle` checks. Every page gets Strict-Transport-Security,
X-Frame-Options, a Permissions-Policy and a Content Security Policy that reports its violations
without blocking anything yet. The files of `assets/`, named after a hash of their content, are
cached for a year as immutable, so a repeat visit no longer asks the server whether they changed.

| Figure | Before (live site) | After (preview of the branch) |
| --- | --- | --- |
| Security headers of `/` | none of the four | the four, the policy as Report-Only |
| `Cache-Control` of `/assets/*` | `public, max-age=0, must-revalidate` | `public, max-age=31536000, immutable` |
| Requests for the JS and the CSS on a repeat visit | 2, each answered 304 (300 B) | 0, read from the browser cache |
| Bytes transferred for the JS and the CSS on a repeat visit | 600 B | 0 B |
| Policy violations on `/plugins`, a filtered `/plugins` and `/plugin/:id` | no policy | 0 |

Both sides serve the same build, with the same asset names, measured on 2026-10-23 with
`curl -sSI` and, for the repeat visits, with the Resource Timing of Chrome on a second load of
`/plugins`. The HTML keeps `max-age=0`, so a new deployment shows at once. The violations were
read with a `ReportingObserver`, which an image loaded from an origin outside the policy
triggers as expected.

## Since 2026: the core service off the jsdom of the CMS

pnpm links a missing optional peer dependency to a version that another project of the workspace
installs, so the Vitest and the `@cloudflare/vitest-plugin` of the core service took the `jsdom`
15.1.1 that `react-scripts` 2 brings into the CMS, with its advisories. The core service now
declares `jsdom` ^30.1.3 as a dev dependency, the version that the frontend already installs, so
that peer no longer depends on the other apps. The Worker never loads it: its bundle is the same
file, byte for byte.

| Figure | Before (`42f77b11`) | After |
| --- | --- | --- |
| `jsdom` of the core service's Vitest and `@cloudflare/vitest-plugin` | 15.1.1 | 30.1.3 |
| Audit paths outside the CMS | 47 | 0 |
| Core service audit advisories, critical / high / moderate / low | 2 / 8 / 9 / 0 | 0 / 0 / 0 / 0 |
| Workspace audit advisories, critical / high / moderate / low | 27 / 99 / 68 / 25 | 27 / 99 / 68 / 25 |
| Worker bundle `dist/index.js` | `343bae23` (SHA-1) | the same |

The paths are the distinct paths of `pnpm audit --json` that do not start at `pedalboards-cms`,
measured on 2026-10-27 with pnpm 12.14.0: 23 went through `pedalboards-core-service>vitest>jsdom`
and 24 through `@cloudflare/vitest-plugin>vitest`. The workspace keeps the same advisories, all
reached through the CMS, until it leaves Create React App
([#45](https://github.com/AIssoufi/pedalboards/issues/45)).

## Since 2026: the frontend on Font Awesome 7

The frontend moves `@fortawesome/fontawesome-svg-core` and `@fortawesome/free-solid-svg-icons`
from 1.2 and 5 to 7.3.1, and `@fortawesome/react-fontawesome` from 0.2.6 to 3.5.0, which supports
React 18 and 19 and no longer depends on `prop-types`. The header and the search import the
names of Font Awesome 6, `faTableList` and `faMagnifyingGlass`. Font Awesome 7 gives every
icon the fixed width of 1.25 em, which widened the pagination arrows from 16 to 40 pixels and
wrapped the admin link of the header: each icon sets `widthAuto` to keep the width of its symbol,
as before. The CSS of the icons comes from `@fortawesome/fontawesome-svg-core/styles.css` in the
stylesheet of the page instead of a `<style>` element added at load time, so the Content Security
Policy no longer allows `'unsafe-inline'` in `style-src`. Dependabot proposes the `@fortawesome`
packages in one pull request. The CMS keeps Font Awesome 5 until it leaves Create React App
([#45](https://github.com/AIssoufi/pedalboards/issues/45)), since `react-fontawesome` 3 needs
React 18.

Measured on 2026-10-28 with `measure-migration.mjs`, base and branch in turn, each build from
empty output and build caches. The JavaScript grows with the core of Font Awesome: its
`index.js` is 161,689 bytes in 7.3.1 against 77,628 in 1.2.19, before minification. The CSS
grows by the stylesheet of the icons, which the JavaScript added at load time before.

| Figure | Before (`65b8fd98`) | After |
| --- | --- | --- |
| Frontend JS, raw / gzipped | 342,448 / 110,714 B | 401,337 / 123,056 B |
| Frontend CSS, raw / gzipped | 8,321 / 2,420 B | 34,170 / 5,810 B |
| Frontend tests, all passing | 701 | 702 |
| Frontend build, median of 3 | 0.7 s | 0.6 s |
| Workspace audit advisories, critical / high / moderate / low | 27 / 99 / 69 / 25 | 27 / 99 / 69 / 25 |
| `<style>` elements in the page of `/plugins` | 1 | 0 |

## Since 2026: the frontend styles on Sass modules

The frontend loads its styles with `@use` and `@forward` in place of `@import`, which Dart Sass
deprecated and removes in version 3. `sass-migrator` 2.6.1 proposed the namespaces, then a review
by hand kept one entry point: `styles/_globals.scss` forwards `_colors.scss`, and each style file
that reads a color loads it under the `globals` namespace. `index.scss` reads no variable, so it
loads nothing. The tool stays Dart Sass, so this step has no decision record. The CMS keeps
`@import` until it leaves Create React App
([#45](https://github.com/AIssoufi/pedalboards/issues/45)).

Measured on 2026-10-31 with `CI=true pnpm run build`, base and branch in turn. Each of the 10
stylesheets that loaded `_globals.scss` printed two warnings, one for its own `@import` and one for
that of `_globals.scss`, and these warnings hid any new one. The built CSS does not change.

| Figure | Before (`a6cc7c10`) | After |
| --- | --- | --- |
| Sass deprecation warnings of the frontend build | 20 | 0 |
| `@import` rules in `pedalboards-frontend/src` | 11 | 0 |
| Built CSS, SHA-1 of `index` / `pedalboard-details` | `33aea44e` / `742cbac2` | the same |

## Since 2026: Node.js 26 LTS

The project moves from Node.js 24, in maintenance since 2026-10-20, to Node.js 26, whose first LTS
release is v26.13.0. `.nvmrc` pins it and `engines` requires it, and the workflows follow `.nvmrc`
without any change. No dependency or source file changes. The development server of the CMS still
fails, with the same `http_parser` error as on 24, until the CMS leaves Create React App
([#45](https://github.com/AIssoufi/pedalboards/issues/45)).

Measured on 2026-10-31 on an Apple M3 (8 cores), with pnpm 12.14.0, Node.js 24.22.0 on the base and
26.13.0 on the branch. The ranges of the three runs overlap or touch, so the times show no clear
gain or loss.

| Figure | Before (`dee9e109`, Node.js 24) | After (Node.js 26) |
| --- | --- | --- |
| Install after deleting `node_modules`, median of 3 | 1.7 s | 1.9 s |
| `pnpm build`, median of 3 | 2.7 s | 2.4 s |
| `pnpm test`, median of 3 | 8.5 s | 6.9 s |
| Tests of `pnpm test`, all passing | 1,400 | 1,400 |
| Frontend JS, raw / gzipped | 401,496 / 123,120 B | the same |
| Frontend CSS, raw / gzipped | 34,816 / 5,977 B | the same |
| Workspace audit advisories, critical / high / moderate / low | 27 / 100 / 69 / 25 | the same |

Decision: [0011. Adopt Node.js 26 LTS](decisions/0011-node-26-lts.md)

## Since 2026: the API and the tools linted with ESLint 9

`pnpm lint` now also covers `pedalboards-core-service` and `tools/`, with the presets of the
frontend and a check of the tabs of the API. `tools` becomes a workspace package to hold its
ESLint, which the preflight check of Create React App 2 refuses at the root. The first run found
three errors and no bug: two `Buffer` that the `worker` globals of ESLint do not list, and the
`next` argument that Express needs on `sendError`. A later pull request of
[#191](https://github.com/AIssoufi/pedalboards/issues/191) runs both lints in the CI.

Measured on 2026-11-01 on an Apple M3, with Node.js 26.13.0 and pnpm 12.14.0, the medians of 3
runs with the package store warm. The audit counts the advisories of the whole workspace.

| Figure | Before (`a5351c63`) | After |
| --- | --- | --- |
| Files read by `pnpm lint` | 114 | 174 |
| `pnpm lint`, median of 3 | 2.2 s | 5.0 s |
| Install after deleting `node_modules`, median of 3 | 1.9 s | 2.1 s |
| Direct dev dependencies of the core service | 4 | 8 |
| Workspace audit advisories, critical / high / moderate / low | 27 / 105 / 73 / 28 | the same |

Decision: [0012. Lint the API and the repository tools with ESLint 9](decisions/0012-lint-the-api-and-tools.md)

## Since 2026: design tokens, self-hosted fonts and a theme switch

The first step of the "studio dark" redesign
([#231](https://github.com/AIssoufi/pedalboards/issues/231)). The colors, the fonts, the radii and
the timing of both themes become CSS custom properties in `src/styles/tokens.css`, which replace
the Sass variables of `_colors.scss` and `_globals.scss`; every component reads them, so the
current screens wear the new look until the next tickets rebuild them. Inter, Space Grotesk and
JetBrains Mono come from `@fontsource-variable` packages that Vite bundles with the site. The site
is dark by default; the button of the header switches to light, and `public/theme-init.js` sets
the saved theme before the first paint.

Measured on 2026-12-04 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, from
`CI=true pnpm run build`. The sizes sum the files of `build/assets`, gzipped at level 9.

| Figure | Before (`bc021e4b`) | After |
| --- | --- | --- |
| Frontend JS, raw / gzipped | 404,826 / 123,763 B | 406,247 / 124,348 B |
| Frontend CSS, raw / gzipped | 35,139 / 6,021 B | 45,708 / 7,999 B |
| Font files in the build | none | 16 files, 352,696 B |
| Fonts a first visit of the plugins page and a plugin page downloads | none | 110,948 B |
| Script run before the first paint | none | `theme-init.js`, 764 B |
| Frontend direct dependencies | 23 (8 + 15 dev) | 26 (11 + 15 dev) |
| Tests of the frontend, all passing | 1,015 | 1,107 |
| Workspace audit advisories, critical / high / moderate / low | 30 / 118 / 78 / 32 | the same |

Decision: [0013. Self-host the fonts of the redesign and set the theme before the first paint](decisions/0013-self-hosted-fonts-and-theme.md)

## Since 2026: the admin on Vite and React 19

The CMS leaves Create React App 2 for the stack of the frontend: Vite 8, Vitest 5 with Testing
Library, React 19, React Router 8, Font Awesome 7 and ESLint 9
([#263](https://github.com/AIssoufi/pedalboards/issues/263), closing
[#45](https://github.com/AIssoufi/pedalboards/issues/45)). It imports the design tokens and the
theme button of the frontend, shares its fonts, favicon and `theme-init.js`, and wears the side bar
of its redesign; its pages move as they are, on the tokens, before the next tickets rebuild them.
Its dev server starts on Node.js 26 again, and the CI lints it and checks that server. The
workspace drops the settings that Create React App needed.

Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The sizes sum the files of the build, gzipped by
`gzip -c`.

| Figure | Before (`4500ca96`) | After |
| --- | --- | --- |
| CMS dev server on Node.js 26 | fails | starts, checked in the CI |
| CMS build, median of 3 | 4.45 s | 0.45 s |
| CMS JS, raw / gzipped | 265,615 / 79,841 B | 369,521 / 110,898 B |
| CMS CSS, raw / gzipped | 21,832 / 3,413 B | 44,318 / 7,408 B |
| Tests of the CMS, all passing | 300 (Jest 23) | 338 (Vitest 5) |
| CMS test run, median of 3 | 2.88 s | 1.20 s |
| CMS direct dependencies | 15 (11 + 4 dev) | 24 (10 + 14 dev) |
| Packages installed in the workspace | 1,809 | 555 |
| Install after deleting `node_modules`, median of 3 | 1.82 s | 1.03 s |
| Workspace audit advisories, critical / high / moderate / low | 30 / 122 / 79 / 32 | 1 / 3 / 2 / 0 |

Decision: [0015. Rebuild the admin on Vite and React 19, with the design of the site](decisions/0015-the-admin-on-vite-and-react-19.md)

## Since 2026: a data router in the admin

The plugin form of the admin is rebuilt to its mockup
([#265](https://github.com/AIssoufi/pedalboards/issues/265)): cards for the identity, the
description and the controls, a preview of the pedal, a field that takes a dropped picture, the
problems under their fields and a bar that saves. To ask before the owner leaves it with unsaved
changes, the admin moves from `<BrowserRouter>` to the data router of React Router 8, whose
`useBlocker` holds a navigation until a dialog answers. The old class form leaves, and Font
Awesome with it.

Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The sizes sum the files of the build, gzipped by
`gzip -c`.

| Figure | Before (`26df31ff`) | After |
| --- | --- | --- |
| Leaving a form with changes | silent | asks, through every link and Back |
| CMS build, median of 3 | 0.52 s | 0.48 s |
| CMS JS, raw / gzipped | 377,595 / 113,336 B | 362,314 / 113,000 B |
| CMS CSS, raw / gzipped | 49,035 / 8,528 B | 33,678 / 6,664 B |
| Tests of the CMS, all passing | 461 | 759 |
| CMS test run, median of 3 | 1.47 s | 1.79 s |
| CMS direct dependencies | 24 (10 + 14 dev) | 21 (7 + 14 dev) |

Decision: [0016. A data router in the admin, to guard unsaved changes](decisions/0016-data-router-in-the-admin.md)

## Since 2026: the admin routes behind Cloudflare Access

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

Decision: [0014. Put the admin online behind Cloudflare Access](decisions/0014-put-the-admin-online.md)

## Since 2026: the admin online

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

Decision: [0014. Put the admin online behind Cloudflare Access](decisions/0014-put-the-admin-online.md)

## Since 2026: member accounts on Better Auth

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

Decision: [0017. Member accounts, plugin authors and no audience measurement](decisions/0017-member-accounts-and-plugin-authors.md)

## Since 2026: link previews of the public pedalboards

A public pedalboard gets its own page, `/b/<slug>`
([#295](https://github.com/AIssoufi/pedalboards/issues/295)). Link previews are built by robots
that do not run scripts, so the Worker of the API takes a third route, `pedalboards.issoufi.fr/b/*`:
it reads the page of the site from Pages and writes the title and the Open Graph tags of the board
into it with `HTMLRewriter`. The API reads a public board by its slug for anyone, with the display
name of its author.

Measured on 2026-12-06 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, the
medians of 3 runs with the package store warm. The bundle is the `dist/index.js` of
`pnpm run build`, gzipped by `gzip -c`, and the test run the duration that Vitest prints.

| Figure | Before (`2ea37016`) | After |
| --- | --- | --- |
| Routes of the Worker in the zone | 2 | 3, with `pedalboards.issoufi.fr/b/*` |
| Public read routes of the API | 5 | 6, with `GET /api/boards/:slug` |
| Worker bundle, raw / gzipped | 3,183,742 / 665,021 B | 3,189,368 / 666,788 B |
| Tests of the core service, all passing | 724 | 793 |
| Core service test run, median of 3 | 15.32 s | 16.46 s |
| Core service direct dependencies | 11 (3 + 8 dev) | the same |

- The bundle grows by 0.2 %: `HTMLRewriter` is part of the Workers runtime, so the page adds only
  its own code.
- The test run grows by a second, the time of three new test files in the Workers runtime.

Decision: [0018. The Worker serves the pages of the public pedalboards, for their link previews](decisions/0018-link-previews-of-the-public-pedalboards.md)

## Since 2026: the admin signs in through the site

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

Decision: [0017. Member accounts, plugin authors and no audience measurement](decisions/0017-member-accounts-and-plugin-authors.md)

## Since 2026: Sass deprecations fail the build

Both apps load their styles with `@use` and `@forward` only: the site since its own step above,
and the admin since it left Create React App
([#263](https://github.com/AIssoufi/pedalboards/issues/263)), which removed its 8 `@import` rules
and the 24 Sass deprecation warnings of its build. Their Vite configurations now make fatal every
deprecation that the installed Sass reports
([#55](https://github.com/AIssoufi/pedalboards/issues/55)), so that a deprecated feature fails the
build, the dev server and the CI rather than printing a warning that the next ones would hide. An
update of Sass that deprecates a feature of the styles fails in its own pull request. The tool
stays Dart Sass, so this step has no decision record.

Measured on 2026-12-08 with `CI=true pnpm run build` in each app, base and branch in turn, and
`CI=true pnpm test` on the branch: the base runs the same tests, less the two new files.

| Figure | Before (`9a8d9187`) | After |
| --- | --- | --- |
| `@import` rules in `src`, site / admin | 0 / 0 | the same |
| Sass deprecation warnings of the build, site / admin | 0 / 0 | the same |
| A stylesheet with `@import`, a global built-in function or a division with `/` | builds, with a warning | fails the build |
| Built CSS, SHA-1 of `index` and `pedalboard-details` of the site, `index` of the admin | `48c53312` / `d4ce39c7` / `03865183` | the same |
| Tests of the site / the admin, all passing | 3,616 / 1,686 | 3,622 / 1,692 |

- Each app gains six tests in `vite.config.test.mjs`: Sass, given the options of the Vite
  configuration, compiles a stylesheet that loads a partial with `@use`, a plain one and an empty
  one, and refuses `@import`, a global built-in function and a division with `/`.

## Since 2026: a smoke test in real browsers

No test opened a page in a real browser
([#192](https://github.com/AIssoufi/pedalboards/issues/192)): the frontend and the CMS run their
tests in jsdom, which has no layout, and the dev server check reads HTTP answers only. A Smoke
test job of the CI now builds the frontend and opens it with Playwright in Chromium and WebKit,
390 px wide: the plugins page, a search, and the pages of three plugins. Each test fails on a
sideways scroll, a console error, an uncaught exception or a request to another site. Playwright
answers the API from fixture plugins and draws the pictures of their pedals, so the job needs
neither the live site nor the core service.

Measured on 2026-12-08 on the `ubuntu-latest` runners of GitHub: the three CI runs before this
step, two on `master` and one on a pull request, and three runs of the CI of its pull request
([#366](https://github.com/AIssoufi/pedalboards/pull/366)), the median of each three. A job lasts
from its start to its end; the workflow, from the start of its first job to the end of its last,
without the wait in the queue; its runner time is the sum of its jobs. The tests are counted by
`CI=true pnpm test` on `e365ed15`, the base of the branch, and on the branch.

| Figure | Before (`876eb2e5`) | After |
| --- | --- | --- |
| Tests run in a real browser | 0 | 10: 5 pages in Chromium and in WebKit |
| Jobs of the CI workflow | 4 | 5 |
| Smoke test job | none | 69 s: 32 s to install the browsers, 13 s of tests |
| Longest job, Core service | 75 s | 74 s |
| CI workflow, from its first job to its last | 75 s | 75 s |
| Runner time of the CI workflow | 182 s | 236 s |
| Frontend direct dependencies | 26 (11 + 15 dev) | 27 (11 + 16 dev) |
| Tests of the frontend, all passing | 3,624 | 3,694 |
| Workspace audit advisories, critical / high / moderate / low | 0 / 0 / 0 / 0 | the same |

- The workflow takes no longer: the Smoke test job runs beside the Core service job, and ended
  before it in each of the three runs. Each run adds the 69 s of the job to the runner time; the
  medians of the sums differ by 54 s only, since the other jobs vary by about 15 s from one run
  to the next. The ticket allowed 3 minutes.
- Installing the two browsers, with the system libraries of WebKit, takes half of the job.
- The 70 new tests of the frontend are the Vitest tests of the helpers of the smoke test: the
  fixture API, the sizes of the pictures and the measure of the sideways scroll.

Decision: [0019. A smoke test of the frontend build in Chromium and WebKit](decisions/0019-a-smoke-test-in-real-browsers.md)

## Since 2026: resized copies of the plugin screenshots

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

Decision: [0020. The Worker serves resized WebP copies of the seed screenshots](decisions/0020-resized-copies-of-the-screenshots.md)

## Since 2026: the admin makes the copies of the images it uploads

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

Decision: [0021. The admin makes the resized copies of the images it uploads, in the browser](decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)

## Since 2026: targeted checks on the server, full suites in the CI

The agents ran every script of the CI on the owner's server before each pull request, on 4 threads
that every session of the fleet shares, while the CI ran them all again on each push
([#434](https://github.com/AIssoufi/pedalboards/issues/434)). A session now runs on the server the
lint of the package it changed, the tests that its changed files reach, a smoke test it touches in
Chromium alone, and a build only when the change can break it; the CI runs everything, as before.
Outside the CI, Vitest runs 2 test files at once and Playwright one test, in Chromium alone. The
`vmThreads` pool of the frontend and the CMS gets a memory limit of 512 MB a worker, and the
Smoke test job keeps the browsers in the cache of GitHub Actions.

| Figure | Before (`48436f7d`) | After |
| --- | --- | --- |
| Vitest workers on the server, by default | 3 | 2 |
| Smoke test on the server: browsers / workers | Chromium and WebKit / 2 | Chromium / 1 |
| Tests of the frontend on the server, 2 workers: time / peak memory | 29.5 s / 2.32 GB | 27.8 s / 1.42 GB |
| The same in the `threads` / `forks` pool | 200 s / 187 s | not used |
| Tests of the frontend / the CMS in the CI, Vitest duration | 16.4 / 8.0 s | 19.1 / 7.6 s |
| Smoke test job: browsers ready | 36 s | 30 s from the cache, 51 s to fill it |
| Smoke test job | 76 s | 76 s from the cache, 110 s to fill it |
| CI workflow, from its first job to its last | 86 s | 85 s |
| Runner time of the CI workflow | 257 s | 279 s |
| Tests of the frontend / the CMS, all passing | 3,866 / 1,813 | 3,887 / 1,818 |
| Dependencies | none added | the same |

The times on the server come from one run of each setting on 2026-12-16, on the Intel N150 of the
server with Node.js 24.24.0, while other sessions ran their own commands. The times of the CI are
the medians of the six runs on `master` before this step and of the three runs of its pull request
([#435](https://github.com/AIssoufi/pedalboards/pull/435)), the first of them filling the cache of
the browsers; a job lasts from its start to its end, and the workflow from the start of its first
job to the end of its last.

- The CI takes as long as before: the Core service job, the longest, sets its pace, and each job
  varies by 10 to 20 s from one run to the next. The tests of the frontend took from 15 to 21 s
  before this step and from 17 to 22 s after, so the memory limit costs at most a few seconds in
  the CI, where the default left each worker a third of the 16 GB of the runner.
- The cache saves the download of the browsers, 6 to 9 s; the system libraries of WebKit, which it
  does not hold, still take 23 to 38 s. The run that fills the cache also saves it, 4 s.
- The smoke tests themselves run as before in the CI. Four of the six runs before this step came
  before the tests of the plugin cards ([#431](https://github.com/AIssoufi/pedalboards/pull/431))
  and ran 12 to 20 s of them; the two after took 17 and 20 s, and the three of this step 21 to
  26 s, which weighs on the Smoke test job after this step.

Decision: [0022. Targeted checks on the server, full suites in the CI](decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md)

## Since 2026: the React apps linted with @eslint-react, on ESLint 10

The four packages move to ESLint 10, since ESLint 9 gets no fix after its end of life of
2026-08-06. In the frontend and the CMS, `@eslint-react/eslint-plugin` replaces
`eslint-plugin-react` and `eslint-plugin-jsx-a11y-x` replaces `eslint-plugin-jsx-a11y`, whose last
releases refuse ESLint 10. The checks of `eslint-plugin-react` that @eslint-react leaves to
TypeScript, which does not check the apps, run as rules of the ESLint core and a local rule of
`tools/eslint-react`, which both apps import
([#98](https://github.com/AIssoufi/pedalboards/issues/98)).

| Figure | Before (`f56ef12f`) | After |
| --- | --- | --- |
| ESLint / `@eslint/js` | 9.39.5 / 9.39.5 | 10.17.0 / 10.0.1 |
| Rules of a React file of the frontend or the CMS | 135 | 183 |
| Problems the lint reported, before their fix in the same pull request | 0 | 6 |
| Files read by `pnpm lint` | 1,123 | 1,130 |
| `pnpm lint`, median of 3 | 16.1 s | 14.8 s |
| `pnpm run lint` of the frontend / the CMS, median of 3 | 9.0 / 6.0 s | 8.3 / 5.6 s |
| Install after deleting `node_modules`, median of 3 | 0.8 s | 0.7 s |
| Packages installed / listed in the lockfile | 585 / 737 | 507 / 658 |
| Workspace audit advisories | 0 | 0 |

Measured on 2026-12-16 on the Intel N150 of the server, with Node.js 24.24.0 and pnpm 12.14.0, base
and branch in turn, each install from the warm package store, while other sessions ran their own
commands.

- The lint takes 8% less time with 48 rules more on each React file. The install drops about a
  hundred packages, the polyfills of the ECMAScript built-ins that `eslint-plugin-react` and
  `eslint-plugin-jsx-a11y` pulled.
- The 6 problems came from the new rules: an initial value never read in the core service, a ref
  of a list named without `Ref`, and 4 keys built from the index of a list, kept with a comment
  that says why.
- The files read add the 7 modules and tests of `tools/eslint-react`.

Decision: [0023. Lint React with @eslint-react and jsx-a11y-x, on ESLint 10](decisions/0023-lint-react-with-eslint-react-on-eslint-10.md)
