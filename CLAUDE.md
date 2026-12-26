# Pedalboards

A catalogue of audio plugins: a pnpm workspace of three apps and `tools`, on Node.js 26 (`.nvmrc`).

- `pedalboards-frontend`: the catalogue, Vite, React and Redux Toolkit. Cloudflare Pages deploys it
  from `master` to https://pedalboards.issoufi.fr.
- `pedalboards-cms`: the admin panel, Vite and React, without Redux. Cloudflare Pages deploys it
  from `master` to https://admin.pedalboards.issoufi.fr.
- `pedalboards-core-service`: the API, Express 5 in a Cloudflare Worker, on D1 and R2.
- `tools/`: the checks of the repository and the React lint rules that both apps import.

## Checks

- Locally, check only what the change touches, and never run the whole CI: it runs everything on
  each push, and the server shares its 4 threads between every session.
- Run each heavy command (a build, the smoke test, a full suite) through
  `~/.claude/skills/verify-and-merge/scripts/heavy.sh <command>`, in the background.
- Wait for the CI in the background (`gh pr checks <pr> --watch`), never in a loop.

## Code

- Plain JavaScript (`.js`, `.jsx`, `.mjs`), no TypeScript. Document functions and types with
  JSDoc; both apps type their props with JSDoc typedefs, without `prop-types`.
- Constants of a source file at module level, never inside a component or a function.
- A function of more than one argument takes one named-parameters object.
- The core service indents with tabs, the other apps with two spaces.
- Code, comments, commits, pull requests and docs are in English.

In the frontend and the CMS:

- One kebab-case folder per component (the root `App.jsx` aside): `index.jsx`, `index.test.jsx`
  and its `style.scss`, with its own `constants.js`, `utils.js` (and `utils.test.js`) and
  `hooks/useName/index.js` beside them. Pages follow the same layout in `src/pages`.
- A helper shared across components goes in `src/utils/<name>/index.js` with its
  `index.test.js`; the calls to the API stay in `src/helpers/` and `src/services/`.
- Imports are grouped under comments: `// Dependencies`, `// Components`, `// Hooks`,
  `// Services`, `// Constants`, `// Utils`, `// Style`.
- A page of the frontend renders its `<title>` with `buildPageTitle` and its `h1` with
  `tabIndex={-1}`, which takes the focus after a change of route.
- Every color, font, radius and timing comes from the custom properties (`var(--pb-...)`) of
  `pedalboards-frontend/src/styles/tokens.css`, which hold the dark and the light theme, and in
  the CMS also from its `src/styles/tokens-admin.css`: no raw color in a component.
- Stylesheets use `@use` and `@forward`, never `@import`, and the Sass modules (`math.div`,
  `map.get`), never the global functions: a Sass deprecation fails the build.

## Visible texts

- No em dash in the UI or the README. The owner's name is written `Issoufi ADAM`.
- The UI of both apps is in English: their pages declare `lang="en"`, and no element carries its
  own `lang`.

## Git

- Conventional Commits with a `Refs: PEDAL-<n>` trailer in the last paragraph, checked by
  commitlint. On a `PEDAL-<n>` branch, a hook adds the trailer.
- Fold `fixup!` commits before the merge, and rebase a work branch on `master` rather than
  merging `master` into it.
- A tool migration or a change of architecture adds, in the same pull request, a decision record
  in `docs/decisions/` (next free number) and a measured step in a new file of
  `docs/evolution/`, listed last in `docs/evolution.md`.

## Read before

- Installing, running, testing or building, or reproducing a CI job: skill `run-pedalboards`.
- Building a screen from a design: the mockups and the design system, two private design artifacts
  of the project, their only source. Never copy one into the repository, nor link to it.
- The reasons behind the screens of the accounts, and the codes such as P8 or C3 in the comments:
  `docs/decisions/0024-design-decisions-of-the-member-accounts.md`.
- Changing a tool or the architecture: the records of `docs/decisions/`.
- Signing in, roles and the admin routes: `docs/decisions/0017-member-accounts-and-plugin-authors.md`.
- How the agents work here: `docs/ai-workflow/overview.md`.
