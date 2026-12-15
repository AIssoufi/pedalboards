# Design handoffs

Each folder holds one design package, made by the designer (Claude) and approved by the owner,
Issoufi ADAM. The coding agent builds from it; the designer does not write the app code.

| Folder | What it covers | Canvas page |
| --- | --- | --- |
| [`redesign/`](redesign/README.md) | The "studio dark" redesign of the site, with the light theme | Site |
| [`admin/`](admin/README.md) | The admin (CMS) and putting it online | Admin (CMS) |
| [`accounts/`](accounts/README.md) | Member accounts, plugin authors, owner review, privacy pages | Accounts and cookies |
| [`logo/`](logo/README.md) | The logo, app icons and favicon | Logo |

Live canvas (owner's account): https://claude.ai/artifact/CNh6Br2WNeNp5dq1JAozd8

## How a package arrives

The designer edits no file of the repository, not even in the owner's local checkout: an edit
left on that disk never reaches GitHub. What the designer decides arrives on GitHub, and a coding
session puts it in this folder through a pull request, like any other change.

1. A new package (a brief, its `TICKETS.md`, the screenshots, the mockups) is written outside
   every repository, in `~/Design/pedalboards/<YYYY-MM-DD>-<name>/`. The designer then opens an
   issue `Paquet de design : <name>`, labelled `design-package`, which gives that folder, the list
   of its files and what they replace: the only issue the designer opens. The master starts a
   session that copies the package into this folder without changing its files, through a pull
   request that closes that issue. The tickets the package announces are opened afterwards.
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
