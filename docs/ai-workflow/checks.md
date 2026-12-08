# Checks

A ticket session checks its own change before it opens the pull request, then again before it
merges it.

## In the browser

When something visible changes, the session runs the app of its worktree on its own port and
opens it in a cmux browser split. For each acceptance criterion, it acts as a visitor would,
checks the result, takes screenshots that it compares with the ticket and the design sources,
and reads the console: no new error and no failed request. It also tries the edges the ticket
implies (an empty list, a long text, a wrong input, the keyboard) and narrows the pane for a
change at a breakpoint. A pull request with no visible change, such as a change of the docs, runs
the real thing instead: the command, the build or the workflow.

## Tests and conventions

What the session checked becomes tests: one per component and helper, with edge cases and bad
values, and for a bug a test that fails without the fix. Then it runs the scripts of the CI that
the root [`CLAUDE.md`](../../CLAUDE.md) lists.

The conventions it follows as it writes come from the root `CLAUDE.md` and the coding rules of the
agents, for instance:

- the layout: one folder per component, shared helpers in `src/utils/<name>/`;
- the code: named constants at module level, named-parameter objects, readable conditions,
  JSDoc;
- the texts: English code and docs, no em dash in the UI or the README, the owner's name;
- the commits: Conventional Commits, the `Refs:` trailer, the ticket's scope and nothing else.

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
