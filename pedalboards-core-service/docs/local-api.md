# Local API

The local API serves the same routes on a local D1 and an R2 bucket that wrangler simulates on
disk, with no Cloudflare account:

```bash
pnpm start:local
```

- It applies the migrations, then serves the `local` environment of
  [`wrangler.jsonc`](../wrangler.jsonc) on port 8080. The development server of the CMS passes it
  the `/api` requests, since the admin routes send no CORS header.
- It has no sign-in: a fixed member, whose account it creates in the local D1, calls its admin
  and account routes. `LOCAL_ROLE`, among the `vars` of its environment, gives their role: the
  owner by default. `pnpm start:local --var LOCAL_ROLE:author` opens the admin as an author, and
  `--var LOCAL_ROLE:member` as a member. The deployed bundle never holds this member.
- Its D1 and its R2 bucket live in `.wrangler`, apart from those of `pnpm start`. The admin and
  account routes of `pnpm start`, the deployed entry, answer `401`, since the sign-in has no secret
  there.
