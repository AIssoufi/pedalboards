# Since 2026: targeted checks on the server, full suites in the CI

[All the steps](../evolution.md)

The agents ran every script of the CI on the owner's server before each pull request, on 4 threads
that every session of the fleet shares, while the CI ran them all again on each push
([#434](https://github.com/AIssoufi/pedalboards/issues/434)). A session now runs on the server the
lint of the package it changed, the tests that its changed files reach, a smoke test it touches in
Chromium alone, and a build only when the change can break it; the CI runs everything, as before.
Outside the CI, Vitest runs 2 test files at once and Playwright one test, in Chromium alone. The
`vmThreads` pool of the frontend and the CMS gets a memory limit of 512 MB a worker, and the
Smoke test job keeps the browsers in the cache of GitHub Actions.

| Figure | Before (`48436f7d`) | After |
| --- | --- | --- |
| Vitest workers on the server, by default | 3 | 2 |
| Smoke test on the server: browsers / workers | Chromium and WebKit / 2 | Chromium / 1 |
| Tests of the frontend on the server, 2 workers: time / peak memory | 29.5 s / 2.32 GB | 27.8 s / 1.42 GB |
| The same in the `threads` / `forks` pool | 200 s / 187 s | not used |
| Tests of the frontend / the CMS in the CI, Vitest duration | 16.4 / 8.0 s | 19.1 / 7.6 s |
| Smoke test job: browsers ready | 36 s | 30 s from the cache, 51 s to fill it |
| Smoke test job | 76 s | 76 s from the cache, 110 s to fill it |
| CI workflow, from its first job to its last | 86 s | 85 s |
| Runner time of the CI workflow | 257 s | 279 s |
| Tests of the frontend / the CMS, all passing | 3,866 / 1,813 | 3,887 / 1,818 |
| Dependencies | none added | the same |

The times on the server come from one run of each setting on 2026-12-16, on the Intel N150 of the
server with Node.js 24.24.0, while other sessions ran their own commands. The times of the CI are
the medians of the six runs on `master` before this step and of the three runs of its pull request
([#435](https://github.com/AIssoufi/pedalboards/pull/435)), the first of them filling the cache of
the browsers; a job lasts from its start to its end, and the workflow from the start of its first
job to the end of its last.

- The CI takes as long as before: the Core service job, the longest, sets its pace, and each job
  varies by 10 to 20 s from one run to the next. The tests of the frontend took from 15 to 21 s
  before this step and from 17 to 22 s after, so the memory limit costs at most a few seconds in
  the CI, where the default left each worker a third of the 16 GB of the runner.
- The cache saves the download of the browsers, 6 to 9 s; the system libraries of WebKit, which it
  does not hold, still take 23 to 38 s. The run that fills the cache also saves it, 4 s.
- The smoke tests themselves run as before in the CI. Four of the six runs before this step came
  before the tests of the plugin cards ([#431](https://github.com/AIssoufi/pedalboards/pull/431))
  and ran 12 to 20 s of them; the two after took 17 and 20 s, and the three of this step 21 to
  26 s, which weighs on the Smoke test job after this step.

Decision: [0022. Targeted checks on the server, full suites in the CI](../decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md)
