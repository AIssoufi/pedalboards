# Rules of the frontend and the CMS

They hold in `pedalboards-frontend` and `pedalboards-cms`, on top of the rules of the root
[`AGENTS.md`](../../AGENTS.md).

## Code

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

- The UI of both apps is in English: their pages declare `lang="en"`, and no element carries its
  own `lang`.
