# 2019: Redux in the frontend, then a pause

[All the steps](../evolution.md)

In June 2019, the frontend moves to React 16.8 and manages its state with Redux (`react-redux`,
`redux-thunk`, `reselect`) and higher-order components from `recompose`, its components are
regrouped into `components/` and `pages/`, and both React apps add the Airbnb ESLint config. The
Yarn lockfiles are deleted, so npm alone installs the apps. In December 2019, Dependabot bumps
`lodash` and `mixin-deep`, and the repository then gets no commit until October 2026.

| Figure | Before (`3a002239`, 2018-12-17) | After (`7e3f5272`, 2019-12-28) |
| --- | --- | --- |
| Direct dependencies | 30 | 45 (1 + 22 + 15 + 7) |
| Lockfiles | 8 files (4 npm, 4 Yarn), 60,158 lines | 4 npm files, 42,482 lines |
| Packages in the npm lockfiles | 4,660 | 5,031 |
| Tests (frontend + CMS) | 9 (7 + 2) | 9 (7 + 2) |
| Audit advisories, critical / high / moderate / low | 31 / 121 / 77 / 24 | 30 / 120 / 75 / 25 |

The [next step](ci-and-dart-sass.md) came because, in 2026, the apps no longer installed on the current Node.js LTS, and
no CI would have said so.
