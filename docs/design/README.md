# Design handoffs

Each folder holds one design package, made by the designer (Claude) and approved by the owner,
Issoufi ADAM. The coding agent builds from it; the designer does not write the app code.

| Folder | What it covers | Canvas page |
| --- | --- | --- |
| [`redesign/`](redesign/README.md) | The "studio dark" redesign of the site, with the light theme | Site |
| [`admin/`](admin/README.md) | The admin (CMS) and putting it online | Admin (CMS) |
| [`accounts/`](accounts/README.md) | Member accounts, plugin authors, owner review, privacy pages | Accounts and cookies |

Live canvas (owner's account): https://claude.ai/artifact/CNh6Br2WNeNp5dq1JAozd8

## How a package arrives

The designer edits no file of the repository, not even in the owner's local checkout: an edit
left on that disk never reaches GitHub. What the designer decides arrives on GitHub, and a coding
session puts it in this folder through a pull request, like any other change.

1. A new package is handed over outside the repository, on the canvas or as an archive. A coding
   session opens an issue for it, then commits the folder on that issue's branch with its
   `Refs: PEDAL-<n>` trailer. The tickets of the package (`TICKETS.md`) become issues in the
   usual way.
2. A decision taken after a package arrives as a comment holding a `Décision :` line, on an issue
   labelled `deviation`. When it changes a design source (a mockup, a screenshot, the tokens, a
   design document), the comment says what changes, precisely enough to be applied as it stands.
3. The session that applies the deviation updates the design source in its pull request and cites
   the issue. A decision that changes a package goes in a dated "Decisions since this package"
   section at the top of its `README.md`, which wins over the rest of the brief and over the
   screenshots.

The designer's guide to the deviations, in French, is
[`docs/deviations/README.md`](../deviations/README.md).

In every package, `design-source/` holds the mockup files: read them for exact values and
behaviour, never copy their structure. `screenshots/` shows the screens at their intended size.
