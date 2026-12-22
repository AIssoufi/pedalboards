# React lint rules

The frontend and the CMS lint their React code on ESLint 10 with the recommended presets of
`@eslint-react/eslint-plugin`, `eslint-plugin-jsx-a11y-x` and `eslint-plugin-react-hooks`
([decision 0023](../decisions/0023-lint-react-with-eslint-react-on-eslint-10.md)). Both
`eslint.config.mjs` import the rest from [`tools/eslint-react`](../../tools/eslint-react/index.mjs),
so that each check of `eslint-plugin-react`, which they used until ESLint 10, still runs:

- the rules of @eslint-react that replace one of its rules, raised to errors;
- `no-restricted-imports`, `no-restricted-properties` and `no-restricted-syntax` for what no rule
  of @eslint-react checks in JavaScript: an anonymous component exported by default, the APIs
  that React 19 removed, string refs, `isMounted`, a straight quote in a JSX text and a `render`
  method without `return`;
- `pedalboards/jsx-no-duplicate-props`, a local rule that reports a prop given twice.

`typescript` is a dev dependency of both apps only because @eslint-react declares it as a peer;
the code stays in JavaScript. It is `npm:@typescript/typescript6`, which only exists in 6.x, since
typescript-eslint accepts TypeScript below 6.1 only: Dependabot never proposes TypeScript 7 for
it. `pnpm test:eslint-react` runs the tests of these rules, which lint JSX snippets with them.
