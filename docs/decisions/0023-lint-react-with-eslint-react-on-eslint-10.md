# 0023. Lint React with @eslint-react and jsx-a11y-x, on ESLint 10

- Date: 2026-12-16
- Status: Accepted
- Completes: [0008](0008-eslint-flat-config.md) and [0012](0012-lint-the-api-and-tools.md)

## Context

- The four packages linted with ESLint 9 and the flat configs of [0008](0008-eslint-flat-config.md)
  and [0012](0012-lint-the-api-and-tools.md). ESLint 9 reached its end of life on 2026-08-06
  (<https://eslint.org/version-support/>): it gets no fix, security ones included.
- Two plugins of the frontend and the CMS held them back
  ([#98](https://github.com/AIssoufi/pedalboards/issues/98)). `eslint-plugin-react` 7.37.5, its
  last release, declares the peer range `^3 || … || ^9.7`, and its `react/display-name` crashes on
  ESLint 10 (`contextOrFilename.getFilename is not a function`), which failed the Frontend and
  CMS jobs of the grouped Dependabot update
  ([#227](https://github.com/AIssoufi/pedalboards/pull/227)). `eslint-plugin-jsx-a11y` 6.10.2
  declares `eslint` up to `^9`. Their issues (jsx-eslint/eslint-plugin-react#3977 and #3970,
  jsx-eslint/eslint-plugin-jsx-a11y#1075) had been open for months, with no release.
- `eslint-plugin-react-hooks` 7.1.1 and `eslint-plugin-import-x` 4.18 already accepted ESLint 10.
- The calculator repository of the owner moved to ESLint 10 with `@eslint-react/eslint-plugin` on
  2026-12-08 (its decision 0020). On 2026-12-16, the super master decided, for the owner, to do the
  same here, with `eslint-plugin-jsx-a11y-x`, the fork of eslint-community, in place of
  `eslint-plugin-jsx-a11y`, provided that each rule of `eslint-plugin-react` that the apps applied
  stays checked.
- The apps are plain JavaScript, with no type check: the checks that @eslint-react leaves to
  TypeScript, such as a prop given twice, would get no check at all.

## Decision

- `eslint` moves to 10.17 and `@eslint/js` to 10.0.1 in the four packages.
- In the frontend and the CMS:
  - `@eslint-react/eslint-plugin` 5.30 replaces `eslint-plugin-react`, with its `recommended`
    preset, the one for JavaScript. Its peer range accepts any ESLint, and it needs `typescript`
    as a peer: `typescript` becomes a dev dependency of both apps, for the lint alone, since
    typescript-eslint 8.76, which @eslint-react builds on, accepts TypeScript below 6.1 only;
  - that dependency is `npm:@typescript/typescript6@^6.0.2`, the package that Microsoft publishes
    for the tools that still need the API of TypeScript 6.0, as in calculator and issoufi.fr: it
    only exists in 6.x, so Dependabot never proposes TypeScript 7 in its place
    ([#436](https://github.com/AIssoufi/pedalboards/issues/436));
  - `eslint-plugin-jsx-a11y-x` 0.2.1 replaces `eslint-plugin-jsx-a11y`: its `recommended` preset
    holds the same 31 rules, with the same options, under the prefix `jsx-a11y-x/`, so the 8
    `eslint-disable` comments of the frontend now name that prefix;
  - `eslint-plugin-react-hooks` stays for the Rules of Hooks and the rules of the React Compiler,
    so its 16 rules are those of before. The 12 rules of @eslint-react that port one of them, such
    as `rules-of-hooks`, are off, so that a problem is reported once;
  - the `react.version` setting, the `jsx-runtime` preset and the `react/prop-types` override,
    which only `eslint-plugin-react` read, are gone.
- What both apps add to the presets lives once, in
  [`tools/eslint-react`](../../tools/eslint-react/index.mjs), which their `eslint.config.mjs`
  import and `pnpm test:eslint-react` tests in the Repository tools job:
  - the 5 rules of @eslint-react that replace a former rule but that its recommended preset leaves
    out or only warns about, turned on as errors;
  - `no-restricted-imports`, `no-restricted-properties` and `no-restricted-syntax`, rules of the
    ESLint core, for what no rule of @eslint-react checks in JavaScript;
  - `pedalboards/jsx-no-duplicate-props`, a local rule of about 40 lines.

Each of the 18 rules of `eslint-plugin-react` that the apps applied is still checked. Throwaway
files of `src/` that broke each of them once got these reports, where the base reported each
problem with the former rule:

| Rule of `eslint-plugin-react` | Checked now by |
| --- | --- |
| `display-name` | `@eslint-react/no-missing-component-display-name`, turned on, for the components of `memo` and `forwardRef`; `no-restricted-syntax` on an anonymous function or class exported by default |
| `jsx-key` | `@eslint-react/no-missing-key` |
| `jsx-no-comment-textnodes` | `@eslint-react/jsx-no-comment-textnodes`, raised from warning to error |
| `jsx-no-duplicate-props` | `pedalboards/jsx-no-duplicate-props`, the local rule |
| `jsx-no-target-blank` | `@eslint-react/dom-no-unsafe-target-blank`, turned on |
| `jsx-no-undef` | `no-undef`: ESLint 10 tracks the names used in JSX |
| `jsx-uses-vars` | no rule needed: `no-unused-vars` of ESLint 10 counts a component used in JSX as used |
| `no-children-prop` | `@eslint-react/jsx-no-children-prop`, raised from warning to error |
| `no-danger-with-children` | `@eslint-react/dom-no-dangerously-set-innerhtml-with-children` |
| `no-deprecated` | `@eslint-react/dom-no-render`, `dom-no-hydrate`, `dom-no-find-dom-node` and `no-component-will-mount`, `-receive-props`, `-update`; `no-restricted-imports` and `no-restricted-properties` for the other APIs that React 19 removed, such as `createClass`, `unmountComponentAtNode` and `renderToNodeStream`; `no-restricted-syntax` for `this.transferPropsTo` |
| `no-direct-mutation-state` | `@eslint-react/no-direct-mutation-state` |
| `no-find-dom-node` | `@eslint-react/dom-no-find-dom-node` |
| `no-is-mounted` | `no-restricted-syntax` on `this.isMounted()` |
| `no-render-return-value` | `@eslint-react/dom-no-render-return-value` |
| `no-string-refs` | `no-restricted-syntax` on a string in `ref` and on `this.refs` |
| `no-unescaped-entities` | the parser for `>` and `}`, a parsing error; `no-restricted-syntax` for a straight `'` or `"` in a JSX text |
| `no-unknown-property` | `@eslint-react/dom-no-unknown-property`, turned on |
| `require-render-return` | `no-restricted-syntax` on a `render` method without a `return` statement |

## Alternatives considered

- **Waiting for releases of both plugins**: none came in the ten months since ESLint 10.0.0, and
  the project would stay on an ESLint that gets no fix.
- **Keeping both plugins on ESLint 10 and silencing their peer ranges** with the
  `peerDependencyRules` of pnpm: `react/display-name` crashes, and nothing would tell which other
  rule relies on the methods of the rule context that ESLint 10 removed.
- **Letting @eslint-react check the hooks too** and dropping `eslint-plugin-react-hooks`: one
  plugin less, but its ports lack 4 of the 16 rules of the React team (`config`, `gating`,
  `incompatible-library` and `preserve-manual-memoization`).
- **Leaving to TypeScript what @eslint-react leaves to it**, as calculator does: the apps have no
  type check, and checking their JavaScript with `checkJs` would be a migration of its own.
- **`@eslint-react/kit`**, which its guide suggests for `jsx-no-duplicate-props` and
  `no-string-refs`: a package of helpers to write the same rules, which stay ours to write and
  test; the core rules and 40 lines need no dependency.
- **One copy of the added rules in each app**, as the presets were: the two lists would drift.

## Consequences

- A React file of the frontend or the CMS gets 183 rules where it got 135: the 59 rules of
  @eslint-react (33 of them warnings, which `--max-warnings 0` fails as errors), the 31 of
  jsx-a11y-x in place of the 31 of jsx-a11y, the 18 rules of `eslint-plugin-react` gone, the
  3 rules of the core and the local rule above, and the 3 rules that ESLint 10 adds to its
  recommended set (`no-unassigned-vars`, `no-useless-assignment` and `preserve-caught-error`),
  which every other file of the four packages also gets.
- The new rules found 6 problems, fixed in the same pull request: an initial value that
  `no-useless-assignment` found never read in the core service, a ref of a list of elements that
  `@eslint-react/naming-convention-ref-name` wanted named `…Ref`, and 4 keys built from the index
  of a list, which `@eslint-react/no-array-index-key` reports, kept with a comment: two gaps of the
  pagination, the paragraphs of a description, the shapes of a skeleton row and a plugin row
  without an id.
- The workspace installs 507 packages where it installed 585, and the lockfile lists 658 where it
  listed 737: 129 left it, most of them the polyfills of the ECMAScript built-ins that
  `eslint-plugin-react` and `eslint-plugin-jsx-a11y` pulled, and 50 came in, mostly the packages
  of @eslint-react, of typescript-eslint and of ESLint 10. `pnpm audit` reports nothing, before
  and after.
- The lint stays on TypeScript 6.0 until typescript-eslint accepts TypeScript 7, whose peer range
  is `>=4.8.4 <6.1.0`; a ticket labelled `blocked` waits for that release. To go back to the
  plain package: `"typescript": "~6.0.3"` in both `package.json`, then `pnpm install`.
- ESLint 11 is still due to remove `indent`, which the core service keeps for its tabs
  ([0012](0012-lint-the-api-and-tools.md)).
- The figures of the lint and the install are in the
  [evolution step](../evolution.md#since-2026-the-react-apps-linted-with-eslint-react-on-eslint-10).
