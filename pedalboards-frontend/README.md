# Pedalboards frontend

The web app that visitors use to browse the plugins, built with React, Redux and Sass on
[Vite](https://vite.dev), and tested with [Vitest](https://vitest.dev) and
[Testing Library](https://testing-library.com/docs/react-testing-library/intro).

## Scripts

Run them in this folder, or from the root with `pnpm --filter pedalboards-frontend <script>`:

| Script                  | What it does                                                             |
|-------------------------|--------------------------------------------------------------------------|
| `pnpm dev`              | Serves the app on [http://localhost:3001](http://localhost:3001), with hot reload |
| `pnpm build`            | Builds the app into `build/`, the folder that Cloudflare Pages publishes |
| `pnpm preview`          | Serves the content of `build/` to try the production build               |
| `pnpm test`             | Runs the tests once, in jsdom; `pnpm vitest` runs them in watch mode     |
| `pnpm lint`             | Lints the app with ESLint, and fails on any warning                      |
| `pnpm check:dev-server` | Starts the dev server on a free port and checks that it serves the app   |
| `pnpm check:bundle`     | Fails when the scripts of `build/` hold development-only code, its stylesheets a `data:` URL, or its `_headers` lacks a required header; run `pnpm build` first |
| `pnpm test:smoke`       | Serves `build/` and opens it with Playwright in Chromium and WebKit, 390 px wide, with the API answered from `smoke/fixtures` and the headers of `_headers` on its pages; fails on a sideways scroll or a console error, such as a violation of the Content Security Policy. Run `pnpm build` first |
| `pnpm report:bundle`    | Builds the app and writes `bundle-report.html`, the share of each package and module in its scripts |
| `pnpm generate:sitemap` | Writes `public/sitemap.xml` from `data/plugins.json` of the core service |
| `pnpm generate:icons`   | Writes the install icons `public/icon-192.png` and `public/icon-512.png`, the iOS home screen icon `public/apple-touch-icon.png` and the tab icon `public/favicon.ico`, drawn by `scripts/icons.mjs` and encoded by `scripts/png.mjs` and `scripts/ico.mjs` |

- `pnpm dev` fails when port 3001 is taken, rather than moving to 3002, the port of the CMS.
- `pnpm dev` sends the requests of `/api` on its own origin, those of the account, to the local
  API on port 8080, as the site sends them to the Worker in production. The local API has no
  sign-in routes: the header offers to sign in, and the sign-in page says that signing in is not
  available.
- `pnpm report:bundle` measures the minified scripts through source maps
  ([rollup-plugin-visualizer](https://github.com/btd/rollup-plugin-visualizer)), so it also writes
  `.map` files into `build/`: run `pnpm build` again before publishing that folder. The report
  gives no gzip size.
- The store checks in development and in the tests only that the state is never mutated and
  holds only serializable values (Redux Toolkit): the production build leaves these checks out,
  and `pnpm check:bundle` fails when they ship.
- `pnpm test:smoke` needs the browsers of Playwright, installed once with
  `pnpm exec playwright install chromium webkit`. It serves the build on a free port, or the one
  of `SMOKE_PORT`, and leaves the traces of its failed tests in `test-results/`. A new call of the
  API on the pages it opens needs its answer in `smoke/fixture-api.mjs`, or the test fails with
  a 501 ([decision 0019](../docs/decisions/0019-a-smoke-test-in-real-browsers.md)).
- The CI runs `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm check:bundle`,
  `pnpm check:dev-server` and, in a job of its own, `pnpm test:smoke`.

## Environment variables

Vite reads them from the `.env.<mode>` file of this folder: `.env.development` for `pnpm dev`,
`.env.production` for `pnpm build` and `.env.test` for `pnpm test`. A variable set in the shell
takes precedence over the file. The Pages build did not get the Preview variables of the Pages
settings, so `.env.production` holds the values of every Pages deployment.

| Variable            | What it holds                        | Development             |
|---------------------|--------------------------------------|-------------------------|
| `VITE_CORE_SERVICE` | Address of the API, empty for the origin of the site | `http://localhost:8080` |
| `VITE_BACKEND`      | Address of the CMS, which the account menu and the account settings open (the admin and its review queue for the owner, the author space for a member or an author), and whose pages the sign-in page goes back to; empty to leave those links out | `http://localhost:3002` |
| `VITE_TURNSTILE_SITE_KEY` | Public key of the Turnstile check of the sign-in page; empty to run none | `1x00000000000000000000BB`, a test key that always passes |

- The code reads them with `Env.get('core_service')`, `Env.get('backend')` and
  `Env.get('turnstile_site_key')`
  ([`src/utils/env/index.js`](src/utils/env/index.js)).
- Vite writes every `VITE_` variable into the bundle that visitors download: never give one a
  secret.
