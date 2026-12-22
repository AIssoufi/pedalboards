# Headers, sitemap, icons and unknown paths

- [`pedalboards-frontend/public/_headers`](../../pedalboards-frontend/public/_headers) sets the
  headers that Pages sends with the site: `Strict-Transport-Security`, `X-Frame-Options`, a
  `Permissions-Policy`, a `Content-Security-Policy` that blocks what it does not allow and logs
  each violation in the console, and allows the script and the frame of Cloudflare Turnstile on
  the sign-in page, and a one-year `immutable` cache on `/assets/*`, whose file
  names hold a hash of their content. The Worker sends its own headers on `/api`: the CORS
  headers on the read routes, `X-Content-Type-Options: nosniff` everywhere, and
  `Cache-Control: public, max-age=60` on a successful read of the catalogue and on a plugin
  picture, `no-store` on everything else: errors, public boards, the account and admin routes.
- [`pedalboards-cms/public/_headers`](../../pedalboards-cms/public/_headers) sets the same headers
  for the admin, with `X-Robots-Tag: noindex`, `X-Content-Type-Options: nosniff` and
  `Referrer-Policy: same-origin`. Its policy also allows the pictures of the public site and
  the `blob:` address of the picture chosen in the form, which its preview shows.
- `robots.txt` names [`sitemap.xml`](../../pedalboards-frontend/public/sitemap.xml), which lists
  `/plugins` and the page of each plugin. Each page renders one canonical link on
  https://pedalboards.issoufi.fr with no query string, on a preview deployment too, so the
  filters and the pages of the list share one address for search engines.
- [`manifest.json`](../../pedalboards-frontend/public/manifest.json) gives the installed app the
  page color of the dark theme, `#0C0C0E`, 192 and 512 px icons of the logo mark on that color,
  and a 512 px maskable one, which launchers crop to their own shape. The tab icon,
  `favicon.svg`, with `favicon.ico` at 16, 32 and 48 px for the browsers that read no SVG, and
  the 180 px home screen icon of iOS, `apple-touch-icon.png`, show the same mark. They are copies
  of the files of the [logo package](../design/logo/README.md), and the tests of the frontend fail
  while an icon of `public/` differs from its file there. The one `theme-color` tag of
  [`index.html`](../../pedalboards-frontend/index.html) gives the address bar of phone browsers the
  page color of the theme shown, so that the bar continues the page: `#0C0C0E` in the dark
  theme, `#F5F4F0` in the light one. `public/theme-init.js` sets it before the first paint and the
  theme button at each switch, from `THEME_COLOR` of `src/utils/theme/constants.js`; a test fails
  when a color leaves `--pb-bg` of its theme, or when the tag starts with another color than the
  manifest.
- Pages answers an unknown path with `index.html`, so deep links such as `/plugin/<id>` load the
  app, which shows its missing page, marked `noindex`, for a path it has no route for and for a
  plugin id that the API answers with a 404. The exception is `/assets/`:
  [`pedalboards-frontend/public/assets/404.html`](../../pedalboards-frontend/public/assets/404.html)
  answers a missing file there with a 404. A tab opened before a deploy asks for chunks that the
  new build no longer has: when one fails to load, the app reloads the page once, to get the new
  build, and shows its error if the chunk fails again within a minute.
