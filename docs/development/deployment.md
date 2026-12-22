# Deployment

The site runs on Cloudflare at [pedalboards.issoufi.fr](https://pedalboards.issoufi.fr), on one
origin ([decision record](../decisions/0005-cloudflare-pages-and-d1-worker.md)):

| Part | Host | Built from | Configuration |
| --- | --- | --- | --- |
| Frontend | Pages project `pedalboards` | the repository root, `pnpm --filter pedalboards-frontend build` | [`wrangler.jsonc`](../../wrangler.jsonc) |
| API | Worker `pedalboards-api` on `pedalboards.issoufi.fr/api/*`, `admin.pedalboards.issoufi.fr/api/*` and the pages of the public pedalboards, `pedalboards.issoufi.fr/b/*`, D1 database `pedalboards`, R2 bucket `pedalboards-images` | `pedalboards-core-service`, `pnpm run deploy` | [`pedalboards-core-service/wrangler.jsonc`](../../pedalboards-core-service/wrangler.jsonc) |
| Admin | Pages project `pedalboards-admin` on `admin.pedalboards.issoufi.fr`, which takes the session of the site | `pedalboards-cms`, `pnpm install --frozen-lockfile && pnpm run build` | [`pedalboards-cms/wrangler.jsonc`](../../pedalboards-cms/wrangler.jsonc) |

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
  the API answer the owner signed in on the site only ([Online admin](online-admin.md)).
