# 0022. Targeted checks on the server, full suites in the CI

- Date: 2026-12-16
- Status: Accepted

## Context

- The agents of this repository run on the owner's server, an Intel N150 with 4 threads and
  15 GB of memory, beside the sessions of his other repositories: the super master, seven
  masters, the designer and up to four ticket sessions. In the week before 2026-12-16, the heavy
  commands of the whole fleet (test suites, builds, browser tests) ran for 6.6 hours, 0.7 of them
  three to five at once, each one slowing the others. Most of them ran again what the CI runs on
  every push.
- The root `CLAUDE.md` asked a ticket session to run every script of the CI before its pull
  request, and Vitest and Playwright took as many workers as they found threads.
- The frontend and the CMS run their tests in the `vmThreads` pool of Vitest
  ([0006](0006-vite-and-vitest.md)): each worker keeps the modules of every test file it ran until
  its memory limit, which defaults to the memory of the machine divided by the workers, 7.6 GB with
  2 workers on the server. The tests of the site reached 2.3 GB there.
- The Smoke test job of the CI ([0019](0019-a-smoke-test-in-real-browsers.md)) downloaded
  Chromium and WebKit and installed the system libraries of WebKit on every run: 36 s of its 76 s,
  the medians of the six runs on `master` before this decision.
- The owner asked for an audit of the server on 2026-12-16. The super master decided, with his
  delegation, that a session checks on the server what its change touches and leaves the full
  suites to the CI, with the same rule in every repository
  ([#434](https://github.com/AIssoufi/pedalboards/issues/434)).

## Decision

- On the server, a session runs the lint of the package it changed, the tests that its changed
  files reach (`pnpm vitest related --run <files>`, or the `node --test` suite of a changed tool),
  `check:screenshots` when the routes of the core service change, a smoke test it adds or
  changes, and a build only when the change can break it. Each heavy command, a build, the smoke
  test or a full suite, goes through the `heavy.sh` script of the agents, which runs two of them at
  once on the whole server. The CI runs every suite, the builds, the bundle and dev server checks,
  the smoke test in both browsers and the audit, and a session never runs it all again on the
  server.
- Outside the CI, when `CI` is unset or empty, Vitest runs 2 test files at once in the frontend,
  the CMS and the core service, and Playwright runs the smoke test in Chromium alone, one test at a
  time. The CI keeps the defaults of Vitest and Playwright, and both browsers. The root
  `pnpm test` no longer sets `CI=true`, a leftover of the watch mode of Create React App, so that a
  full run on the server takes these settings too.
- The frontend and the CMS keep the `vmThreads` pool, with a memory limit of 512 MB for each
  worker: past it, Vitest replaces the worker between two test files.
- The Smoke test job keeps the browsers in the cache of GitHub Actions, keyed on the Playwright
  version of the lockfile, which pins their builds, and downloads them only when that version
  changes. It still installs the system libraries of WebKit on each run.

## Alternatives considered

- **The `threads` or `forks` pool**, which creates jsdom for each test file: measured on the
  server with 2 workers, the tests of the site took 200 s with `threads` and 187 s with `forks`,
  against 29 s with `vmThreads`, for a peak of 0.7 GB, and 0.35 GB a process, against 2.3 GB: six
  to seven times slower. Rejected.
- **Another memory limit**: on the same run, 1 GB left the peak at 2.0 GB, and 256 MB brought it
  to 0.95 GB but took 34 s instead of 28 s, since each new worker compiles the modules again.
  512 MB brought it to 1.4 GB in 28 s. Kept.
- **The smoke test job in the Playwright container**, as chess runs its browser tests: the image
  ships the browsers and their libraries, but chess takes 20 to 28 s to start it, after a job of
  its own that reads the Playwright version for its tag, against about 30 s of system libraries
  here. No clear gain for one more job. Rejected.
- **Every check on the server, as before**: it ran each suite twice, once here and once in the CI,
  and filled the 4 threads when two sessions did it at once. Rejected.
- **No test on the server**: each fix would wait for a round trip to the CI, and the browser check
  needs the worktree. Rejected.
- **WebKit on the server too**: the CI runs it on every push, and a WebKit failure is reproduced on
  demand with `CI=true pnpm run test:smoke`. Rejected.

## Consequences

- A ticket session runs a few related tests and lint on the server, and the CI is the only place
  where every check runs: a failure that the related tests miss shows in the pull request, before
  the merge.
- A full run of Vitest on the server takes longer with 2 workers, but leaves the other two threads
  to the other sessions; the CI runs at its own speed.
- A test of the Vite configurations and one of the Playwright configuration pin these settings,
  so that a change of them shows in a pull request.
- The first run of the Smoke test job after a new Playwright version fills the cache; the next
  ones restore it (measured in [`docs/evolution/targeted-checks.md`](../evolution/targeted-checks.md)).
- `CLAUDE.md`, the README, the development guide and [`docs/ai-workflow/`](../ai-workflow/checks.md)
  describe the checks on the server and in the CI.
