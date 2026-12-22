# Roles

These actors work on this repository. Each one decides a different kind of thing.

## The owner

The human owner of the repository, Issoufi ADAM, decides:

- the priority of each issue, on the maintainer's private project board, from `P0` to `P3`;
- rewrites and new features;
- the deviations that need the owner rather than the designer, labelled `needs-owner`: a secret,
  an account, a permission, a product decision.

The owner starts the master session and may talk to any session directly, in its window of the
fleet or from his phone with Remote Control: what the owner says there comes first.

## The designer

The designer, a Claude session in the window `designer` of the fleet, draws the screens of every
repository of the owner. It has each design package made by a session of its own: a brief, the
tickets it proposes, the screenshots and the mockup files. It writes the package outside the
repository, announces it with an issue labelled `design-package`, the only issue it opens, and
puts its screens in the design artifact of the project, their only source. A session then opens
one issue per ticket of the package ([How a package
arrives](../design/README.md#how-a-package-arrives)). The designer does not write the code of the
apps, and it edits no file of the repository.

The designer also answers the deviations of the ticket sessions labelled `needs-designer`, on
their GitHub issues: a comment with a `Décision :` line, then it closes the issue when the
provisional choice stays, or removes `needs-designer` when a change is wanted. A decision that
changes a design source says what changes; the session that applies it updates the source in its
pull request, and a decision taken after a package goes in a dated "Decisions since this package"
section at the top of the package's `README.md`, which wins over the rest of the brief and over
the screenshots. Its guide, in French, is [`docs/deviations/README.md`](../deviations/README.md).

## The master session

One master session coordinates the repository, from its main checkout, in the window of the fleet
named after the repository (`pedalboards`). It:

- takes the open issues by priority, the oldest first within one;
- starts one ticket session per ticket in its own window of the tmux session `fleet`, named after
  the ticket, with the master's model and effort and the single instruction
  `Traite le ticket PEDAL-<n>.`, up to three at once by default;
- passes the answers to the deviations on to the sessions of their tickets; a deviation released
  for a change after its ticket is merged is a ticket of its own, which the master starts like any
  other;
- closes the window of a merged ticket and removes its worktree and branches.

It never writes code, never reviews or merges a pull request, never edits the repository, and
never answers a deviation in the place of the designer or the owner.

## The ticket sessions

A ticket session delivers one ticket, in its own Git worktree on the branch named after the
ticket. It implements the acceptance criteria, checks them in a headless browser, writes the
tests, runs the checks that its change touches, opens the pull request and merges it once every
check of the CI holds (see [Checks](checks.md)). Then it sends the master one message with
SendMessage, `DONE:` once merged or `WAITING:` with the reason it cannot merge, and stops.

A ticket session stays inside its ticket. Anything else it notices (a bug, debt, a missing test)
becomes a deviation issue of its ticket, never a fix on the way. Whatever it has to decide alone
becomes a deviation too, with the choice that is cheapest to undo built meanwhile: it never stops
to ask (see [Deviations](ticket-lifecycle.md#deviations)).
Issue [#79](https://github.com/AIssoufi/pedalboards/issues/79), found while writing the root
`CLAUDE.md` for [#72](https://github.com/AIssoufi/pedalboards/issues/72), is the kind of finding
that is set aside for its own ticket.
