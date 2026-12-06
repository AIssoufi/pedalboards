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

1. The designer writes or updates a folder here, in the owner's local copy of the repository.
   A change to a package adds a dated "Decisions since this package" section at the top of its
   `README.md`, which wins over the rest of the brief and over the screenshots.
2. The coding agent opens an issue for it, then commits the folder on that issue's branch with its
   `Refs: PEDAL-<n>` trailer, through a pull request, like any other change.
3. The tickets of the package (`TICKETS.md`) become issues in the usual way.

In every package, `design-source/` holds the mockup files: read them for exact values and
behaviour, never copy their structure. `screenshots/` shows the screens at their intended size.
