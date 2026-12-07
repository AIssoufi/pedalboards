# Roles

These actors work on this repository. Each one decides a different kind of thing.

## The owner

The human owner of the repository, Issoufi ADAM, decides:

- the priority of each issue, on the maintainer's private project board, from `P0` to `P3`;
- rewrites and new features;
- the deviations that need the owner rather than the designer: a secret, an account, a
  permission.

The owner starts the master session and may open the workspace of any session to talk to it
directly: what the owner says there comes first.

## The designer

The designer, Claude in a design tool, draws the screens. It writes each design package in
[`docs/design/`](../design/README.md): a brief, the tickets it proposes, the screenshots and the
mockup files. It does not write the code of the apps.

When the owner settles a question after a package, the designer adds a dated "Decisions since this
package" section at the top of the package's `README.md`. That section wins over the rest of the
brief and over the screenshots. The designer also answers the deviations of the ticket sessions,
on the `Réponse` line of `docs/deviations/<KEY>.md`.

## The master session

One master session coordinates the repository, from its main checkout. It:

- takes the open issues by priority, the oldest first within one;
- starts one ticket session per ticket in its own cmux workspace, with the master's model and
  effort and the single instruction `Traite le ticket PEDAL-<n>.`, up to three at once by default;
- passes the answers to the deviations on to the sessions that wait for them, or opens a
  follow-up issue when the ticket is already merged;
- closes the workspace of a merged ticket and removes its worktree and branches.

It never writes code, never reviews or merges a pull request, and never edits the repository.

## The ticket sessions

A ticket session delivers one ticket, in its own Git worktree on the branch named after the
ticket. It implements the acceptance criteria, checks them in a browser, writes the tests, runs
the checks of the CI, opens the pull request and merges it once every check holds (see
[Checks](checks.md)). Then it sends the master one cmux message, `DONE:` once merged or
`WAITING:` with the reason it cannot merge, and stops.

A ticket session stays inside its ticket. Anything else it notices (a bug, debt, a missing test)
goes to its deviations, never as a fix on the way. Whatever it has to decide alone becomes a
deviation too, with the choice that is cheapest to undo built meanwhile: it never stops to ask.
Issue [#79](https://github.com/AIssoufi/pedalboards/issues/79), found while writing the root
`CLAUDE.md` for [#72](https://github.com/AIssoufi/pedalboards/issues/72), is the kind of finding
that is set aside for its own ticket.
