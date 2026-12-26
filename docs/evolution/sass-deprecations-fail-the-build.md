# Since 2026: Sass deprecations fail the build

[All the steps](../evolution.md)

Both apps load their styles with `@use` and `@forward` only: the site since [its own step](frontend-sass-modules.md) above,
and the admin since it left Create React App
([#263](https://github.com/AIssoufi/pedalboards/issues/263)), which removed its 8 `@import` rules
and the 24 Sass deprecation warnings of its build. Their Vite configurations now make fatal every
deprecation that the installed Sass reports
([#55](https://github.com/AIssoufi/pedalboards/issues/55)), so that a deprecated feature fails the
build, the dev server and the CI rather than printing a warning that the next ones would hide. An
update of Sass that deprecates a feature of the styles fails in its own pull request. The tool
stays Dart Sass, so this step has no decision record.

Measured on 2026-12-08 with `CI=true pnpm run build` in each app, base and branch in turn, and
`CI=true pnpm test` on the branch: the base runs the same tests, less the two new files.

| Figure | Before (`9a8d9187`) | After |
| --- | --- | --- |
| `@import` rules in `src`, site / admin | 0 / 0 | the same |
| Sass deprecation warnings of the build, site / admin | 0 / 0 | the same |
| A stylesheet with `@import`, a global built-in function or a division with `/` | builds, with a warning | fails the build |
| Built CSS, SHA-1 of `index` and `pedalboard-details` of the site, `index` of the admin | `48c53312` / `d4ce39c7` / `03865183` | the same |
| Tests of the site / the admin, all passing | 3,616 / 1,686 | 3,622 / 1,692 |

- Each app gains six tests in `vite.config.test.mjs`: Sass, given the options of the Vite
  configuration, compiles a stylesheet that loads a partial with `@use`, a plain one and an empty
  one, and refuses `@import`, a global built-in function and a division with `/`.
