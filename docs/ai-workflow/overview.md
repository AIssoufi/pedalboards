# The AI agent workflow

This repository is maintained by AI coding agents
([Claude Code](https://claude.com/claude-code)) under the supervision of its owner. This folder
explains what the code cannot show: who decides what, how a ticket becomes a merged pull request,
what each ticket checks and where the trail is kept.

## In short

- Every change starts as a GitHub issue, whose number is its ticket reference: issue #47 is
  `PEDAL-47`, worked on the branch `PEDAL-47`.
- A master session starts one ticket session per issue, by priority, with a single instruction,
  and removes the finished worktrees. It never writes code and never merges.
- A ticket session implements one ticket in its own Git worktree, checks it in a browser, writes
  its tests, opens a pull request that closes the issue, and merges it once every check is green.
- What a session has to decide alone, such as a text or a state that no design shows, becomes a
  deviation: a GitHub issue labelled `deviation`, a sub-issue of its ticket, which the designer or
  the owner answers on GitHub. No session waits for the answer
  ([Ticket lifecycle](ticket-lifecycle.md#deviations)).
- Each commit carries a `Refs: PEDAL-<n>` trailer, so `git log` links every line back to its
  issue.

## Why

- Many tickets move in parallel without stepping on each other: one worktree, one branch and
  one pull request per ticket.
- Nothing reaches `master` without an issue that says why, a browser check, tests and a green CI.
- Problems found on the way are set aside for their own ticket instead of silent fixes in an
  unrelated pull request.

## The pages

| Page | What it covers |
| --- | --- |
| [Roles](roles.md) | The owner, the designer, the master session and the ticket sessions |
| [Ticket lifecycle](ticket-lifecycle.md) | From an issue to a merged pull request, and the deviations on the way |
| [Checks](checks.md) | The browser check, the tests, what runs on the server and in the CI, and what blocks a merge |
| [Traces](traces.md) | Where to find the trail of every decision |
| [Tooling](tooling.md) | The tools the agents work with on this repository |

The conventions the agents follow are in the root [`CLAUDE.md`](../../CLAUDE.md), and the
history of the stack in [`docs/evolution.md`](../evolution.md).
