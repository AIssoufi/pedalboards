# Data

- [`migrations/0001_create_plugins.sql`](../migrations/0001_create_plugins.sql) creates the `plugins`
  table. Its `author`, `categories` and `controlPorts` columns hold JSON.
- [`migrations/0002_seed_plugins.sql`](../migrations/0002_seed_plugins.sql) inserts the 50 records of
  [`data/plugins.json`](../data/plugins.json). `pnpm db:seed:generate` writes it from that file, with
  ids made from the plugin names (`MDA Overdrive` becomes `mda-overdrive`). A test fails when the
  two differ.
- [`migrations/0003_index_plugins_by_label.sql`](../migrations/0003_index_plugins_by_label.sql)
  replaces the index of the name with the index of the label, which the list pages sort on.
- [`migrations/0004_create_accounts.sql`](../migrations/0004_create_accounts.sql) creates the tables
  of the accounts: `users` (with the `role` and the `status`), `sessions`, `accounts` (the sign-in
  methods), `verifications`, `rate_limits`, and `sign_in_emails`, which keeps the SHA-256 of each
  address for one hour.
- [`migrations/0005_create_boards_and_favourites.sql`](../migrations/0005_create_boards_and_favourites.sql)
  creates the `boards` table (the chain in JSON) and the `favourites` table, both deleted with
  the account.
- [`migrations/0006_create_submissions.sql`](../migrations/0006_create_submissions.sql) creates the
  `submissions` table of the proposals, deleted with the account, and adds `plugins.memberId`, the
  member credited with a plugin, which goes back to `NULL` when they delete their account.
- [`migrations/0007_create_admin_log.sql`](../migrations/0007_create_admin_log.sql) creates the
  `admin_log` table, append-only, of the decisions on the proposals and the changes of the
  members.
- [`migrations/0008_hide_boards.sql`](../migrations/0008_hide_boards.sql) adds `boards.hiddenAt` and
  `boards.hiddenReason`, which the owner sets to hide a public board, and lets `admin_log` record
  `hide_board` and `show_board` with the board they concern.
- [`migrations/0009_record_sign_in_method.sql`](../migrations/0009_record_sign_in_method.sql) adds
  `sessions.signInMethod`, how each session was opened.
- [`migrations/0010_record_provider_login.sql`](../migrations/0010_record_provider_login.sql) adds
  `accounts.providerLogin`, the GitHub login or the Google address of each linked account, which
  the account settings show and the export gives.
- [`migrations/0011_record_suspension_reason.sql`](../migrations/0011_record_suspension_reason.sql)
  adds `users.suspensionReason`, the reason of the owner while a member is suspended, erased on
  their restoration.
- [`migrations/0012_correct_wov_image_size.sql`](../migrations/0012_correct_wov_image_size.sql)
  gives `wov` the real size of its screenshot on a database that `0002` seeded before the fix,
  and leaves any other size, such as one that the owner set in the admin.
- [`migrations/0013_add_screenshot_copies.sql`](../migrations/0013_add_screenshot_copies.sql) adds
  `plugins.screenshotCopies`, the copies of an image that the owner uploads, as JSON, empty for
  every plugin until then.
- A change to the data after the deployment goes into a new migration: D1 applies each migration
  once. Write `data/plugins.json` and `0002` again too, so that a new database gets the same rows.
- [`data/screenshot-copies.json`](../data/screenshot-copies.json) lists the copies of each seed
  screenshot, by its address, and `public/api/screenshots` holds them: WebP files of quality 85,
  under 30 KB at 200 pixels wide. After a change of `data/plugins.json`, run
  `pnpm screenshots:generate`, which downloads the screenshots, and commit both;
  `pnpm check:screenshots` and a test fail when they no longer match.
- The tests cannot compare the stored `imageWidth` and `imageHeight` with the screenshots: these
  are on `api.moddevices.com`, and the tests run without the network. Measure the image itself
  (`sips -g pixelWidth -g pixelHeight <file>` on macOS) before storing its size.
