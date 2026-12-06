# Proposed issues

One GitHub issue each, in this order: the first ones lay the ground the others use. Every ticket
changes what a visitor sees, so each pull request waits for the owner and carries its visual test
at 390 px and 1280 px, in both themes. Screenshot numbers refer to `screenshots/`.

## 1. Design tokens, fonts and theme switch

- Add the custom properties of `design/tokens.css` in `src/styles/`, replacing `_colors.scss`.
- Self-host Inter, Space Grotesk and JetBrains Mono; add the decision record and the measured
  step in `docs/evolution.md` if the owner sees it as a change of stack.
- Theme: `data-theme` on `<html>`, dark when nothing is saved, the saved value from
  `localStorage` (`pb-theme`) applied by an inline script in `index.html` before the first paint.
- Acceptance: the page background, text and accent come from the tokens; reloading keeps the
  chosen theme; no flash of the other theme on load.

## 2. API: facets, sort and several values per filter (core service)

- A route that lists the categories and the brands with their counts.
- An `orderby` parameter: label ascending (today's order), label descending, brand, category.
- Several values for one field (brands), combined with OR. Only if the owner keeps multi-select
  brands; otherwise skip this point and make Brand a single choice in ticket 5.
- Acceptance: tests of the core service for each parameter, including bad values.

## 3. Header (screenshots 01, 13)

- Logo with the LED dot, nav Catalogue / My pedalboard (counter badge) / Compare with the current
  page highlighted, "View on GitHub", theme button (sun in dark, moon in light, its
  `aria-label` says which theme it switches to).
- Acceptance: hover and focus states of `InteractionStates`; at 390 px the nav stays usable.

## 4. Catalogue: search bar, cards and pagination (screenshots 01, 10, 13)

- Hero, search bar with the custom "in name / brand / category" listbox (keyboard support as in
  the README), cards with the real MOD screenshot, tags, heart, "Add to board", Compare checkbox,
  restyled pagination, skeleton cards while loading.
- Acceptance: the search keeps its debounce and its byte limit; the URL keeps the filters and the
  page; each card opens `/plugin/:id`.

## 5. Catalogue: filters and sort (screenshots 01, 11)

- Category chips, Brand checkboxes (or single choice, see ticket 2), "Favourites only" switch,
  the "Sort by" listbox. Each filter goes in the URL and resets the page to 1.
- Acceptance: the count line reads "N results" when filtered, "50 plugins in the library"
  otherwise, with "page X of Y" when there are several pages.

## 6. Catalogue: empty, loading and error states (screenshots 06 to 09)

- The shared empty panel with its ghost pedal illustration, and the four states of the README
  table, announced to screen readers. "Try again" repeats the failed request.
- Acceptance: each state reachable by a test (no result for a search, for filters, no
  favourites, a failed request).

## 7. Favourites and compare selection

- Redux slices persisted in `localStorage`: favourite ids, compare ids (4 at most, the oldest
  dropped). The heart and the Compare checkbox of the cards, the compare tray.
- Acceptance: both survive a reload; the tray counts and names the selected plugins.

## 8. Plugin detail (screenshots 02, 14)

- New layout, bypass pill, actions, controls panel with knobs and range inputs built from
  `controlPorts`, reset, info boxes; "Pairs well with" only if the owner settles its data.
- Acceptance: a plugin with no `controlPorts` hides the panel; an unknown id shows the 404
  (ticket 11).

## 9. Pedalboard builder `/board` (screenshots 03, 15)

- Route, persisted board (name, ordered chain with on/off), slots with move, bypass and remove,
  rack with filter and add, selected pedal panel, Save toast, Share dialog (chain in the URL),
  Export dialog (JSON download).
- Acceptance: opening a shared link rebuilds the same chain; the header badge counts the pedals.

## 10. Compare `/compare` (screenshots 04, 16)

- Route, columns from the compare selection (and `?ids=` in the URL), rows of the README, remove
  and "Add to board" per column, empty state.
- Acceptance: the plugin with the most controls is highlighted; the table scrolls at 390 px.

## 11. 404 page (screenshots 05, 17)

- Replace the redirect of `ANY_OTHER_ROUTE` with the 404 page, also used when the API answers
  404 for a plugin.
- Acceptance: the page has its `<title>` through `buildPageTitle` and its `h1` with
  `tabIndex={-1}`, like every page.

## 12. README and screenshots

- Replace the root `README.md` with `readme/README.md` of this package, add
  `readme/docs/development.md` (the technical sections moved out of the README, links fixed) and
  the pictures of `readme/docs/images/`. Remove `docs/images/plugins-page.png` if nothing else
  uses it.
- Merge it last, once the features it lists are live, and retake the pictures from the real site
  so they show the MOD pedal pictures rather than the mockup pedals.
- Acceptance: every link and anchor of both files resolves on GitHub; no em dash.
