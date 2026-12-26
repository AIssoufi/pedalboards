---
name: run-pedalboards
description: Installs, starts, checks and stops the three apps of Pedalboards (the catalogue, the admin panel and their API). Use before running, building, testing or taking a screenshot of Pedalboards, when a port is taken, and to reproduce a failing CI job.
---

# Run Pedalboards

Run the commands from the root of the repository, unless a line names a folder.

## 1. Install

Node.js 26 (`.nvmrc`) and pnpm 10 or later, which switches to the version that `package.json` pins.

```sh
pnpm install --frozen-lockfile
```

Nothing else to set: no Cloudflare account, no secret. The names below are for information.

| Variables | Where they come from |
| --- | --- |
| `VITE_CORE_SERVICE`, `VITE_BACKEND`, `VITE_TURNSTILE_SITE_KEY` | `pedalboards-frontend/.env.<mode>`, committed; the shell wins over the file |
| `VITE_CORE_SERVICE`, `VITE_FRONTEND` | `pedalboards-cms/.env.<mode>`, the same |
| `PUBLIC_ORIGIN`, `LOCAL_ROLE` | `vars` of `env.local` in `pedalboards-core-service/wrangler.jsonc`; `--var NAME:value` wins |
| `BETTER_AUTH_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY` | Secrets of the deployed Worker, which the owner sets; never needed locally |

## 2. Start the three apps

Run each command in the background, from the root.

**On the default ports**, when 8080, 3001 and 3002 are free:

```sh
pnpm start:core-service:local   # the API, http://localhost:8080
pnpm start:frontend             # the catalogue, http://localhost:3001
pnpm start:cms                  # the admin panel, http://localhost:3002
```

`pnpm start` starts three apps too, but with the deployed entry of the API, whose admin and account
routes answer `401` locally: the admin panel shows no data.

**On other ports**, for a worktree beside others. Pick three free ports, and give the same values
to each command, those of "Ready" and of section 6 included, since variables do not persist between
two calls of a shell. `LOGS` is an existing folder of yours, outside the repository:

```sh
API=18080 CATALOGUE=18081 ADMIN=18082 LOGS=/path/to/your/folder
VITE_CONFIG=../.claude/skills/run-pedalboards/vite-other-api.config.mjs

(cd pedalboards-core-service && exec pnpm start:local --port $API \
  --var PUBLIC_ORIGIN:http://localhost:$API) > "$LOGS/api.log" 2>&1 &
(cd pedalboards-frontend && API_ORIGIN=http://localhost:$API \
  VITE_CORE_SERVICE=http://localhost:$API VITE_BACKEND=http://localhost:$ADMIN \
  exec pnpm exec vite --configLoader native --config $VITE_CONFIG --port $CATALOGUE) \
  > "$LOGS/catalogue.log" 2>&1 &
(cd pedalboards-cms && API_ORIGIN=http://localhost:$API VITE_FRONTEND=http://localhost:$CATALOGUE \
  exec pnpm exec vite --configLoader native --config $VITE_CONFIG --port $ADMIN) \
  > "$LOGS/admin.log" 2>&1 &
```

`vite-other-api.config.mjs` takes the configuration of the app and changes its `/api` proxy only: the
address of the API, 8080 in the apps, and the `Origin` header, since the API accepts changes from
ports 3001 and 3002 only.

**Ready** when the three answer. The first start applies every migration, so the API comes last,
after several minutes on a busy machine:

```sh
curl -sf http://localhost:$API/api/plugins/count                       # "data":50
curl -sf "http://localhost:$ADMIN/api/plugins?page=1&pagesize=1"       # one plugin, through the admin
curl -sf -o /dev/null http://localhost:$CATALOGUE/plugins              # the catalogue
```

Then open `/plugins` on the catalogue and `/` on the admin panel: both list plugins. A plugin is at
`/plugin/<id>` on the catalogue and `/plugins/<id>/edit` on the admin panel, such as `abgate`.

## 3. Sign-in and test data

- **No sign-in locally**: the local API calls its admin and account routes as a fixed member, the
  owner by default. Add `--var LOCAL_ROLE:author` or `--var LOCAL_ROLE:member` to its command to
  open the admin panel as someone else. The sign-in page of the catalogue says that signing in
  is not available.
- **Data**: the migrations insert the 50 plugins of `pedalboards-core-service/data/plugins.json`
  into a D1 on disk, in `pedalboards-core-service/.wrangler` (ignored by git), with the pictures
  uploaded. It stays between two starts, and each worktree has its own.
