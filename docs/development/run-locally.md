# Run the apps locally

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
  admin routes send no CORS header. The [README](../../pedalboards-core-service/README.md) of the API
  describes both.
- The migrations, in `pedalboards-core-service/migrations`, create the `plugins` table and fill it
  with the records of `data/plugins.json`. After a change to that file, run
  `pnpm db:seed:generate` in `pedalboards-core-service` to write the seed migration again, and
  `pnpm generate:sitemap` in `pedalboards-frontend` to write the sitemap again: the tests of the
  frontend fail while it disagrees with that file.

## pnpm workspace

- The three apps and `tools` form a pnpm workspace ([`pnpm-workspace.yaml`](../../pnpm-workspace.yaml))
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
| `pnpm test:commit-messages` | Runs the tests of the [commit message](commit-messages.md) tools     |
| `pnpm test:dev-server-check`| Runs the tests of the helpers of the dev server check              |
| `pnpm test:live-check`      | Runs the tests of the [live check](live-check.md)                    |
| `pnpm test:audit-check`     | Runs the tests of the [audit check](dependencies.md#audit-check)                  |
| `pnpm test:eslint-react`    | Runs the tests of the [React lint rules](react-lint-rules.md)        |
| `pnpm build`                | Builds the frontend and the CMS                                    |
| `pnpm lint`                 | Lints the frontend, the CMS, the API and `tools`, failing on any warning |
| `pnpm check:dev-server`     | Checks that the dev servers of the frontend and the CMS start and serve them |
| `pnpm check:live-site`      | Checks that the live site and its API answer, as the [live check](live-check.md) does |
| `pnpm check:audit-paths <report>` | Fails when the report of `pnpm audit --json` reaches a vulnerable package through another project than the CMS, as the [audit check](dependencies.md#audit-check) does |

- `pnpm start` keeps the other processes running when one of them stops (`--no-bail`), as
  `concurrently` did.
- `pnpm-workspace.yaml` runs no install script of the dependencies (`allowBuilds`), since none is
  needed. `unrs-resolver`, the resolver of `eslint-plugin-import-x`, is listed there too: its
  script only downloads a binary that its platform package already installs.

## Node.js version

- The three apps install, test and build on the Node.js LTS that [`.nvmrc`](../../.nvmrc) pins, and the
  `engines` field of every `package.json` requires it. A new LTS is adopted on purpose
  ([decision record](../decisions/0011-node-26-lts.md)).
- The frontend and the CMS run on Vite and Vitest
  ([decision records](../decisions/0006-vite-and-vitest.md) and
  [0015](../decisions/0015-the-admin-on-vite-and-react-19.md)), so their development servers start
  on this version, and the CI checks them.
