# Since 2026: the React apps linted with @eslint-react, on ESLint 10

[All the steps](../evolution.md)

The four packages move to ESLint 10, since ESLint 9 gets no fix after its end of life of
2026-08-06. In the frontend and the CMS, `@eslint-react/eslint-plugin` replaces
`eslint-plugin-react` and `eslint-plugin-jsx-a11y-x` replaces `eslint-plugin-jsx-a11y`, whose last
releases refuse ESLint 10. The checks of `eslint-plugin-react` that @eslint-react leaves to
TypeScript, which does not check the apps, run as rules of the ESLint core and a local rule of
`tools/eslint-react`, which both apps import
([#98](https://github.com/AIssoufi/pedalboards/issues/98)).

| Figure | Before (`f56ef12f`) | After |
| --- | --- | --- |
| ESLint / `@eslint/js` | 9.39.5 / 9.39.5 | 10.17.0 / 10.0.1 |
| Rules of a React file of the frontend or the CMS | 135 | 183 |
| Problems the lint reported, before their fix in the same pull request | 0 | 6 |
| Files read by `pnpm lint` | 1,123 | 1,130 |
| `pnpm lint`, median of 3 | 16.1 s | 14.8 s |
| `pnpm run lint` of the frontend / the CMS, median of 3 | 9.0 / 6.0 s | 8.3 / 5.6 s |
| Install after deleting `node_modules`, median of 3 | 0.8 s | 0.7 s |
| Packages installed / listed in the lockfile | 585 / 737 | 507 / 658 |
| Workspace audit advisories | 0 | 0 |

Measured on 2026-12-16 on the Intel N150 of the server, with Node.js 24.24.0 and pnpm 12.14.0, base
and branch in turn, each install from the warm package store, while other sessions ran their own
commands.

- The lint takes 8% less time with 48 rules more on each React file. The install drops about a
  hundred packages, the polyfills of the ECMAScript built-ins that `eslint-plugin-react` and
  `eslint-plugin-jsx-a11y` pulled.
- The 6 problems came from the new rules: an initial value never read in the core service, a ref
  of a list named without `Ref`, and 4 keys built from the index of a list, kept with a comment
  that says why.
- The files read add the 7 modules and tests of `tools/eslint-react`.

Decision: [0023. Lint React with @eslint-react and jsx-a11y-x, on ESLint 10](../decisions/0023-lint-react-with-eslint-react-on-eslint-10.md)