- The emails of the local API go to its console. The large pictures of the pedals come from
  `api.moddevices.com`, so they need the network.

## 4. Check a change

Only what the change touches; the CI runs the rest on each push
(`docs/decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md`). `heavy.sh` is
`~/.claude/skills/verify-and-merge/scripts/heavy.sh`.

| When | Command |
| --- | --- |
| Always | `pnpm run lint` in the folder of the touched package |
| A file of an app | `pnpm vitest related --run <files>` in its folder (2 workers outside the CI) |
| A tool of `tools/` | its `pnpm test:<tool>` at the root |
| The routes or the screenshot copies of the API | `pnpm run check:screenshots` in `pedalboards-core-service` |
| A smoke test added or changed | in `pedalboards-frontend`: `heavy.sh pnpm run build`, then `heavy.sh pnpm exec playwright test <spec>` |
| A Vite or Wrangler configuration, a dependency, an import or an asset that only the build resolves | `heavy.sh pnpm run build`, then `pnpm run check:bundle` |

- `check:bundle` and `test:smoke` read the build: run them after `pnpm run build`.
- The smoke test answers the API from `smoke/fixtures`: a new API call of the pages it opens needs
  its answer in `smoke/fixture-api.mjs`. Locally it runs Chromium alone, with one worker, installed
  once with `pnpm exec playwright install chromium`; the CI adds WebKit.
- At the root, `pnpm test`, `pnpm lint`, `pnpm build` and `pnpm test:smoke` are full runs: leave
  them to the CI. `pnpm build` builds the frontend and the CMS only.

## 5. What the CI runs

To reproduce a failing job, run its steps in its folder, never the whole CI:

| Folder | Steps |
| --- | --- |
| `pedalboards-frontend` | `pnpm run lint`, `CI=true pnpm test`, `CI=true pnpm run build`, `pnpm run check:bundle`, `pnpm run check:dev-server`, `pnpm run test:smoke` (Chromium and WebKit) |
| `pedalboards-cms` | the same, without the smoke test |
| `pedalboards-core-service` | `pnpm run lint`, `pnpm run check:screenshots`, `pnpm test`, `pnpm run build`, `pnpm run check:bundle` |
| `tools` | `pnpm run lint` |
| the root | `pnpm test:commit-messages`, `pnpm test:dev-server-check`, `pnpm test:live-check`, `pnpm test:audit-check`, `pnpm test:eslint-react`, `pnpm test:eslint-providers`, then `pnpm audit --json > audit.json` and `pnpm check:audit-paths audit.json`, which fails when an advisory reaches a package through another project than `pedalboards-cms` |

## 6. Stop

Stop what you started, never by name alone: other sessions run the same tools. The two dev servers
stop by their port. The API does not: its port belongs to a child of Wrangler, which stays, so stop
the Wrangler of this worktree, from its root, and its children go with it.

```sh
for port in $CATALOGUE $ADMIN; do kill $(lsof -ti "tcp:$port" -sTCP:LISTEN); done
kill $(ps -Ao pid,command | grep -F "$(pwd -P)/" | grep -F 'wrangler@' | grep -v grep | awk '{print $1}')
```

Then `ps -Ao pid,command | grep -F "$(pwd -P)/node_modules" | grep -v grep` prints nothing after a
few seconds. Deleting `pedalboards-core-service/.wrangler`, once the API is stopped, gives a new
database at the next start.

## 7. Known failures

| Message or symptom | Cause and fix |
| --- | --- |
| `Port 3001 is already in use` (or 3002) | Another worktree holds it, and the dev servers never move to the next one: use other ports (section 2) |
| The admin panel shows errors and its `/api/admin` requests answer `401` | The API runs with `pnpm start`: start the local one, `start:core-service:local` |
| A change answers `403` from the local API | The page is on another port than 3001 or 3002, without `vite-other-api.config.mjs` |
| `Set API_ORIGIN to the address of the local API` | `vite-other-api.config.mjs` needs `API_ORIGIN` |
| The catalogue logs a `404` on `/api/auth/get-session` | Expected: the local API has no sign-in routes |
| `http proxy error` with `ECONNREFUSED` in the log of an app | The API is not ready yet, or stopped |
| The API warns that `ADMIN_ORIGIN`, `COOKIE_DOMAIN` and `EMAIL_FROM` are not in `env.local.vars` | Expected: the local API has no use for them |
| A smoke test fails with a `501` | An API call without its answer in `smoke/fixture-api.mjs` |
