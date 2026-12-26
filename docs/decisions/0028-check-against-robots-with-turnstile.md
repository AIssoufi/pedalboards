# 0028. Check against robots with Turnstile, and how to leave it

- Date: 2026-12-26
- Status: Accepted

## Context

- The form of the sign-in link makes the site send an email to any address. A check against robots
  keeps scripts from using it on strangers
  ([0017](0017-member-accounts-and-plugin-authors.md)).
- Turnstile, of Cloudflare, does it for free and shows nothing to most visitors.
- No record says where Turnstile shows in the code, nor what another check would change
  ([#507](https://github.com/AIssoufi/pedalboards/issues/507)).

## Decision

Turnstile stays, in invisible mode, without a package:

- **Port:** in the frontend, the hook `src/hooks/useTurnstile`, which gives `containerRef` and
  `getToken`. The API has none: Better Auth checks the token.
- **Adapter:** in the frontend, `src/utils/turnstile/`, which loads the script and asks for a token;
  in the core service, the `captcha` plugin that `src/auth.js` sets up.
- **Without a key:** the frontend runs no check without `VITE_TURNSTILE_SITE_KEY`, and the API sends
  no sign-in link without `TURNSTILE_SECRET_KEY` (`toSignInLinkSender` of `src/worker-app.js`).
- **Lint:** an import of a Turnstile package fails in the three apps.

What still leaks, in `pedalboards-frontend` but for the last line:

- the name of the hook and the setting `turnstile_site_key`, in `src/pages/sign-in/index.jsx` and
  `src/pages/account-settings/sign-in-methods/fresh-sign-in/index.jsx`;
- the class `sign-in-turnstile` in `src/pages/sign-in/style.scss`, and comments of both pages;
- `https://challenges.cloudflare.com` in the content security policy of `public/_headers`;
- `VITE_TURNSTILE_SITE_KEY` in the `.env` files, a public key;
- the privacy page (`src/pages/privacy/`), which must name Turnstile and link to its terms;
- `TURNSTILE_SECRET_KEY` in `src/worker-app.js` and `wrangler.jsonc` of the core service.

The header `x-captcha-response` belongs to Better Auth, not to Turnstile.

## Alternatives considered

Prices read on 2026-12-26:

| Replacement | What it lacks |
| --- | --- |
| hCaptcha, which the same plugin of Better Auth knows | Its free plan shows challenges to visitors; the invisible mode starts at $99 a month, billed yearly |
| ALTCHA, open source, a proof of work on our own API | The plugin does not know it: a check of our own to write, with a table of the challenges already used, since its free library documents no protection against a second use |

## Consequences

To change the check:

1. **Code:** the content of `src/utils/turnstile/` and the `provider` of the `captcha` plugin, or a
   check of our own for ALTCHA. Rename the hook, the setting and the class at the same time.
2. **Settings:** the public key in the `.env` files, the secret with `wrangler secret put`, and the
   address of the new script in `public/_headers`.
3. **Data:** none to move.
4. **Members:** the privacy page changes, and a visitor may have to answer a challenge.

Deploy the API and the frontend close together: between the two, the tokens of one check are refused
by the other, and no sign-in link leaves. GitHub and Google still work.

**Expensive to leave:** nothing in the code. A free check that shows nothing is what is hard to find
elsewhere.
