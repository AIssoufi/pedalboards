# pedalboards-core-service

The REST API of the plugins: Express 5 running in a Cloudflare Worker, on a D1 database and an R2
bucket of pictures, with the resized copies of the seed screenshots as static assets. The
deployed Worker serves the read routes to everyone, the sign-in and the account of the members,
and the admin routes to the owner signed in on the site, on `pedalboards.issoufi.fr/api/*` and
`admin.pedalboards.issoufi.fr/api/*`. It also serves the pages of the public pedalboards,
`pedalboards.issoufi.fr/b/*`, with their link previews (decision records
[0005](../docs/decisions/0005-cloudflare-pages-and-d1-worker.md),
[0014](../docs/decisions/0014-put-the-admin-online.md),
[0017](../docs/decisions/0017-member-accounts-and-plugin-authors.md),
[0018](../docs/decisions/0018-link-previews-of-the-public-pedalboards.md) and
[0020](../docs/decisions/0020-resized-copies-of-the-screenshots.md)).

## Start it

After `pnpm install` at the root of the repository, in this folder:

```bash
pnpm start
```

The API answers on `http://localhost:8080`, on a local D1 that the migrations fill, with no
Cloudflare account. Its admin and account routes answer `401` there: `pnpm start:local` opens them
to a fixed member ([Local API](docs/local-api.md)).

## Documentation

How the API is deployed, and how its secrets are set, are in the
[development guide](../docs/development.md).

| File | Read it when |
| --- | --- |
| [Read routes](docs/read-routes.md) | You call or change a public route: its parameters, its errors, its cache |
| [Pages of the public pedalboards](docs/public-board-pages.md) | You change `/b/*` or the link previews |
| [Admin routes](docs/admin-routes.md) | You want to know which routes need the owner role, what the plugin form takes, or how these routes are protected |
| [Review and moderation](docs/review-and-moderation.md) | You change the review of the proposals, the suspension of a member, the hidden boards or the log of the admin |
| [Accounts of the members](docs/member-routes.md) | You call or change a route of the signed-in member: profile, pedalboards, favourites, proposals |
| [Sign-in, sessions and roles](docs/sign-in.md) | You change the sign-in, the session cookie, a role or a rate limit, or look for the secrets of the Worker or the daily purge |
| [Emails](docs/emails.md) | You want to know which emails the API sends, or change one |
| [Local API](docs/local-api.md) | You need the admin or the account routes on your computer |
| [Data](docs/data.md) | You add a migration, change the seed plugins or the copies of their screenshots, or look for a table |

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm start` | Applies the migrations to a local D1, then serves the Worker on port 8080 with `wrangler dev` |
| `pnpm start:local` | Applies the migrations to the local D1 of the `local` environment, then serves the local API, whose admin and account routes take a fixed member, on port 8080 |
| `pnpm db:migrate:local` | Applies the migrations to the local D1, kept in `.wrangler` |
| `pnpm db:seed:generate` | Writes `migrations/0002_seed_plugins.sql` from `data/plugins.json` |
| `pnpm screenshots:generate` | Downloads the seed screenshots and writes their resized WebP copies to `public/api/screenshots`, and their list to `data/screenshot-copies.json` |
| `pnpm check:screenshots` | Fails when a listed copy lacks its file, a copy of 200 pixels weighs more than 30 KB, or `public/api/screenshots` holds a file that nothing lists |
| `pnpm test` | Runs the tests with Vitest in the Workers runtime, against a local D1 filled by the migrations |
| `pnpm lint` | Lints the service with ESLint, tabs included, and fails on any warning |
| `pnpm build` | Bundles the Worker into `dist`, as the deployment does, without publishing it |
| `pnpm check:bundle` | Fails when the bundle lacks the role check of the admin routes or the session and origin checks, or holds code of the local API |
| `pnpm run deploy` | Applies the migrations to the remote D1, then deploys the Worker (Workers Builds runs it) |

`pnpm deploy`, without `run`, is a built-in command of pnpm, not this script.

`pnpm build` and `pnpm run deploy` pass `--env=""` to Wrangler. The empty name targets the
top-level environment of `wrangler.jsonc`, the production Worker. Without it, Wrangler warns that
no environment was given, since `env.local` is defined.

Only `pnpm run deploy` needs a Cloudflare account. Workers Builds runs it on each push to `master`.
