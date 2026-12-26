# 0027. Emails through Resend, and how to leave it

- Date: 2026-12-26
- Status: Accepted

## Context

- The API sends the sign-in link and the notices of the accounts, a few emails a day
  ([Emails](../../pedalboards-core-service/docs/emails.md)).
- The owner chose Resend, on its free plan: [0017](0017-member-accounts-and-plugin-authors.md)
  compares it with Cloudflare Email Service and Brevo.
- That record does not say where Resend shows in the code, nor what another provider would change
  ([#507](https://github.com/AIssoufi/pedalboards/issues/507)).

## Decision

Resend stays, called with a plain `fetch`, without its SDK. In `pedalboards-core-service`:

- **Port:** the types `Email`, `SendEmail` and `EmailError` of `src/email.js`. A sender takes
  `{ to, subject, text, html }` and throws an `EmailError` when the email is refused.
- **Adapter:** `createResendSender`, in the same file.
- **Factory:** `toEmailSender` of `src/worker-app.js`. Without `RESEND_API_KEY` or `EMAIL_FROM`, it
  gives no sender, and the site sends nothing.
- **Fake:** `createConsoleEmailSender` of `src/local-app.js`, which the local API alone uses.
- **Lint:** an import of `resend` or `@resend/*` fails in the three apps.

What still leaks:

- `RESEND_API_URL` in `src/constants.js`, beside constants of our own;
- the templates of the emails, in the same file as the adapter. They use nothing of Resend, so the
  file is not split for its sake;
- `RESEND_API_KEY` in the settings of `src/worker-app.js` and in a comment of `wrangler.jsonc`;
- the name of Resend on the privacy page (`pedalboards-frontend/src/pages/privacy/index.jsx`), which
  the law asks for, and in the guides of the settings.

## Alternatives considered

Prices read on 2026-12-26:

| Replacement | What it lacks |
| --- | --- |
| Brevo, free up to 300 emails a day | Its mark stays at the foot of each email of the free plan |
| Cloudflare Email Service | Not free for us: it needs Workers Paid, $5 a month with 3,000 emails, then $0.35 for 1,000. Still in beta, and one more tie to the host ([0005](0005-cloudflare-pages-and-d1-worker.md#way-out)) |

## Consequences

To change the provider:

1. **Code:** a sender with the same type in place of `createResendSender`, its address, its tests
   and the line of `toEmailSender` that picks it. The templates and the routes stay.
2. **Settings:** the domain `pedalboards.issoufi.fr` checked at the new provider, its DNS records in
   place of `send.pedalboards` and `resend._domainkey.pedalboards`, its key with
   `wrangler secret put`, then the key of Resend revoked.
3. **Data:** none to move. We keep no id of Resend and receive no webhook from it.
4. **Members:** nothing changes but the name on the privacy page. The first emails may land in the
   spam folder, while the new sender earns its reputation.

**Expensive to leave:** nothing. The wait for the DNS records is the longest part.
