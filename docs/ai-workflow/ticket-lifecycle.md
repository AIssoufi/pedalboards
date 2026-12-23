# Ticket lifecycle

How an issue becomes a merged pull request. A reader follows the steps on the public
[issues](https://github.com/AIssoufi/pedalboards/issues) and
[pull requests](https://github.com/AIssoufi/pedalboards/pulls).

## 1. The issue

An issue holds its context, the problem with its evidence, a proposed solution and its acceptance
criteria, and a `Priority` (`P0` to `P3`) on the maintainer's private project board. Scope found
later is added as a comment that starts with "Added to this ticket" or "Added scope", as on
[#30](https://github.com/AIssoufi/pedalboards/issues/30).

The issues are the only home of the tickets and of the backlog. A new design brings its own: the
designer announces the package with an issue labelled `design-package` and puts its screens in the
mockups of the project, a private design artifact; a session opens one issue per ticket of the
package, then closes the issue of the package. Nothing is copied into the repository
([the designer's guide](../deviations/README.md), "Livrer un nouveau paquet").

## 2. The ticket session and its branch

The master session starts a ticket session on the ticket: a new Git worktree on a branch named
after the ticket (`PEDAL-47` for issue #47), started from `master`, and a window of its own in the
tmux session `fleet` of the owner's server, named after the ticket. The session is told only
`Traite le ticket PEDAL-47.`: it reads the issue, its comments and the root `CLAUDE.md` for the
rest.

## 3. The commits

The session makes small Conventional Commits. Each one ends with a `Refs: PEDAL-<n>` trailer,
which the `prepare-commit-msg` hook adds on a ticket branch and commitlint requires
([decision 0002](../decisions/0002-commit-message-checks.md)). Corrections are `fixup!` commits,
folded before the merge. To bring in the latest `master`, the session rebases its branch: a work
branch holds no merge commit.

## 4. The browser check and the tests

Before the pull request, the session runs the app of its worktree on its own port, checks each
acceptance criterion in a headless browser, turns what it checked into tests, and runs the checks
that its change touches, leaving the full suites to the CI (see [Checks](checks.md)).

## 5. The pull request

The session opens a pull request against `master`. Its title is a Conventional Commit, its body
holds a summary, a test plan, the deviation issues it opened (see [Deviations](#deviations)), and
`Closes #<n>` for the ticket and for each deviation it applied. A large ticket may take
two pull requests, as #30 did with [#76](https://github.com/AIssoufi/pedalboards/pull/76) and
[#78](https://github.com/AIssoufi/pedalboards/pull/78).

## 6. The checks

Each pull request runs two GitHub Actions workflows. `CI` runs the lint, the tests, the build,
the bundle check and the dev server check of the frontend and of the CMS, the lint, the tests, the
build and the bundle check of the core service, the lint of `tools`, the audit of the dependencies
and the smoke test of the frontend in Chromium and WebKit. `Commit messages` tests the commit
message tools, then runs commitlint on every commit and on the title. Cloudflare Pages builds a
preview of the branch and posts its URL as a comment. These are the full checks, which the session
does not run again on the server: it waits for them in the background, then fixes a failure on
the branch.

## 7. The merge

Once every check holds, the session merges its own pull request with a merge commit whose body is
only `Closes #<n>`, for instance `Merge pull request #80 from AIssoufi/PEDAL-72`, or `Refs #<n>`
for the first pull request of a ticket that takes two, as #76 did. The issue closes, and the
master removes the worktree. Cloudflare Pages deploys `master` to the live site, and Workers Builds
deploys the API from `master`.

A ticket that cannot merge, because of a blocking deviation or a failure the session cannot fix,
keeps its pull request open, and the session tells the master `WAITING:` with the reason. Its
deviations are already on GitHub, where the designer and the owner see them.

## Deviations

Whatever a session has to decide alone, at any step, becomes a deviation: a GitHub issue labelled
`deviation`, opened as a sub-issue of its ticket, such as
[#358](https://github.com/AIssoufi/pedalboards/issues/358) for `PEDAL-356`. It is written in
French, for the designer and the owner who answer it: what the ticket, the design or the docs say,
what is missing or contradictory, what the code does meanwhile, and one question. The session
builds the choice that is cheapest to undo and goes on. A problem found outside the ticket becomes
a deviation the same way.

Its labels carry its state:

| Label | Meaning |
| --- | --- |
| `needs-designer` | Waits for the designer: a text, a color, a state that no design shows |
| `needs-owner` | Waits for the owner: a secret, an account, a permission, a product decision |
| `blocks-merge` | No choice is safe to merge without the answer: the pull request of the ticket waits for it |

The designer or the owner answers with a comment that holds a `Décision :` line, then either
closes the issue, when the provisional choice stays, or removes its `needs-*` label, when a change
is wanted. A change is applied by the session of the ticket, whose pull request closes the
deviation, or, once the ticket is merged, the deviation becomes a ticket of its own. The `deviation`
label stays on closed issues, so
[`label:deviation`](https://github.com/AIssoufi/pedalboards/issues?q=is%3Aissue+label%3Adeviation)
lists every choice made alone. The designer's guide is
[`docs/deviations/README.md`](../deviations/README.md).

The issues are the only home of the deviations: no file of the repository holds one.
