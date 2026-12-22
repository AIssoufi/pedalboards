# Online admin

[Decision record 0014](../decisions/0014-put-the-admin-online.md) put the admin online, behind
Cloudflare Access. Since [decision record 0017](../decisions/0017-member-accounts-and-plugin-authors.md)
([#297](https://github.com/AIssoufi/pedalboards/issues/297)), the owner signs in on the site, whose
session the admin shares, and the admin routes of the API check the `owner` role. The owner applies
these settings in the Cloudflare dashboard: the repository holds no Cloudflare token, no email
address and no secret.

## Cloudflare settings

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
     [`pedalboards-cms/wrangler.jsonc`](../../pedalboards-cms/wrangler.jsonc), whose output folder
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

## Leaving Cloudflare Access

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
