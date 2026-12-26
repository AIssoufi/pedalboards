# Evolution

The tools and the architecture of the project over time, oldest first. Each step links the
decision record that explains it.

The figures of the eras before pnpm are counted from the files of the commit named in each table:
the `package.json` and npm lockfiles, the test files, and `npm audit --package-lock-only` run on
2026-10-20 on every era with the same advisory database. The advisories are the distinct GitHub
advisories of the four npm lockfiles. No build or test time is given for these eras: their apps
do not install on the Node.js versions in use today (`node-sass` 4 has no build for them), and
nothing recorded a time when they ran.

| Step | Result |
| --- | --- |
| [2018: three apps on Create React App 2, Express and MongoDB](evolution/three-apps-on-create-react-app.md) | Three React and Express apps, 30 direct dependencies, 9 tests and no CI |
| [2019: Redux in the frontend, then a pause](evolution/redux-in-the-frontend.md) | npm alone installs the apps: 4 lockfiles in place of 8, and 45 direct dependencies in place of 30 |
| [2026: a CI on Node.js 24, with Dart Sass](evolution/ci-and-dart-sass.md) | `npm ci` passes on Node.js 24, and 3 CI jobs check each pull request in 39 s |
| [Since 2026: pnpm workspace on Node.js 24](evolution/pnpm-workspace.md) | 1 lockfile in place of 4, and an install in 1.43 s in place of 12.59 s |
| [Since 2026: checked commit messages](evolution/commit-message-checks.md) | Every commit message is checked, for 0.33 s more on each commit |
| [Since 2026: deployed on Cloudflare, with a read-only API on D1](evolution/cloudflare-deployment.md) | The site is live, and the production advisories of the core service go from 30 to 0 |
| [Since 2026: the frontend on Vite and Vitest](evolution/frontend-vite-and-vitest.md) | The frontend builds in 0.48 s in place of 3.36 s |
| [Since 2026: the frontend on React 19](evolution/frontend-react-19.md) | React warnings of a test run go from 26 to 0, for 13.8 kB more of gzipped JavaScript |
| [Since 2026: the frontend linted with ESLint 9](evolution/frontend-eslint-9.md) | Lint problems of the frontend go from 99 to 0, checked in the CI |
| [Since 2026: the frontend on React Router 8](evolution/frontend-react-router-8.md) | React Router 5.3 gives way to version 8, for 6.2 kB more of gzipped JavaScript |
| [Since 2026: the frontend store on Redux Toolkit](evolution/frontend-redux-toolkit.md) | 20.7 kB less of gzipped JavaScript, and no audit advisory left in the frontend |
| [Since 2026: a lighter plugins page](evolution/lighter-plugins-page.md) | The layout shift of `/plugins` goes from 0.104 to 0, and its Lighthouse performance from 72 to 77 |
| [Since 2026: security headers and cached assets](evolution/security-headers-and-cache.md) | Four security headers on every page, and no request for the JS and the CSS on a repeat visit |
| [Since 2026: the core service off the jsdom of the CMS](evolution/core-service-jsdom.md) | Audit advisories of the core service go from 19 to 0, with the same Worker bundle |
| [Since 2026: the frontend on Font Awesome 7](evolution/frontend-font-awesome-7.md) | No `<style>` element left in the page, for 12.3 kB more of gzipped JavaScript |
| [Since 2026: the frontend styles on Sass modules](evolution/frontend-sass-modules.md) | Sass deprecation warnings of the frontend build go from 20 to 0, with the same CSS |
| [Since 2026: Node.js 26 LTS](evolution/node-26.md) | The project runs on Node.js 26 LTS, with no clear gain or loss of time |
| [Since 2026: the API and the tools linted with ESLint 9](evolution/api-and-tools-lint.md) | `pnpm lint` reads 174 files in place of 114, in 5.0 s in place of 2.2 s |
| [Since 2026: design tokens, self-hosted fonts and a theme switch](evolution/design-tokens-fonts-and-theme.md) | Two themes on CSS custom properties, and 110,948 B of fonts on a first visit |
| [Since 2026: the admin on Vite and React 19](evolution/admin-vite-and-react-19.md) | The CMS builds in 0.45 s in place of 4.45 s, and the workspace installs 555 packages in place of 1,809 |
| [Since 2026: a data router in the admin](evolution/admin-data-router.md) | The admin asks before the owner leaves a form with changes |
| [Since 2026: the admin routes behind Cloudflare Access](evolution/admin-routes-behind-access.md) | The deployed Worker gains 3 routes that change the catalogue, behind a token check |
| [Since 2026: the admin online](evolution/admin-online.md) | The admin is live on `admin.pedalboards.issoufi.fr`, with 7 security headers on every file |
| [Since 2026: member accounts on Better Auth](evolution/member-accounts.md) | Members sign in with GitHub, Google or an email link, and the Worker bundle doubles to 661,136 B gzipped |
| [Since 2026: link previews of the public pedalboards](evolution/link-previews.md) | Each public pedalboard has its own link preview, for 0.2 % more of Worker bundle |
| [Since 2026: the admin signs in through the site](evolution/admin-sign-in-through-the-site.md) | The admin takes the session of the site in place of the login of Cloudflare Access |
| [Since 2026: Sass deprecations fail the build](evolution/sass-deprecations-fail-the-build.md) | A deprecated Sass feature fails the build in place of printing a warning |
| [Since 2026: a smoke test in real browsers](evolution/smoke-test-in-real-browsers.md) | 10 tests run in Chromium and WebKit, and the CI workflow still takes 75 s |
| [Since 2026: resized copies of the plugin screenshots](evolution/resized-screenshots.md) | The largest contentful paint of `/plugins` goes from 11.0 s to 3.9 s |
| [Since 2026: the admin makes the copies of the images it uploads](evolution/copies-of-uploaded-images.md) | The card of an uploaded picture loads 13,056 B in place of 189,946 B |
| [Since 2026: targeted checks on the server, full suites in the CI](evolution/targeted-checks.md) | The frontend tests peak at 1.42 GB of memory on the server in place of 2.32 GB, and the CI takes as long as before |
| [Since 2026: the React apps linted with @eslint-react, on ESLint 10](evolution/eslint-react-on-eslint-10.md) | 48 more rules on each React file, in 14.8 s in place of 16.1 s |

## Add a step

Write it in a new file of [`docs/evolution/`](evolution), named after what it changes, with the
figures measured before and after, and add its line at the end of the table above.
