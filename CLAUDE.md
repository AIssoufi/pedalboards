# Pedalboards

A store of audio plugins: a pnpm workspace of three apps and `tools` on Node.js 26 (`.nvmrc`). The
[README](README.md) explains how to run them; this file lists what agents must follow.

## Layout

- `pedalboards-frontend`: the store, Vite and React, with Redux Toolkit. Cloudflare Pages
  deploys it from `master` to https://pedalboards.issoufi.fr.
- `pedalboards-cms`: the admin panel, Vite and React, without Redux. Cloudflare Pages deploys it
  from `master` to https://admin.pedalboards.issoufi.fr, where the owner signs in on the site
  ([decision 0017](docs/decisions/0017-member-accounts-and-plugin-authors.md)).
- `pedalboards-core-service`: the API, Express 5 in a Cloudflare Worker on D1 and R2. The
  deployed Worker serves the read routes, the account routes behind the session of the site, and
  the admin routes behind the owner role; `start:local` serves them under a fixed local member.
- `tools/`: the commitlint rule, the hook script, the dev server check, the hourly live check of
  the site, the audit check and the React lint rules that the frontend and the CMS import, tested
  with `node --test`. A workspace package so that it holds its own ESLint, as each app does.
- `docs/decisions/`: the decision records; `docs/evolution.md`: the measured steps of the stack.
- `docs/ai-workflow/`: how the agents work here ([overview](docs/ai-workflow/overview.md)).
- `docs/design/`: the design handoffs, one folder per package ([README](docs/design/README.md)).
  The dated "Decisions since this package" at the top of a package's `README.md` win over the rest
  of the package and over its screenshots.

## Commands

Install once from the root: `pnpm install --frozen-lockfile`.

Locally, check only what the change touches: the server shares its 4 threads between every
session, and the CI runs everything on each push
([decision 0022](docs/decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md)). Run each
heavy command (a build, the smoke test, a full suite) through
`~/.claude/skills/verify-and-merge/scripts/heavy.sh <command>`, in the background.

- The lint of the touched package: `pnpm run lint` in its folder.
- The tests that the changed files reach: `pnpm vitest related --run <files>` in
  `pedalboards-frontend`, `pedalboards-cms` or `pedalboards-core-service` (2 workers outside the
  CI), or the `pnpm test:<tool>` of a changed tool of `tools/` at the root.
- In `pedalboards-core-service`, `pnpm run check:screenshots` when the routes or the screenshot
  copies change.
- A smoke test added or changed: `pnpm run build`, then `pnpm exec playwright test <spec>` in
  `pedalboards-frontend`, both through `heavy.sh`; locally it runs Chromium alone, one worker.
- A build, with its `check:bundle`, only when the change can break it: a Vite or Wrangler
  configuration, a dependency, an import or an asset that only the build resolves.

Never run the whole CI locally, and wait for it in the background (`gh pr checks <pr> --watch`),
never in a loop. The CI runs, in each package (to reproduce a failing job, run its steps there):

- In `pedalboards-frontend`: `pnpm run lint`, `CI=true pnpm test`, `CI=true pnpm run build`,
  `pnpm run check:bundle`, `pnpm run check:dev-server`, `pnpm run test:smoke` (Chromium and
  WebKit).
- In `pedalboards-cms`: `pnpm run lint`, `CI=true pnpm test`, `CI=true pnpm run build`,
  `pnpm run check:bundle`, `pnpm run check:dev-server`.
- In `pedalboards-core-service`: `pnpm run lint`, `pnpm run check:screenshots`, `pnpm test`,
  `pnpm run build`, `pnpm run check:bundle`.
- In `tools`: `pnpm run lint`.
- At the root: `pnpm test:commit-messages`, `pnpm test:dev-server-check`, `pnpm test:live-check`,
  `pnpm test:audit-check`, `pnpm test:eslint-react`, then `pnpm audit --json > audit.json` and
  `pnpm check:audit-paths audit.json`, which fails when an advisory reaches a package through
  another project than `pedalboards-cms`.

- `check:bundle` and `test:smoke` read the build: run them after `pnpm run build`.
- `test:smoke` opens the build with Playwright, the API answered from `smoke/fixtures`: in
  Chromium and WebKit in the CI, in Chromium alone with one worker elsewhere, where
  `pnpm exec playwright install chromium` installs it once
  ([decision 0019](docs/decisions/0019-a-smoke-test-in-real-browsers.md)). A new API call of the
  pages it opens needs its answer in `smoke/fixture-api.mjs`.
- From the root, `pnpm test` runs every test suite, `pnpm lint` lints the frontend, the CMS, the
  core service and `tools/`, as the CI does, and `pnpm build` builds the frontend and the CMS;
  the bundle checks run in their package, and `pnpm test:smoke` runs the smoke test of the
  frontend. Each is a full run: leave it to the CI.

## Code

- Plain JavaScript (`.js`, `.jsx`, `.mjs`), no TypeScript. Document functions and types with
  JSDoc. Both apps type their props with JSDoc typedefs and have no `prop-types`
  ([decision 0009](docs/decisions/0009-redux-toolkit-and-hooks.md)).
- In the frontend and the CMS, one kebab-case folder per component (the root `App.jsx` aside):
  `index.jsx`, `index.test.jsx` and its `style.scss`, with its own `constants.js`, `utils.js`
  (and `utils.test.js`) and `hooks/useName/index.js` beside them. Pages follow the same layout
  in `src/pages`.
- In the frontend and the CMS, a helper shared across components goes in
  `src/utils/<name>/index.js` with its `index.test.js`; the calls to the API stay in
  `src/helpers/` and `src/services/`.
- In the frontend and the CMS, imports are grouped under comments such as `// Dependencies`,
  `// Components`, `// Hooks`, `// Services`, `// Constants`, `// Utils` and `// Style`.
- A page of the frontend renders its `<title>` with `buildPageTitle` and its `h1` with
  `tabIndex={-1}`, which takes the focus after a change of route.
- The stylesheets of the frontend and the CMS read every color, font, radius and timing from the
  custom properties of `pedalboards-frontend/src/styles/tokens.css` (`var(--pb-...)`), which hold
  the dark and the light theme, and the CMS also from its `src/styles/tokens-admin.css`: no raw
  color in a component.
- The stylesheets load each other with `@use` and `@forward`, never `@import`, and call the Sass
  modules (`math.div`, `map.get`), never the global functions: the Vite configurations make every
  Sass deprecation fail the build.
- Constants of a source file at module level, never inside a component or a function.
- A function of more than one argument takes one named-parameters object.
- The core service indents with tabs, the other apps with two spaces.
- Code, comments, commits, pull requests and docs are in English.

## Visible texts

- No em dash in the UI or the README.
- The owner's name is written `Issoufi ADAM`.
- The UI of both apps is in English: their pages declare `lang="en"`, and no element carries
  its own `lang`.

## Git

- Conventional Commits, checked by commitlint (`commitlint.config.mjs`), with a
  `Refs: PEDAL-<n>` trailer in the last paragraph. On a `PEDAL-<n>` branch, the
  `prepare-commit-msg` hook adds it.
- Fold `fixup!` commits before the merge, and rebase a work branch on `master` rather than
  merging `master` into it.
- A tool migration or a change of architecture adds, in the same pull request, a decision record
  in `docs/decisions/` (next free number) and a measured step in `docs/evolution.md`.
