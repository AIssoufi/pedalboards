# Tooling

The tools the agents use to work on this repository in parallel. Their versions and the shared
details of the setup are on the
[Tooling page](https://github.com/AIssoufi/AIssoufi/blob/main/docs/agentic-architecture/tooling.md)
of the agentic architecture docs. This page covers what is specific to this repository.

## Claude Code

[Claude Code](https://claude.com/claude-code) runs every agent: the master session and one
session per ticket. Claude Code loads the root [`AGENTS.md`](../../AGENTS.md), which
[`CLAUDE.md`](../../CLAUDE.md) imports, into every session, so it holds the conventions and the
pitfalls that the code does not show, one line each. The rules of the frontend and the CMS are in
[`docs/agents/frontend.md`](../agents/frontend.md).
How to install, run, check and stop the three apps is in the
[`run-pedalboards`](../../.claude/skills/run-pedalboards/SKILL.md) skill, which a session reads
only when it needs it.

## The fleet

Every session runs on the owner's server, in its own window of the tmux session `fleet`, named
after its role or its ticket: `pedalboards` for the master, `PEDAL-47` for a ticket, `designer`
for the designer. Each one runs with Remote Control, so that the owner follows it and answers it
from his phone. The sessions send each other messages with the SendMessage tool of Claude Code,
addressed by those names: the master receives one `DONE:` or `WAITING:` line from each ticket
session.

The server has no screen: a ticket session checks its change in a headless Chromium, WebKit or
Firefox that it drives with [`playwright-cli`](https://github.com/microsoft/playwright-cli), in a
browser session named after its ticket. The server shares its 4 threads between every session, so
a session runs each heavy command, a build, the smoke test or a full suite, through the `heavy.sh`
script of the agents, which lets two of them run at once on the whole server (see
[Checks](checks.md#on-the-server-and-in-the-ci)).

## Worktrunk

[Worktrunk](https://github.com/max-sixty/worktrunk) (`wt`) creates the Git worktree and the branch
of each ticket, and removes them after the merge. This repository has no Worktrunk hooks of its
own (no `.config/wt.toml`): a ticket session installs the workspace with
`pnpm install --frozen-lockfile`, as the CI does
([development guide](../development/ci.md)), and serves its app on the port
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
the frontend, the CMS and the core service, the lint of `tools`, the audit of the dependencies and
the smoke test, as the [development guide](../development/ci.md) lists them.
It is the only place where every check runs: a ticket session runs on the server only the checks
that its change touches ([Checks](checks.md#on-the-server-and-in-the-ci)), and waits for the CI
in the background.

## The live check

The `Live check` workflow requests the pages of the live site and the routes of its API every
hour, and GitHub emails the owner when a run fails
([#127](https://github.com/AIssoufi/pedalboards/issues/127)). Its routes and the answers they
must give are in `tools/live-check/constants.mjs`, as the
[development guide](../development/live-check.md) lists them. It runs on the pull requests that
change it, so a ticket session that adds a route sees it pass before the merge.

## Cloudflare

Cloudflare Pages builds a preview of each branch, which anyone can open, and deploys `master` to
the live site; the API runs as a Cloudflare Worker on D1
([#27](https://github.com/AIssoufi/pedalboards/issues/27),
[decision 0005](../decisions/0005-cloudflare-pages-and-d1-worker.md)).
