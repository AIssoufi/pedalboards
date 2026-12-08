# Traces

The trail of every decision is in the public issues, pull requests and commits of the repository.
The choices a session made alone are issues too, labelled `deviation`.

## Where to look

| Question | Where the answer is |
| --- | --- |
| Why does this change exist? | The issue, with its context, evidence and acceptance criteria |
| Was the scope changed later? | The comments of the issue ("Added to this ticket", "Added scope") |
| What is planned next? | The [open issues](https://github.com/AIssoufi/pedalboards/issues) and [open pull requests](https://github.com/AIssoufi/pedalboards/pulls) |
| How was it tested? | The `Test plan` section of the pull request body |
| Did the checks pass? | The `CI` and `Commit messages` runs of the pull request, in the Actions tab |
| What did a session decide alone? | The sub-issues of the ticket labelled [`deviation`](https://github.com/AIssoufi/pedalboards/issues?q=is%3Aissue+label%3Adeviation), with the answer in a `Décision :` comment |
| Which ticket brought this line? | `git log` or `git blame`, then the `Refs: PEDAL-<n>` trailer of the commit |
| Why was this tool chosen? | The decision records of [`docs/decisions`](../decisions) and [`docs/evolution.md`](../evolution.md) |

## Following one ticket

Issue [#47](https://github.com/AIssoufi/pedalboards/issues/47) asked for a ticket reference in
every commit message. Its pull request [#49](https://github.com/AIssoufi/pedalboards/pull/49)
holds three commits, each with `Refs: PEDAL-47`, and the decision record
[0002](../decisions/0002-commit-message-checks.md). Its merge commit closes the issue.

To list the commits of a ticket:

```sh
git log --grep='Refs: PEDAL-47'
```

## Findings

A problem that a session finds outside its ticket becomes a deviation issue of that ticket, which
names where it was found, such as [#376](https://github.com/AIssoufi/pedalboards/issues/376),
found while working on `PEDAL-224`. Once a change is wanted and its ticket is merged, it is a
ticket of its own. Before the deviation issues,
[#79](https://github.com/AIssoufi/pedalboards/issues/79) started with "Found while writing the root
`CLAUDE.md` (#72)", and the root `CLAUDE.md` listed it among the known gaps until it was closed.

## On the maintainer's machine

The master session keeps its state in a few files outside the repository: the tickets it started
and where each one stands, and the answers it passed on. They are not published; everything a
reader needs to follow a change is on GitHub and in the repository.
