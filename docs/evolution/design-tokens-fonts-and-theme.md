# Since 2026: design tokens, self-hosted fonts and a theme switch

[All the steps](../evolution.md)

The first step of the "studio dark" redesign
([#231](https://github.com/AIssoufi/pedalboards/issues/231)). The colors, the fonts, the radii and
the timing of both themes become CSS custom properties in `src/styles/tokens.css`, which replace
the Sass variables of `_colors.scss` and `_globals.scss`; every component reads them, so the
current screens wear the new look until the next tickets rebuild them. Inter, Space Grotesk and
JetBrains Mono come from `@fontsource-variable` packages that Vite bundles with the site. The site
is dark by default; the button of the header switches to light, and `public/theme-init.js` sets
the saved theme before the first paint.

Measured on 2026-12-04 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, from
`CI=true pnpm run build`. The sizes sum the files of `build/assets`, gzipped at level 9.

| Figure | Before (`bc021e4b`) | After |
| --- | --- | --- |
| Frontend JS, raw / gzipped | 404,826 / 123,763 B | 406,247 / 124,348 B |
| Frontend CSS, raw / gzipped | 35,139 / 6,021 B | 45,708 / 7,999 B |
| Font files in the build | none | 16 files, 352,696 B |
| Fonts a first visit of the plugins page and a plugin page downloads | none | 110,948 B |
| Script run before the first paint | none | `theme-init.js`, 764 B |
| Frontend direct dependencies | 23 (8 + 15 dev) | 26 (11 + 15 dev) |
| Tests of the frontend, all passing | 1,015 | 1,107 |
| Workspace audit advisories, critical / high / moderate / low | 30 / 118 / 78 / 32 | the same |

Decision: [0013. Self-host the fonts of the redesign and set the theme before the first paint](../decisions/0013-self-hosted-fonts-and-theme.md)
