# Provider lint rules

The lint of the three apps keeps the modules of Cloudflare, Better Auth, Resend and Turnstile in
their adapters. Its message names what to use instead. The three `eslint.config.mjs` take the rules
from [`tools/eslint-providers`](../../tools/eslint-providers/index.mjs), which cover `import`,
`export … from` and `import()`:

- the core service allows the files that need a provider one by one, by path, in the
  `PROVIDER_ALLOWANCES` of its `eslint.config.mjs`; its tests may import `cloudflare:` modules;
- the frontend and the CMS allow none: they reach every provider through the API or a hook.

Before you allow one more file, add it to the leaks of the provider in its record, which also says
how to replace it: [hosting](../decisions/0005-cloudflare-pages-and-d1-worker.md#way-out),
[sign-in](../decisions/0017-member-accounts-and-plugin-authors.md#way-out),
[emails](../decisions/0027-emails-through-resend.md) and
[check against robots](../decisions/0028-check-against-robots-with-turnstile.md). A new provider
gets its record and its line in `PROVIDER_MODULES`. `pnpm test:eslint-providers` runs the tests of
these rules.
