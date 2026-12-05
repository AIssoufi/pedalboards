# 0016. A data router in the admin, to guard unsaved changes

- Date: 2026-12-05
- Status: Accepted

## Context

- The mockup of the plugin form ([#265](https://github.com/AIssoufi/pedalboards/issues/265)) shows
  an "Unsaved changes" pill, and asks "Leave without saving?" when the owner leaves a form with
  changes: through the side bar, the trail above the title, Cancel, a link of a banner, or Back.
- The admin ran on the declarative router of React Router 8: `<BrowserRouter>` and `<Routes>`
  ([0015](0015-the-admin-on-vite-and-react-19.md)). Its `useBlocker`, the hook that holds a
  navigation until the page answers, works only under a data router, made by
  `createBrowserRouter` and rendered by `<RouterProvider>`.
- The browser handles the rest alone: a reload, a closed tab or a typed address only ask when the
  page cancels its `beforeunload` event.
- The old form was a class component that drew its buttons with Font Awesome, the last use of
  Font Awesome in the CMS.

## Decision

- `App` creates a browser router from route objects, once, in the initializer of a state, and
  disposes of it when it unmounts, so that it stops listening to the history. The routes do not
  change: `/plugins`, `/plugins/new` and `/plugins/:id/edit` inside the layout of the side bar,
  and a redirect to `/plugins` for any other address. `<RouterProvider>` keeps
  `useTransitions={false}`, which the search of the list needs.
- The pages keep loading their data in effects, as before: no loader and no action yet.
- The hook `useLeaveGuard({ when })` of the form joins `useBlocker` and a `beforeunload` listener.
  The form gives it `isDirty`, and answers a held navigation with a shared `ConfirmDialog`: "Stay"
  cancels it, "Leave" lets it go.
- A created plugin opens in its edit form from an effect that runs once the form holds no change,
  after the blocker has seen it, and carries its "created" message in the state of the navigation;
  the edit page shows it in a toast, then replaces the entry without it.
- `ConfirmDialog` is a native `<dialog>` opened with `showModal()`, with the `alertdialog` role:
  the browser traps the focus and dims the page; the focus starts on the button that cancels and
  goes back to the element that opened it. Deleting a plugin
  ([#266](https://github.com/AIssoufi/pedalboards/issues/266)) reuses it with its red tone.
  `Toast` is the shared live region of the confirmations.
- The form becomes function components on a reducer, drawn with the line icons of the admin: the
  pull request removes the old form, `@fortawesome/fontawesome-svg-core`,
  `@fortawesome/free-solid-svg-icons` and `@fortawesome/react-fontawesome` from the CMS. The
  frontend keeps them for its loader.

## Alternatives considered

- **`beforeunload` alone, under `<BrowserRouter>`**: it covers a reload and a closed tab, but
  none of the links of the admin, nor Back, which are the common ways out.
- **A click handler on each link of the admin**: it misses Back and any link added later, and
  spreads the state of the form across the side bar.
- **`usePrompt`**: it asks through `window.confirm`, which blocks the page and cannot follow the
  design, and it needs the data router as well.
- **Loaders and actions for the plugin data**: they suit a data router, but rewrite the list and
  the edit page in a ticket about the form. They can come later, page by page.

## Consequences

| Figure | Before (`26df31ff`) | After |
| --- | --- | --- |
| Leaving a form with changes | silent, the changes lost | asks, through every link and Back |
| CMS build, median of 3 | 0.52 s | 0.48 s |
| JavaScript, raw / gzipped | 377,595 B / 113,336 B | 362,314 B / 113,000 B |
| CSS, raw / gzipped | 49,035 B / 8,528 B | 33,678 B / 6,664 B |
| Tests of the CMS, all passing | 461 | 759 |
| Test run, median of 3 | 1.47 s | 1.79 s |
| Direct dependencies of the CMS | 24 (10 + 14 dev) | 21 (7 + 14 dev) |
| Packages installed in the workspace | 557 | 557 |

- Measured on 2026-12-05 on an Apple M3 (8 cores), with Node.js 26.14.0 and pnpm 12.14.0, by one
  script run on both checkouts. The sizes are those of `wc -c` and `gzip -c`.
- The data router adds little to the bundle: React Router ships it in the same package. The new
  form outweighs it, and the CSS of Font Awesome leaves.
- The workspace installs the same packages: the frontend still uses Font Awesome.
- The tests rise from 461 to 759: each part of the form, the dialog, the toast, the leave guard
  and the add page are tested; the tests of the old form leave with it.
- A test that needs `useBlocker` renders its page in `createMemoryRouter` and `<RouterProvider>`.
  jsdom has no `showModal()`: the setup of the tests gives the dialog element one that only sets
  its `open` attribute.
