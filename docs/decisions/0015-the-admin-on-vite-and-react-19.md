# 0015. Rebuild the admin on Vite and React 19, with the design of the site

- Date: 2026-12-05
- Status: Accepted

## Context

- The CMS ran on Create React App 2.1.1 (`react-scripts`: webpack 4, Babel 7, Jest 23 and
  `webpack-dev-server` 3), with React 16, React Router 4, `prop-types`, the tooltips of
  `react-tippy` 1 and Font Awesome 5. Create React App has been deprecated since February 2025.
- On the Node.js 26 that [0011](0011-node-26-lts.md) pins:
  - its development server did not start (`No such module: http_parser`);
  - its build needed `NODE_OPTIONS=--openssl-legacy-provider` and Dart Sass under the
    `node-sass` name ([0003](0003-dart-sass-in-place-of-node-sass.md));
  - its absolute imports relied on the `NODE_PATH=src/` of a `.env` file.
- The workspace carried settings for it alone: `extendNodePath: false`, a `hoistPattern` that kept
  ESLint out of the hoisted folder, which the preflight check of Create React App refuses, the
  `packageExtensions` of `react-tippy`, and Dependabot ignore rules for its tooling. It had no
  lint ([#87](https://github.com/AIssoufi/pedalboards/issues/87)).
- `react-scripts` 2 brought nearly every advisory of the workspace.
- [0014](0014-put-the-admin-online.md) puts the admin online behind Cloudflare Access, and the
  handoff of its redesign draws it with the tokens, the fonts and the theme button of the site:
  a side bar on a computer, a bar at the top with a menu button on a phone.

## Decision

- The CMS takes the stack of the frontend ([0006](0006-vite-and-vitest.md),
  [0008](0008-eslint-flat-config.md), [0013](0013-self-hosted-fonts-and-theme.md)):
  - Vite 8 and `@vitejs/plugin-react` serve and build it, on port 3002 with `strictPort`, into
    the `build` folder;
  - Vitest 5 runs its tests in jsdom with the `vmThreads` pool, and Testing Library renders them
    with React 19;
  - React and React DOM 19, React Router 8 and Font Awesome 7 replace React 16, React Router 4
    and Font Awesome 5;
  - ESLint 9 lints it with a copy of the flat config of the frontend, and the CI runs it with the
    dev server check.
- The CMS imports from the frontend, declared as the workspace package `pedalboards-frontend`,
  what both apps must keep identical: `src/styles/tokens.css` and the theme button with its hook.
  A small Vite plugin of its config serves the `favicon.ico` and `theme-init.js` of the frontend
  in development, emits them into the build, and adds the script to the `<head>`, so the saved
  theme applies before the first paint, as on the site. `resolve.dedupe` keeps one copy of React,
  React DOM and React Router in the bundle.
- `src/styles/tokens-admin.css`, from the handoff, adds the colors of the delete actions, the
  errors and the confirmations, in both themes.
- No Redux: each page keeps its own state, and nothing is shared between pages yet.
- The routes follow the mockup: `/plugins`, `/plugins/new` and `/plugins/:id/edit`, inside a
  layout route that draws the side bar; any other address redirects to `/plugins`. The side bar
  replaces the old header, its fake user and its dead sign-out button
  ([#196](https://github.com/AIssoufi/pedalboards/issues/196)); its Sign out link opens
  `/cdn-cgi/access/logout`. The Admin Panel link of the site now opens `/plugins` instead of
  `/login`.
- The environment variables take the `VITE_` prefix. `.env.production` leaves
  `VITE_CORE_SERVICE` empty, so the CMS calls the API on its own origin, as 0014 routes it, and
  sets `VITE_FRONTEND` to the live site
  ([#86](https://github.com/AIssoufi/pedalboards/issues/86)).
- The code moves as it is, with only what the new stack needs: relative imports, JSDoc typedefs in
  place of `propTypes` (as [0009](0009-redux-toolkit-and-hooks.md) did for the frontend), the
  native `title` in place of the `react-tippy` tooltips, the router hooks in place of the
  `location` and `match` props, and the styles on the tokens. The form stays a class component:
  its rebuild is [#265](https://github.com/AIssoufi/pedalboards/issues/265).
- The pull request removes `react-scripts`, `http-proxy-middleware` and `src/setupProxy.js`,
  `src/serviceWorker.js`, the `.env` of `NODE_PATH`, `.eslintrc.js`, `public/manifest.json`, the
  `node-sass` alias, the OpenSSL flag, the three workspace settings and the Dependabot ignore
  rules above, and the `allowBuilds` entries of `core-js`, `core-js-pure` and `fsevents`, which no
  package installs any more.
- Made in the pull request of issue [#263](https://github.com/AIssoufi/pedalboards/issues/263),
  which closes [#45](https://github.com/AIssoufi/pedalboards/issues/45).

## Alternatives considered

- **`react-scripts` 5**: it fixes the Node.js errors with webpack 5, but it is deprecated too and
  keeps Jest 27 and most of the advisories.
- **The admin as routes of the frontend**: one app to build, but its code would ship with the
  site, or as chunks that every visitor could load, while 0014 serves it on its own host behind
  Access.
- **Copies of the tokens and the theme button in the CMS**: no import across apps, but two copies
  to keep in step, which would drift with each change of the design.
- **A shared package for the design** (`packages/ui`): the cleanest boundary, but a fourth package
  with its own config for two files and one component. The import from the frontend can move there
  once more is shared.
- **Rewrite the pages now, to the mockup**: one pull request too large to review. The list, the
  form, the delete dialog and the states come in #264 to #267, on this base.

## Consequences

| Figure | Before (`4500ca96`) | After |
| --- | --- | --- |
| Development server on Node.js 26 | fails (`No such module: http_parser`) | starts, checked in the CI |
| Lint | none | ESLint 9, no warning, in the CI |
| CMS build, median of 3 | 4.45 s | 0.45 s |
| JavaScript, raw / gzipped | 265,615 B / 79,841 B (3 files) | 369,521 B / 110,898 B (1 file) |
| CSS, raw / gzipped | 21,832 B / 3,413 B (2 files) | 44,318 B / 7,408 B (1 file) |
| Font files in the build | none, system fonts | 16 files, 352,696 B, those of the site |
| Tests, all passing | 300 (Jest 23) | 338 (Vitest 5) |
| Test run, median of 3 | 2.88 s | 1.20 s |
| Direct dependencies of the CMS | 15 (11 + 4 dev) | 24 (10 + 14 dev) |
| Packages installed in the workspace | 1,809 | 555 |
| Install after deleting `node_modules`, median of 3 | 1.82 s | 1.03 s |
| Workspace advisories, critical / high / moderate / low | 30 / 122 / 79 / 32 | 1 / 3 / 2 / 0 |
| CMS advisories, critical / high / moderate / low | 29 / 119 / 77 / 32 | 1 / 2 / 2 / 0 |

- Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, by one
  script run on both checkouts. The sizes are those of `wc -c` and `gzip -c`, and the advisories
  those of `pnpm audit`, counted for the CMS on the paths that start from it.
- The JavaScript grows by 31 KB gzipped: React DOM 19 and React Router 8 are larger than React
  DOM 16 and React Router 4, and the side bar, the theme button and its hook come in. The admin
  serves one person, behind Access, and loads once per visit.
- The fonts are the files of the site: a browser downloads only the subsets that a page uses.
- The advisories left come from the ESLint of the development tools (`cross-spawn` and
  `minimatch`, through `eslint` and `eslint-plugin-import-x`) and from the `ws` of `miniflare`,
  through the tests of the core service. The frontend and `tools` had them already.
- The tests rise from 300 to 338: the side bar, its menu, the layout, the routes, the page
  template and the address helpers are new; the tests of the old header and of the manifest
  leave with them.
- The CMS installs its packages from the versions that the frontend already locks: the install
  downloaded none.
