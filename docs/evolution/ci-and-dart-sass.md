# 2026: a CI on Node.js 24, with Dart Sass

[All the steps](../evolution.md)

The frontend and the CMS compile their styles with Dart Sass in place of `node-sass`, and a GitHub
Actions workflow installs, tests and builds the three apps on Node.js 24 for every pull request.
On the same day, the core service stops holding its database URL in its `start` script: it reads
it from the environment, documented in `.env.example`
([#23](https://github.com/AIssoufi/pedalboards/pull/23)).

| Figure | Before (`7e3f5272`) | After (`638b73b6`) |
| --- | --- | --- |
| `npm ci` of the frontend and the CMS on Node.js 24 | fails | passes |
| Checks on a pull request | none | 3 CI jobs |
| Tests run on a pull request | 0 | 9 (7 + 2), plus a start check of the core service |
| CI run, whole workflow | none | 39 s |
| Lockfiles | 4 npm files, 42,482 lines | 4 npm files, 41,965 lines |
| Packages in the npm lockfiles | 5,031 | 4,981 |
| Compiled CSS of the frontend and the CMS | reference | byte-identical |
| Audit advisories, critical / high / moderate / low | 30 / 120 / 75 / 25 | 30 / 118 / 73 / 25 |

Decisions:
- [0003. Compile the styles with Dart Sass in place of node-sass](../decisions/0003-dart-sass-in-place-of-node-sass.md)
- [0004. Install, test and build the three apps in a GitHub Actions CI](../decisions/0004-github-actions-ci.md)
