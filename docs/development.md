# Development guide

The details behind the [README](../README.md), one file per question. The conventions that
contributors and coding agents follow are in [`CLAUDE.md`](../CLAUDE.md). The routes of the API,
its data and its scripts are in the [README of the API](../pedalboards-core-service/README.md).

| File | Read it when |
| --- | --- |
| [Run the apps locally](development/run-locally.md) | You start an app, look for a script of the root, add a package to an app or change the version of Node.js |
| [Commit messages](development/commit-messages.md) | You write a commit, or a hook or the CI refuses its message |
| [Continuous integration](development/ci.md) | A job of the CI fails, or you want to know what it runs |
| [Smoke test](development/smoke-test.md) | You run, change or debug the test of the frontend in real browsers |
| [Live check](development/live-check.md) | The hourly check of the live site fails, or a route must join it |
| [Dependencies](development/dependencies.md) | Dependabot opens a pull request, or the audit of the CI fails |
| [React lint rules](development/react-lint-rules.md) | You change the lint of the React code, or wonder where a rule comes from |
| [Provider lint rules](development/provider-lint-rules.md) | The lint refuses an import of Cloudflare, Better Auth, Resend or Turnstile, or you add an outside provider |
| [Deployment](development/deployment.md) | You want to know how the site, the API and the admin are built and deployed |
| [Headers, sitemap, icons and unknown paths](development/served-files.md) | You change a header, the cache, the icons, the sitemap or what an unknown path answers |
| [Online admin](development/online-admin.md) | You set up the pictures bucket or the Pages project of the admin, or check that the admin is closed to visitors |
| [Undo a change](development/undo-a-change.md) | A mistake must leave the database, or a deleted plugin must come back with its picture |
| [Member accounts](development/sign-in-settings.md) | You set up GitHub, Google, Resend, Turnstile or a secret of the sign-in, or give the owner role |
| [Reports of public boards and plugins](development/reports.md) | Somebody reports a public board or a plugin |
