# Ticket lifecycle

How an issue becomes a merged pull request. A reader follows the steps on the public
[issues](https://github.com/AIssoufi/pedalboards/issues) and
[pull requests](https://github.com/AIssoufi/pedalboards/pulls).

## 1. The issue

An issue holds its context, the problem with its evidence, a proposed solution and its acceptance
criteria, and a `Priority` (`P0` to `P3`) on the maintainer's private project board. Scope found
later is added as a comment that starts with "Added to this ticket" or "Added scope", as on
[#30](https://github.com/AIssoufi/pedalboards/issues/30).

## 2. The ticket session and its branch

The master session starts a ticket session on the ticket: a new Git worktree on a branch named
after the ticket (`PEDAL-47` for issue #47), started from `master`, and a cmux workspace of its
own. The session is told only `Traite le ticket PEDAL-47.`: it reads the issue, its comments and
the root `CLAUDE.md` for the rest.

## 3. The commits

The session makes small Conventional Commits. Each one ends with a `Refs: PEDAL-<n>` trailer,
which the `prepare-commit-msg` hook adds on a ticket branch and commitlint requires
([decision 0002](../decisions/0002-commit-message-checks.md)). Corrections are `fixup!` commits,
folded before the merge. To bring in the latest `master`, the session rebases its branch: a work
branch holds no merge commit.

## 4. The browser check and the tests

Before the pull request, the session runs the app of its worktree on its own port, checks each
acceptance criterion in a browser, and turns what it checked into tests (see
[Checks](checks.md)).

## 5. The pull request

The session opens a pull request against `master`. Its title is a Conventional Commit, its body
holds a summary, a test plan, the deviations it noted and `Closes #<n>`. A large ticket may take
two pull requests, as #30 did with [#76](https://github.com/AIssoufi/pedalboards/pull/76) and
[#78](https://github.com/AIssoufi/pedalboards/pull/78).

## 6. The checks

Each pull request runs two GitHub Actions workflows. `CI` runs the lint, the tests, the build,
the bundle check and the dev server check of the frontend and of the CMS, the lint, the tests, the
build and the bundle check of the core service, and the lint of `tools`. `Commit messages` tests
the commit message tools, then runs commitlint on every commit and on the title. Cloudflare Pages
builds a preview of the branch and posts its URL as a comment. A failure is fixed on the branch
by the session.

## 7. The merge

Once every check holds, the session merges its own pull request with a merge commit whose body is
only `Closes #<n>`, for instance `Merge pull request #80 from AIssoufi/PEDAL-72`, or `Refs #<n>`
for the first pull request of a ticket that takes two, as #76 did. The issue closes, and the
master removes the worktree. Cloudflare Pages deploys `master` to the live site, and Workers Builds
deploys the API from `master`.

A ticket that cannot merge, because of a blocking deviation or a failure the session cannot fix,
keeps its pull request open: the session publishes its deviations on `master` and tells the
master `WAITING:`.
