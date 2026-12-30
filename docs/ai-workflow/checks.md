# Checks

A ticket session checks its own change before it opens the pull request, then again before it
merges it. On the server, it checks what its change touches; the CI runs everything
([decision 0022](../decisions/0022-targeted-checks-locally-full-suites-in-the-ci.md)).

## In the browser

When something visible changes, the session runs the app of its worktree on its own port and
opens it in a headless browser with `playwright-cli`, in a browser session named after its
ticket. For each acceptance criterion, it acts as a visitor would, checks the result, takes
screenshots that it compares with the ticket and the design sources, and reads the console: no
new error and no failed request. It also tries the edges the ticket implies (an empty list, a long
text, a wrong input, the keyboard) and resizes the page for a change at a breakpoint. A pull
request with no visible change, such as a change of the docs, runs the real thing instead: the
command, the build or the workflow.

## Tests and conventions

What the session checked becomes tests: one per component and helper, with edge cases and bad
values, and for a bug a test that fails without the fix. Then it runs the checks of its change, as
the next section says.

The conventions it follows as it writes come from the root `AGENTS.md`,
[`docs/agents/frontend.md`](../agents/frontend.md) for the frontend and the CMS, and the coding
rules of the agents, for instance:

- the layout: one folder per component, shared helpers in `src/utils/<name>/`;
- the code: named constants at module level, named-parameter objects, readable conditions,
  JSDoc;
- the texts: English code and docs, no em dash in the UI or the README, the owner's name;
- the commits: Conventional Commits, the `Refs:` trailer, the ticket's scope and nothing else.

## On the server and in the CI

The owner's server runs every session of the fleet on 4 threads, while the CI runs every check
again on each push. So a session runs on the server only the checks of what it changed, with the
commands of the [`run-pedalboards`](../../.claude/skills/run-pedalboards/SKILL.md) skill:

- the lint of the package it changed;
- the tests that its changed files reach, with `pnpm vitest related --run <files>` in the
  frontend, the CMS or the core service, or the `node --test` suite of the tool of `tools/` it
  changed;
- `pnpm run check:screenshots` in the core service, when its routes or its screenshot copies
  change;
- a smoke test that it adds or changes, after a build, in Chromium alone;
- a build, with its bundle check, only when the change can break it: a Vite or Wrangler
  configuration, a dependency, or an import or an asset that only the build resolves.

Outside the CI, Vitest takes 2 workers, and Playwright one worker in Chromium alone. Each heavy
command, a build, the smoke test or a full suite, goes through the `heavy.sh` script of the
agents, which runs two of them at once on the whole server and makes the others wait.

The CI runs the rest on each push: every test suite, the builds, `check:bundle`,
`check:dev-server`, the smoke test in Chromium and WebKit and the audit of the dependencies. The
session never runs the whole CI again on the server, and it waits for the CI in the background,
never in a loop that holds it.

## What blocks a merge

- A red check: the `CI` or `Commit messages` workflow, or the Cloudflare Pages build.
- An acceptance criterion that failed in the browser and is not the subject of a non-blocking
  deviation.
- Missing tests for what the session checked, or a test that fails.
- A branch that does not hold the latest `master`: the session rebases it and waits for the
  checks again.
- A blocking deviation without an answer, an issue labelled `blocks-merge`: a choice that would
  lose or expose data, touch a secret or publish something hard to take back, or a ticket whose
  core cannot work without it (see [Deviations](ticket-lifecycle.md#deviations)).

Then the session does not merge: its pull request stays open, and it tells the master `WAITING:`
with the reason. It never merges past a red check, and never with `--admin`.
