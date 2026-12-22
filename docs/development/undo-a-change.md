# Undo a change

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
   [0021](../decisions/0021-copies-of-the-uploaded-images-made-in-the-browser.md)) has them in
   `deleted/<id>/copies/200` and `deleted/<id>/copies/400`: bring each one back the same way, to
   `plugins/<id>/copies/<slot>`, with `--content-type image/webp`. Without them, the cards show a
   broken picture: either bring them back, or upload the picture again in the admin, which makes
   new copies.
5. To cancel the restore, go back to the bookmark of step 1:

   ```bash
   pnpm --filter pedalboards-core-service exec wrangler d1 time-travel restore pedalboards --bookmark=<the bookmark of step 1>
   ```
