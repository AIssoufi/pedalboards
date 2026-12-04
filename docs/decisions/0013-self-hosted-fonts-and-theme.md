# 0013. Self-host the fonts of the redesign and set the theme before the first paint

- Date: 2026-12-04
- Status: Accepted

## Context

- The owner approved a redesign of the frontend, "studio dark", split into the issues that
  [#231](https://github.com/AIssoufi/pedalboards/issues/231) lists. Its first ticket lays the
  ground the others use:
  - three typefaces: Inter for the body (weights 400 to 600), Space Grotesk for the titles and
    the plugin names (500 to 700), JetBrains Mono for the values, versions and identifiers (500);
  - a dark theme by default, whatever the system prefers, and a light theme on demand, kept in
    `localStorage` under `pb-theme`, with no flash of the other theme on load.
- The Content Security Policy of `public/_headers` sets `default-src 'self'`,
  `script-src 'self'` and `style-src 'self'`: it refuses the stylesheets and the font files of
  Google Fonts, inline scripts, and `data:` URLs.
- Until now the frontend used the system fonts and one light theme, with its colors in five Sass
  variables of `src/styles/_colors.scss`.

## Decision

- **Fonts**: the variable fonts of `@fontsource-variable/inter`,
  `@fontsource-variable/space-grotesk` and `@fontsource-variable/jetbrains-mono` 5.3.0 (SIL Open
  Font License 1.1, no dependencies), imported by `src/index.jsx`. Vite emits their `woff2` files
  in `build/assets` under hashed names, which the site serves with the one year cache of
  `/assets/*`. One file per alphabet holds every weight, and its `unicode-range` makes the browser
  download only the alphabets a page shows: Latin for the English UI.
- **No inlined asset**: `build.assetsInlineLimit` is 0. Vite inlined the 2 kB file of the
  extended Cyrillic of JetBrains Mono as a `data:` URL, which Chromium refused once the policy was
  applied to a local preview. `check:bundle` now fails when a stylesheet of the build holds
  `data:`.
- **Tokens**: `src/styles/tokens.css` declares the colors of both themes, the fonts, the radii and
  the timing as custom properties, read by every component in place of `_colors.scss` and
  `_globals.scss`. Custom properties rather than Sass variables, since the theme changes while the
  page runs.
- **Theme**: `data-theme` on `<html>` names the theme shown. `public/theme-init.js`, a classic
  script that `index.html` loads in its `<head>`, sets it from `localStorage` before the first
  paint: dark when nothing, or no known theme, is saved, or when the storage is blocked. The
  `useTheme` hook follows the attribute with `useSyncExternalStore`, and the theme button of the
  header writes it and the storage. The attribute is the only source of the theme: no Redux
  slice, since the store only exists once the app has loaded, after that first paint.
- Made in the pull request of issue [#231](https://github.com/AIssoufi/pedalboards/issues/231).

## Alternatives considered

- **Google Fonts**: a request to another origin on each first visit, which hands the address of
  the visitor to Google, and two more origins in the policy (`fonts.googleapis.com`,
  `fonts.gstatic.com`).
- **One static file per weight** (`@fontsource/inter`...): for each alphabet, six files for the
  three weights of Inter and of Space Grotesk where the variable fonts need two. Only JetBrains
  Mono, used at one weight, could weigh less as a static file; it stays variable so that the three
  fonts load the same way.
- **The `woff2` files copied into `src/`**: the same bytes, but updated by hand and without the
  license file that each package carries.
- **An inline script allowed by its hash in the policy**: no request, but the hash in
  `public/_headers` would have to change with every edit of the script in `index.html`. The
  separate file costs one request of 764 bytes, which the browser makes while it reads the
  `<head>`, alongside the script of the app.
- **Following `prefers-color-scheme`**: the owner chose the dark theme for every first visit.

## Consequences

| Figure | Before (`bc021e4b`) | After |
| --- | --- | --- |
| Frontend JavaScript, raw / gzipped | 404,826 / 123,763 B | 406,247 / 124,348 B |
| Frontend CSS, raw / gzipped | 35,139 / 6,021 B | 45,708 / 7,999 B |
| Font files in the build | none | 16 files, 352,696 B |
| Latin font files: Inter / Space Grotesk / JetBrains Mono | none | 48,256 / 22,288 / 40,404 B |
| Script run before the first paint | none | `theme-init.js`, 764 B |
| Frontend direct dependencies | 23 (8 + 15 dev) | 26 (11 + 15 dev) |

- The CSS grows by the `@font-face` rules of every alphabet; a browser only downloads the files of
  the alphabets it shows. The plugins page uses Inter and Space Grotesk, a plugin page JetBrains
  Mono too, so a first visit of both downloads 110,948 bytes of fonts, cached for a year.
- With `font-display: swap`, the text shows in the system font until its font loads, then
  switches: on a first visit the text may move once.
- The key and the themes are written both in `src/utils/theme/constants.js` and in
  `public/theme-init.js`, which Vite copies without bundling it; `src/theme-init.test.js` runs the
  script against the constants, so a change on one side only fails the tests.
