<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark-bg.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/images/logo-light-bg.png">
    <img src="docs/images/logo-light-bg.png" alt="Pedalboards" height="40">
  </picture>
</h1>

**Find the pedal. Build the board.**

A catalogue of audio plugins where every effect is shown as the pedal it would be on stage:
browse them, tweak their controls and chain them into your own signal path.

[![CI](https://github.com/AIssoufi/pedalboards/actions/workflows/ci.yml/badge.svg)](https://github.com/AIssoufi/pedalboards/actions/workflows/ci.yml)
[![Commit messages](https://github.com/AIssoufi/pedalboards/actions/workflows/commit-messages.yml/badge.svg)](https://github.com/AIssoufi/pedalboards/actions/workflows/commit-messages.yml)
[![Live check](https://github.com/AIssoufi/pedalboards/actions/workflows/live-check.yml/badge.svg)](https://github.com/AIssoufi/pedalboards/actions/workflows/live-check.yml)
![Node.js 26](https://img.shields.io/badge/node-26-339933?logo=node.js&logoColor=white)
![React 19](https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black)
![Cloudflare](https://img.shields.io/badge/hosted%20on-Cloudflare-F38020?logo=cloudflare&logoColor=white)

**[Open the live site: pedalboards.issoufi.fr](https://pedalboards.issoufi.fr)**

<img src="docs/images/catalogue-dark.png" alt="The catalogue of Pedalboards in its dark theme: a search bar, system, category and brand filters, and the plugins shown as effect pedals" width="100%">

</div>

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Run it locally](#run-it-locally)
- [API](#api)
- [How the project is built](#how-the-project-is-built)
- [Author](#author)
- [Licence](#licence)

## Features

| | |
| --- | --- |
| **Search and filters** | Search a plugin by name, brand or category, filter by system, category and brand, sort the list, and share a filtered view by its URL. |
| **Where to get it** | Each plugin page links to the official page of the plugin, names the download to take there when it holds several plugins, and says which systems and formats it runs on, whether it is free, and its licence. |
| **Interactive controls** | Each plugin page draws every control as a knob with its range and default, and lets you bypass the effect. |
| **Pedalboard builder** | Chain pedals from the guitar to the amp, reorder or bypass them, then save the board, share it by link or export it as JSON. |
| **What to install** | Under the chain of any pedalboard, your own or a shared one: one line per plugin with its systems and formats, its price and its official page, and the plugins of the same download side by side. |
| **Compare** | Put up to four plugins side by side: brand, author, category, number of controls, version and identifier. |
| **Favourites** | Keep the pedals you like in your browser, no account needed; once signed in, they follow you on every device. |
| **Accounts** | Sign in with GitHub, Google or a link by email to keep your pedalboards in your account: open, publish or delete them on My pedalboards. A public pedalboard has its own page to share, which other members copy to their account. In the account settings, change your display name, connect or disconnect GitHub and Google, download your data, or delete your account. |
| **Dark and light** | A dark studio look by default, a light theme one click away, remembered for the next visit. |
| **Accessible** | Keyboard navigation with a visible focus, and empty, loading and error states announced to screen readers. |

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/plugin-detail.png" alt="The page of the AutoFilter plugin: its pedal on a stage, and a panel of eight knobs for its controls"><p align="center"><b>Plugin page</b>, with its controls</p></td>
    <td width="50%"><img src="docs/images/pedalboard-builder.png" alt="The pedalboard builder: four pedals chained between a guitar input and an amp output"><p align="center"><b>Pedalboard builder</b></p></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/compare.png" alt="The comparison of four plugins side by side"><p align="center"><b>Compare</b> up to four plugins</p></td>
    <td width="50%"><img src="docs/images/catalogue-light.png" alt="The catalogue in its light theme"><p align="center"><b>Light theme</b></p></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/images/empty-state.png" alt="The empty state shown when no plugin matches the filters: two unlit pedals around an empty slot, and the active filters with a button to clear them"><p align="center">Designed <b>empty and error states</b></p></td>
  </tr>
</table>

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React 19, Redux Toolkit 2, React Router 8, Sass, built with Vite 8, tested with Vitest 5 and Testing Library, and in Chromium and WebKit with Playwright |
| API | Express 5 in a Cloudflare Worker, on a Cloudflare D1 database, tested with Vitest 5 in the Workers runtime |
| CMS | React 19, React Router 8, Sass, built with Vite 8, tested with Vitest 5 and Testing Library |
| Hosting | Cloudflare Pages for the frontend and the admin, Cloudflare Workers for the API |
| Tooling | Node.js 26, pnpm workspace, GitHub Actions, ESLint 10, commitlint and husky, Dependabot |

## Architecture

```mermaid
flowchart LR
  visitor([Visitor]) --> pages["Frontend<br/>React on Cloudflare Pages"]
  pages -- "/api/*" --> worker["API<br/>Express in a Cloudflare Worker"]
  worker --> d1[("D1 database<br/>plugins")]
  pages -. "full pedal pictures" .-> mod["MOD Devices API"]
  worker --> r2[("R2 bucket<br/>pictures")]
  worker --> copies[("Static assets<br/>resized pedal pictures")]
  owner([Owner]) -- "signs in on the site" --> admin["Admin<br/>React on Cloudflare Pages"]
  admin -- "/api/*" --> worker
```

| Folder | What it holds |
| --- | --- |
| [`pedalboards-frontend`](pedalboards-frontend) | The web app where visitors browse the plugins ([README](pedalboards-frontend/README.md)) |
| [`pedalboards-core-service`](pedalboards-core-service) | The REST API of the plugins ([README](pedalboards-core-service/README.md)) |
| [`pedalboards-cms`](pedalboards-cms) | The admin app that creates, edits and deletes the plugins, for the owner signed in on the site ([README](pedalboards-cms/README.md)) |
| [`tools`](tools) | The commit message checks, the dev server check, the live check of the site, the audit check of the dependencies and the React lint rules of the apps |
| [`docs`](docs) | The [development guide](docs/development.md), the [history of the stack](docs/evolution.md), the [decision records](docs/decisions) and the [AI agent workflow](docs/ai-workflow/overview.md). The design is not here: the mockups and the design system are private design artifacts of the project |

## Run it locally

You need **Node.js 26** (`nvm use` reads [`.nvmrc`](.nvmrc)) and **pnpm 10 or later**, which
switches by itself to the version the project pins.

```bash
git clone https://github.com/AIssoufi/pedalboards.git
cd pedalboards
pnpm install
pnpm start
```

| App | Address |
| --- | --- |
| Frontend | [localhost:3001](http://localhost:3001) |
| API | [localhost:8080](http://localhost:8080) |
| CMS | [localhost:3002](http://localhost:3002) |

The API runs on a local D1 database that its migrations fill, with no Cloudflare account.
`pnpm install` also turns on the git hooks that check the commit messages.

| Command | What it does |
| --- | --- |
| `pnpm start` | Starts the API, the frontend and the CMS |
| `pnpm start:frontend` | Starts the frontend only (also `start:core-service`, `start:cms`) |
| `pnpm start:core-service:local` | Starts the local API of the CMS, whose admin and account routes take a fixed member, the owner by default |
| `pnpm test` | Runs every test suite once |
| `pnpm lint` | Lints the frontend, the CMS, the API and the tools, as the CI does |
| `pnpm build` | Builds the frontend and the CMS |
| `pnpm test:smoke` | Opens the built frontend in Chromium, and in WebKit too in the CI, on the screens of a phone and of a computer, with fixture data and the headers of `_headers`, and fails on a sideways scroll, a console error, such as a violation of the Content Security Policy, a small text under the minimum contrast or a filter chip that misses a touch |

`pnpm test:smoke` reads the build: run `pnpm build` first, and install Chromium once with
`pnpm --filter pedalboards-frontend exec playwright install chromium`.

Locally, Vitest runs 2 test files at once and the smoke test one test at a time, in Chromium
alone, so that a full run leaves room for the rest of the machine. Before a pull request, run the
lint and the tests related to the change (`pnpm vitest related --run <files>` in its package):
the CI runs every suite, the builds, the smoke test in both browsers and the audit on each push.

The [development guide](docs/development.md) explains the workspace, the Node.js version, the
commit checks, the CI and the deployment in detail.

## API

The deployed API serves the plugins under `/api`. Its admin routes, under `/api/admin`, answer
the owner only, signed in on the site:

| Route | Answer |
| --- | --- |
| `GET /api/plugins?page=1&pagesize=10` | A page of plugins sorted by title (the label, else the name), with `count`, `currentPage` and `numberPages` |
| `GET /api/plugins?brand=MDA&brand=TAP&category=Reverb` | The same, for the reverbs of MDA or of TAP |
| `GET /api/plugins?system=windows` | The same, for the plugins known to run on Windows (`linux`, `windows` or `macos`) |
| `GET /api/plugins?filterby[name]=gate&orderby=brand` | The same, searched on `name`, `label`, `brand`, `categories` or `id`, and sorted by brand |
| `GET /api/plugins/count` | The number of plugins |
| `GET /api/plugin/:id` | One plugin: brand, author, categories, version, LV2 identifier, controls, pedal picture, official page, systems and formats, price and licence |
| `GET /api/facets` | Each brand and each category, with its number of plugins |

Try it:
[pedalboards.issoufi.fr/api/plugin/abgate](https://pedalboards.issoufi.fr/api/plugin/abgate).
The [read routes](pedalboards-core-service/docs/read-routes.md) list every parameter.

## How the project is built

- **From a student project to a maintained app.** Pedalboards started in 2018 in the MIAGE MBDS
  master at Université Côte d'Azur. Every change of tool or architecture since then is written
  down with its reason in [`docs/evolution.md`](docs/evolution.md) and the
  [decision records](docs/decisions).
- **Maintained by AI coding agents, supervised by its owner.** Each change starts as a GitHub
  issue, is built by an agent session of its own on its own branch, checked in a browser and
  covered by tests, then merged by that session once the CI is green. The
  [AI agent workflow](docs/ai-workflow/overview.md) describes the whole loop.
- **Checked on every pull request.** Tests, lint, builds, bundle checks, a dev server check, an
  audit of the dependencies and a smoke test of the frontend in Chromium and WebKit run in the CI;
  [Conventional Commits](https://www.conventionalcommits.org/) with a `Refs: PEDAL-<n>` trailer
  link every commit to its issue. The rules are in [`CLAUDE.md`](CLAUDE.md).
- **Watched every hour.** The
  [live check](https://github.com/AIssoufi/pedalboards/actions/workflows/live-check.yml) requests
  the pages of the live site and the routes of its API, so that an outage of Cloudflare Pages, of
  the Worker or of D1 shows between two deploys: GitHub emails the owner when a run fails.

## Author

**Issoufi ADAM**, full-stack JavaScript developer:
[issoufi.fr](https://issoufi.fr) · [GitHub](https://github.com/AIssoufi)

## Licence

You may read the code, download it and run it on your own machine, for any noncommercial purpose.
You may not copy it into another project, publish it again, change it or sell it. The exact terms
are those of the PolyForm Strict License 1.0.0, in [`LICENSE.md`](LICENSE.md).

They cover the code and the documentation of Pedalboards, not what belongs to others. The pedal
pictures and the plugin data come from [MOD Devices](https://moddevices.com) and the authors of
each LV2 plugin, who keep their rights on them, and the dependencies keep their own licences.
