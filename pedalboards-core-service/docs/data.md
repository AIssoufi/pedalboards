# Data

## Change the data

- A change to the data after the deployment goes into a new migration: D1 applies each migration
  once. Write `data/plugins.json` and `0002` again too, so that a new database gets the same rows.
- `pnpm db:seed:generate` writes `0002` from [`data/plugins.json`](../data/plugins.json), with ids
  made from the plugin names (`MDA Overdrive` becomes `mda-overdrive`). A test fails when the two
  differ.
- [`data/screenshot-copies.json`](../data/screenshot-copies.json) lists the copies of each seed
  screenshot, by its address, and `public/api/screenshots` holds them: WebP files of quality 85,
  under 30 KB at 200 pixels wide. After a change of `data/plugins.json`, run
  `pnpm screenshots:generate`, which downloads the screenshots, and commit both;
  `pnpm check:screenshots` and a test fail when they no longer match.
- [`data/plugin-facts.json`](../data/plugin-facts.json) holds what the authors publish about each
  plugin (official page, systems, price, licence, package), with the proof of each value, or `null`
  and the reason; a test fails on a missing plugin or a value without proof. `0014` stores the
  values in the `plugins` table, which the routes read; the proofs and the reasons stay in the file.
  A change of a value goes into a new migration, and a test fails when the two differ.
- The tests cannot compare the stored `imageWidth` and `imageHeight` with the screenshots: these
  are on `api.moddevices.com`, and the tests run without the network. Measure the image itself
  (`sips -g pixelWidth -g pixelHeight <file>` on macOS) before storing its size.

## Migrations

| File of [`migrations`](../migrations) | What it does |
| --- | --- |
| `0001_create_plugins.sql` | Creates the `plugins` table, whose `author`, `categories` and `controlPorts` columns hold JSON |
| `0002_seed_plugins.sql` | Inserts the 50 records of `data/plugins.json` |
| `0003_index_plugins_by_label.sql` | Replaces the index of the name with the index of the label, which the list pages sort on |
| `0004_create_accounts.sql` | Creates the tables of the accounts: `users` (with the `role` and the `status`), `sessions`, `accounts` (the sign-in methods), `verifications`, `rate_limits`, and `sign_in_emails`, which keeps the SHA-256 of each address for one hour |
| `0005_create_boards_and_favourites.sql` | Creates the `boards` table (the chain in JSON) and the `favourites` table, both deleted with the account |
| `0006_create_submissions.sql` | Creates the `submissions` table of the proposals, deleted with the account, and adds `plugins.memberId`, the member credited with a plugin, which goes back to `NULL` when they delete their account |
| `0007_create_admin_log.sql` | Creates the `admin_log` table, append-only, of the decisions on the proposals and the changes of the members |
| `0008_hide_boards.sql` | Adds `boards.hiddenAt` and `boards.hiddenReason`, which the owner sets to hide a public board, and lets `admin_log` record `hide_board` and `show_board` with the board they concern |
| `0009_record_sign_in_method.sql` | Adds `sessions.signInMethod`, how each session was opened |
| `0010_record_provider_login.sql` | Adds `accounts.providerLogin`, the GitHub login or the Google address of each linked account, which the account settings show and the export gives |
| `0011_record_suspension_reason.sql` | Adds `users.suspensionReason`, the reason of the owner while a member is suspended, erased on their restoration |
| `0012_correct_wov_image_size.sql` | Gives `wov` the real size of its screenshot on a database that `0002` seeded before the fix, and leaves any other size, such as one that the owner set in the admin |
| `0013_add_screenshot_copies.sql` | Adds `plugins.screenshotCopies`, the copies of an image that the owner uploads, as JSON, empty for every plugin until then |
| `0014_add_plugin_facts.sql` | Adds `plugins.officialUrl`, `systems` (JSON, the formats by system), `price` (`free` or `paid`), `licence` and `package`, and sets them on the seed plugins from `data/plugin-facts.json`. `NULL` is a fact that is not known, as for each plugin that the owner had added by then |
| `0015_index_plugins_by_title.sql` | Replaces the index of the label with the index of the title that the cards show (the label, else the name, else "Unnamed plugin"), which the list pages sort on. It holds the expression of `PLUGIN_TITLE_SQL`, in `src/constants.js`: change both together, in a new migration |
| `0016_erase_account_pictures.sql` | Empties `users.image` and `accounts.idToken`, which held the picture of the GitHub or Google account, and adds the triggers that keep both columns empty |
