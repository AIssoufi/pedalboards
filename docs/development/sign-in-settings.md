# Member accounts

[Decision record 0017](../decisions/0017-member-accounts-and-plugin-authors.md) lets members sign in
with GitHub, Google or a link by email. The owner creates the applications and the keys below, and
sets the secrets of the Worker on their own machine: the repository holds no secret and no email
address. Until `BETTER_AUTH_SECRET` is set, the sign-in answers `503` and nothing else changes.
Apply steps 1 to 5 before the sign-in screen goes live
([#293](https://github.com/AIssoufi/pedalboards/issues/293)).

## Sign-in settings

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

## The owner role

Once the sign-in screen is live, sign in on the site once, with the method of your choice. Then
give your own account the `owner` role, in place of `<your address>`:

```bash
pnpm --filter pedalboards-core-service exec wrangler d1 execute pedalboards --remote --command "UPDATE users SET role = 'owner' WHERE email = '<your address>'"
pnpm --filter pedalboards-core-service exec wrangler d1 execute pedalboards --remote --command "SELECT name, role FROM users WHERE role = 'owner'"
```

The second command lists the owners: your name only. No page of the site or of the admin can give
this role.
