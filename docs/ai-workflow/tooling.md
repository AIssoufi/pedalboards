# Tooling

The tools the agents use to work on this repository in parallel. Their versions and the shared
details of the setup are on the
[Tooling page](https://github.com/AIssoufi/AIssoufi/blob/main/docs/agentic-architecture/tooling.md)
of the agentic architecture docs. This page covers what is specific to this repository.

## Claude Code

[Claude Code](https://claude.com/claude-code) runs every agent: the master session and one
session per ticket. Claude Code loads the root [`CLAUDE.md`](../../CLAUDE.md) into every session,
so it holds the conventions and the pitfalls that the code does not show, one line each.

## cmux

[cmux](https://github.com/manaflow-ai/cmux) is the terminal: one workspace per session, named after
its ticket (`PEDAL-47`) in the color of the repository, a browser split where a ticket session
checks its change, and the messages a ticket session sends its master.

## Worktrunk

[Worktrunk](https://github.com/max-sixty/worktrunk) (`wt`) creates the Git worktree and the branch
of each ticket, and removes them after the merge. This repository has no Worktrunk hooks of its
own (no `.config/wt.toml`): a ticket session installs the workspace with
`pnpm install --frozen-lockfile`, as the CI does
([development guide](../development.md#continuous-integration)), and serves its app on the port
Worktrunk derives from its branch (`wt step eval '{{ branch | hash_port }}'`).

## commitlint and the ticket reference

The `commit-msg` hook of husky runs commitlint on each commit, and the `prepare-commit-msg` hook
adds the `Refs: PEDAL-<n>` trailer on a ticket branch
([#47](https://github.com/AIssoufi/pedalboards/issues/47),
[decision 0002](../decisions/0002-commit-message-checks.md)). The rule and the hook script are in
`tools/commit-messages`, tested with `node --test`. The `Commit messages` workflow checks the
commits and the title of each pull request again.

## The CI

The `CI` workflow runs on each pull request and each push to `master`
([#24](https://github.com/AIssoufi/pedalboards/issues/24),
[decision 0004](../decisions/0004-github-actions-ci.md)): lint, tests, builds and bundle checks of
the frontend, the CMS and the core service, and the lint of `tools`, as the
[development guide](../development.md#continuous-integration) lists them. A ticket session runs
the same scripts before its pull request.

## The live check

The `Live check` workflow requests the pages of the live site and the routes of its API every
hour, and GitHub emails the owner when a run fails
([#127](https://github.com/AIssoufi/pedalboards/issues/127)). Its routes and the answers they
must give are in `tools/live-check/constants.mjs`, as the
[development guide](../development.md#live-check) lists them. It runs on the pull requests that
change it, so a ticket session that adds a route sees it pass before the merge.

## Cloudflare

Cloudflare Pages builds a preview of each branch, which anyone can open, and deploys `master` to
the live site; the API runs as a Cloudflare Worker on D1
([#27](https://github.com/AIssoufi/pedalboards/issues/27),
[decision 0005](../decisions/0005-cloudflare-pages-and-d1-worker.md)).
