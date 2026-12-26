# 2018: three apps on Create React App 2, Express and MongoDB

[All the steps](../evolution.md)

The project starts on 2018-11-05 as one React app, split on 2018-11-20 into three folders:
- `pedalboards-frontend` and `pedalboards-cms`: Create React App 2.1.1, React 16.6,
  React Router 4, styles in Sass compiled by `node-sass` 4;
- `pedalboards-core-service`: a REST API on Express 4 and the MongoDB driver 3, run with
  `nodemon` in development;
- the root `package.json` installs and starts the three apps with `concurrently`.

Each folder holds both an npm and a Yarn lockfile. In December 2018, Dockerfiles based on
`node:11.0.0` package each app, and the API moves from a local MongoDB to a hosted one. The apps
are deployed on Heroku, and nothing tests or builds them automatically.

| Figure | End of the era (`3a002239`, 2018-12-17) |
| --- | --- |
| Direct dependencies (root + frontend + CMS + core service) | 30 (1 + 11 + 11 + 7) |
| Lockfiles | 4 npm files of 39,271 lines, and 4 Yarn files of 20,887 lines |
| Packages in the npm lockfiles | 4,660 |
| Tests (frontend + CMS) | 9 (7 + 2), one per test file |
| Audit advisories, critical / high / moderate / low | 31 / 121 / 77 / 24 |
| CI | none |
