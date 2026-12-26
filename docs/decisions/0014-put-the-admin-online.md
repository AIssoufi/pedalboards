# 0014. Put the admin online behind Cloudflare Access

- Date: 2026-12-05
- Status: Accepted
- Supersedes the parts of [0005](0005-cloudflare-pages-and-d1-worker.md) that keep the CMS off
  line and the deployed Worker read only

## Context

- Decision 0005 keeps the CMS off line on purpose:
  - the deployed Worker mounts the read router only, and `pnpm check:bundle` fails when code of
    the write routes ships;
  - the CORS headers allow any origin, with `GET` only;
  - the write routes and the pedal pictures run in the local entry only (`src/local.js`), on an
    R2 bucket that wrangler simulates.
- The owner wants the admin online, rebuilt with the look of the redesign from their handoff.
  [#260](https://github.com/AIssoufi/pedalboards/issues/260) lists its ten tickets.
- Once online, whoever reaches the write routes can change or delete the catalogue: who may sign
  in is the main risk.
- The site, the API and the DNS of `issoufi.fr` run on the owner's Cloudflare account, on its free
  plan.

## Decision

### Sign-in: Cloudflare Access

- **One Access application** covers two destinations:
  - `admin.pedalboards.issoufi.fr`, the whole host;
  - `pedalboards.issoufi.fr/api/admin`, so that Access also stops the write routes on the public
    host, before the Worker.
- **Its policy allows the owner's email address only**, signed in with a one-time code sent to
  it. The address lives in the dashboard, never in the repository.
- **The Worker checks the identity itself.** On each `/api/admin/*` request, it verifies the
  `Cf-Access-Jwt-Assertion` header, and answers `401` when one of these checks fails:
  - the signature, against the public keys of the team
    (`https://<team>.cloudflareaccess.com/cdn-cgi/access/certs`);
  - the audience tag of the application;
  - the issuer, which is the team domain;
  - the expiry.

  The team domain and the audience tag are not secrets: they go to `wrangler.jsonc` as variables.
- **The admin has no sign-in screen of its own.** Cloudflare shows its login page, Sign out goes
  to `/cdn-cgi/access/logout`, and the sidebar shows the email of the verified token, which
  `GET /api/admin/me` answers.

### Host: a Pages project of its own

- `pedalboards-cms` builds into a second Pages project, `pedalboards-admin`, on
  `admin.pedalboards.issoufi.fr`. The public site neither ships nor links any admin code.
- The Worker gets a second route, `admin.pedalboards.issoufi.fr/api/*`. The admin calls the API on
  its own origin, behind the same Access application, with no cross-origin request.

### Write routes under `/api/admin`

| Route | Today, local only |
| --- | --- |
| `POST /api/admin/plugins` | `POST /api/plugin` |
| `PUT /api/admin/plugins/:id` | `PUT /api/plugin/:id` |
| `DELETE /api/admin/plugins/:id` | `DELETE /api/plugin/:id` |
| `GET /api/admin/me` | none: the email of the signed-in owner |

- The deployed Worker mounts them behind the identity check. `pnpm check:bundle` stops forbidding
  the write routes, and fails instead when the bundle mounts them without the check.
- The local entry (`pnpm start:core-service:local`) serves them with no Access, as a fixed local
  identity. The deployed bundle never holds that identity, and `pnpm check:bundle` checks it.

### CORS

- The read routes keep `Access-Control-Allow-Origin: *`, with `GET` only.
- The admin routes send no CORS header. The admin calls them on its own origin, and a browser
  refuses them to the scripts of any other origin.

### Pictures in a production R2 bucket

- The bucket `pedalboards-images` is bound as `IMAGES` to the deployed Worker. Its limits stay:
  PNG, JPEG, GIF or WebP, 5 MiB a file, 6 MiB a form.
- `GET /api/images/:id` stays a public read route. The address that the API stores for a picture
  uses the public origin, `https://pedalboards.issoufi.fr`, never the admin host, which Access
  closes to visitors.

### Restore with D1 Time Travel, pictures kept

- D1 keeps each change for 7 days on the free plan (30 days on Workers Paid), and restores the
  database to any minute of that window:
  `wrangler d1 time-travel restore pedalboards --timestamp=<unix time>`. A restore replaces the
  whole database, later changes included.
- Deleting a plugin moves its picture to `deleted/<id>` rather than erasing it, and a lifecycle
  rule of the bucket removes those after 7 days. So a restore within the window brings back a
  plugin with its picture.
- [Undo a change](../development/undo-a-change.md) writes the steps down
  ([#261](https://github.com/AIssoufi/pedalboards/issues/261)).

## Alternatives considered

### Sign-in

- **A sign-in of the project** (screens 01 and 10 of the handoff). It would need a password hash
  as a Worker secret, an `HttpOnly` session cookie, a limit on failed attempts and CSRF
  protection: more code to get wrong, and a password to keep. Access stores none, and the site
  already runs on Cloudflare. The owner chose Access.

### Host

- **An `/admin` part of the frontend, loaded on demand.** One build, but the admin code and its
  routes would ship in the public app, and Access would protect a path of the public host rather
  than a host of its own.

### Write routes

- **Keep them on `/api/plugin` and tell them apart by method.** Access matches paths, not
  methods: it could not let the reads through and stop the writes.

### API origin of the admin

- **Call `pedalboards.issoufi.fr/api/admin` from the admin host.** The requests would cross
  origins with credentials, and a request from a script cannot follow the login redirect of
  Access on a second host.

## Consequences

- The catalogue can change from the internet, for the owner only, and a mistake can be undone
  within 7 days.
- Three Cloudflare resources join the account, all within its free plan: an Access application
  (Zero Trust, free up to 50 users), an R2 bucket and a Pages project. The owner creates them
  from the checklist of [#261](https://github.com/AIssoufi/pedalboards/issues/261), then gives
  the agent the team domain and the audience tag.
- The [Worker bundle grows](../evolution/admin-routes-behind-access.md) by the write routes and
  the token check. The measured step goes to
  [`docs/evolution/admin-online.md`](../evolution/admin-online.md) with the deployment
  ([#269](https://github.com/AIssoufi/pedalboards/issues/269)).
