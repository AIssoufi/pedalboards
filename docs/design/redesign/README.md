# Pedalboards redesign: handoff for the coding agent

This package holds everything needed to rebuild the frontend of Pedalboards
(`pedalboards-frontend`, https://pedalboards.issoufi.fr) to the new design, called "studio dark":
a near black interface where the pedals stand out like real objects, with an amber accent that
recalls a pedal LED. The owner, Issoufi ADAM, has approved this design.

- Live design canvas: the design artifact of the project
- Repository: https://github.com/AIssoufi/pedalboards
- Current site: https://pedalboards.issoufi.fr

Read the root `CLAUDE.md` of the repository first: its rules win over anything here. In short:
plain JavaScript with JSDoc, one kebab-case folder per component with `index.jsx`,
`index.test.jsx` and `style.scss`, English everywhere, no em dash in the UI, one GitHub issue
per change, Conventional Commits with `Refs: PEDAL-<n>`, and a visual test at 390 px and 1280 px
for every visible change.

## Decisions since this package (23 December 2026)

These win over the rest of this brief and over the screenshots.

- **Plugin page.** The amber button is "Official page", which opens the page of the plugin in a new
  tab, and "Add to my pedalboard" is a secondary button beside it. Three boxes under the actions
  say what the plugin runs on, its price and its licence, each "Unknown" when nobody recorded it.
  The Source box is gone ([#448](https://github.com/AIssoufi/pedalboards/issues/448)).
- **Catalogue.** The first filter is "System": All, Linux, Windows or macOS, one at a time, with the
  chips of the categories. A picked system lists only the plugins known to run on it, and a note
  under the count says that the plugins whose systems are unknown are left out
  ([#449](https://github.com/AIssoufi/pedalboards/issues/449)).

## What is in the package

| Path | What it is |
| --- | --- |
| `README.md` | This brief: decisions, screens, behaviour, data, gaps |
| `readme/` | The new GitHub README, the development guide it links to, and its pictures (ticket 12) |
| `design/tokens.css` | Every color, font, radius and timing, for the dark and the light theme |
| `screenshots/` | Full renders of every screen and state, 1440 px wide |
| `design-source/` | The mockup files themselves (see the warning below) |

The files in `design-source/` are design mockups, not production code. They hold the exact
values (spacing, sizes, colors, texts) and the intended behaviour, so read them when a screenshot
leaves a doubt, but never copy their structure: they use inline styles, hard coded data and a
templating syntax (`{{ }}`, `<sc-if>`, `<sc-for>`, `<dc-import>`) that only exists in the design
tool. Build real components that follow the repository conventions.

## Decisions already taken by the owner

1. **Dark by default, light on demand.** A sun/moon icon button at the right of the header
   switches the theme. The choice is saved in `localStorage` (`pb-theme`) and applied before the
   first paint to avoid a flash. With nothing saved, the site is dark (do not follow
   `prefers-color-scheme`).
2. **Header.** Logo "Pedalboards" with an amber LED dot, then the nav: Catalogue,
   My pedalboard (with a counter badge), Compare. On the right, "View on GitHub" (link to the
   repository) replaces the former "Made by Issoufi ADAM" link, then the theme button.
3. **The UI stays in English**, as today.
4. **Pedal pictures.** The mockups draw pedals in CSS because the MOD images could not be loaded
   in the design tool. In production keep the real screenshots of the API (`screenshotUrl`, or
   `thumbnailUrl` for small sizes) with their `imageWidth` and `imageHeight`. The CSS pedal
   (`design-source/Pedal.dc.html`) is only for the illustrations of the empty and error states.
5. **New features**: filters by category and brand, favourites, a pedalboard builder, a
   side-by-side comparison of up to 4 plugins, interactive controls on the plugin page, a theme
   switch, designed empty and error states, and a real 404 page (today any unknown path
   redirects to `/plugins`: that changes).

## Screens

### Catalogue `/plugins` (screenshots 01, 13)

- Hero: eyebrow "LV2 EFFECTS LIBRARY" (mono, amber), title "Find the pedal. Build the board.",
  one line of intro, and the search bar on the right.
- Search bar: icon, text field "Search plugins", and a dropdown "in name / brand / category"
  that picks the searched field (today's `name`, `brand`, `categories` filters). Keep the
  existing debounce and the 48 byte limit of `MAX_SEARCH_TEXT_LENGTH`.
- Left column: Category chips (single choice, "All" first), Brand checkboxes in two columns,
  "Favourites only" switch.
- Toolbar: count ("50 plugins in the library, page 1 of 5", or "3 results" when filtered) and a
  "Sort by" dropdown.
- Grid of cards (auto fill, min 230 px): stage with the pedal on a soft radial light, name,
  brand, category tags, heart button (favourite), "Add to board" button (becomes "On your board"
  in amber tint), "Compare" checkbox; the "Compare" checkbox moves under the button when both do
  not fit side by side.
- Pagination: previous, numbered pages, next; the current page in amber.
- Compare tray: sticky at the bottom as soon as one plugin is ticked: "2 selected abGate,
  Distortion", Clear, "Compare side by side". Ticking a fifth plugin drops the oldest.
- Filters and page live in the URL, as today, so a filtered view can be shared.

### Plugin detail `/plugin/:id` (screenshots 02, 14)

- Breadcrumb Catalogue / first category / plugin.
- Left: large stage with the pedal and a bypass pill ("Effect on, click to bypass"); the LED of
  the pedal goes off when bypassed.
- Right: author (`author.name`), title, category tag in the color of the pedal, version (mono),
  description, then "Add to my pedalboard" (primary), "Favourite", "Compare".
- Controls panel: one tile per `controlPorts` entry: a knob drawn as an arc from -135 to 135
  degrees, the value (mono), the name, a real `<input type="range">` with `min`, `max` and a step
  (1 when min and max are integers and the range is small, else 0.01), and "min to max, default
  d". "Reset to defaults" puts every default back. These values are local only (nothing to save).
- Two info boxes: Plugin identifier (`uri`) and Source when the description holds a URL.
- "Pairs well with": 4 compact cards. No API gives related plugins: take plugins of the same
  first category, or leave the section out (ask the owner).

### My pedalboard `/board` (screenshots 03, 15)

- Editable name (large inline field), summary "4 pedals in the chain, 1 bypassed", buttons
  Export JSON, Share, Save board.
- Signal chain: IN (Guitar) jack, the pedals in order joined by amber cables, OUT (Amp). Each
  slot: position number, ON/BYPASS pill, the pedal (click selects it), move earlier, move later,
  remove. A bypassed pedal is faded and the cable after it turns dim. The selected slot has an
  amber border. The chain scrolls horizontally when it overflows.
- Rack below: filter field and a grid of plugins with a "+" button that appends to the chain.
- Side panel "Selected pedal": name, brand and category, position, state, "Open controls" link.
- No accounts exist: keep the board in `localStorage`. Save shows a toast "<name> saved in this
  browser". Share opens a dialog with a link that encodes the chain in the URL (for instance
  `/board?name=...&chain=abgate,c-autofilter,rkr-distortion~off`) and a Copy button that turns
  into "Copied". Export opens a dialog with the JSON preview
  (`{ name, chain: [{ position, plugin, enabled }] }`) and a Download button.

### Compare `/compare` (screenshots 04, 16)

- Up to 4 columns: pedal, name (link to its page), remove button. Rows: Brand, Author,
  Category, Controls (count of `controlPorts`, the highest in amber), Version, Identifier, and an
  "Add to board" button per column.
- The selection comes from the compare checkboxes (keep it in `localStorage` and in the URL,
  `?ids=a,b,c`). With nothing selected: "Nothing to compare yet" and a link to the catalogue.
- Build it as a CSS grid with table roles or as a real `<table>`; on a phone it scrolls
  horizontally inside its box.

### 404 (screenshots 05, 17)

- "Error 404", "This page isn't plugged in.", the requested path in a mono chip, a search field,
  "Back to the catalogue", "Open my pedalboard". The illustration is an unlit pedal with an
  unplugged cable. Use it for unknown paths and for `/plugin/<unknown id>` (the API answers 404).

## Empty, error and menu states (screenshots 06 to 11)

All empty states share one panel (24 px radius, min height 520 px, soft amber glow at the top):
an illustration of two unlit ghost pedals around an empty dashed amber slot with an icon, an
amber badge, a 36 px title, one line of help and the actions.

| State | When | Badge, title | Actions |
| --- | --- | --- | --- |
| No search result | search text with 0 results | "0 results", No plugin called "fuzz" | Search it in the other two fields, Clear search, category suggestions |
| No filter result | filters with 0 results | "0 results", Nothing matches these filters | One chip per active filter with a remove cross, Clear all filters |
| No favourites | "Favourites only" on with none saved | "0 favourites", No favourites yet | Show all plugins |
| Loading error | the API fails or is unreachable | "Connection lost" (red), The plugin library is unplugged | Try again, Report the problem (GitHub issues) |

- The error panel shows the failed request in a small mono chip. Hide the count line and the
  pagination while in error (the mockup still shows "page 1 of 5": do not copy that).
- Announce each state to screen readers (`role="status"` for empty states, `role="alert"` for
  the error), as the current `EMPTY_STATE_TEXT` does.
- Keep a loading state between requests: skeleton cards in the grid, not a spinner over the page.
- Dropdowns (10, 11): custom listbox, not a native `<select>`. Title in small caps, each option
  with a hint line, the selected one in amber with a check. Trigger gets an amber border and a
  flipped chevron while open. Keyboard: Enter or Space opens, arrows move, Enter picks, Escape
  closes and gives the focus back to the trigger, a click outside closes. Use
  `aria-haspopup="listbox"`, `aria-expanded`, `role="option"` and `aria-selected`.

## Interaction states (screenshot 12)

`InteractionStates` lists every clickable element at rest, hover, pressed or selected, keyboard
focus and disabled. The rules:

- Primary (amber) buttons: hover `--pb-accent-hover`.
- Secondary buttons: hover background `--pb-hover`, border `--pb-line-heavy`.
- Nav links: hover background `--pb-control`, text `--pb-text`.
- Chips: hover border `--pb-subtle`; the selected chip hovers to `--pb-accent-hover`.
- Cards: hover lifts 2 px, border `--pb-line-hover`, shadow `--pb-shadow-card`.
- Toggle buttons whose look depends on state (Add to board, dropdown triggers): hover halo
  `0 0 0 3px var(--pb-halo)`.
- Pressed: move down 1 px. Disabled: 40 % opacity, `not-allowed` cursor.
- Focus: `outline: 2px solid var(--pb-focus); outline-offset: 2px` on `:focus-visible` only.
- Transitions of 150 ms; turn them off under `prefers-reduced-motion: reduce`.
- Checkboxes and the switch are custom styled native inputs (see the `.cb` and `.sw` rules in
  `design-source/Main.dc.html`); the range thumbs are amber (`.rg` in `Plugin.dc.html`).

## Data

The API already gives most of what the screens need:

- `GET /api/plugins?page=&pagesize=&filterby[<field>]=<text>` answers
  `{ msg, data, count, currentPage, numberPages }`, sorted by label. Fields: `name`, `label`,
  `brand`, `categories`. Several fields combine with AND, one text per field.
- `GET /api/plugin/:id` gives one plugin: `_id`, `name`, `label`, `brand`, `description`, `uri`,
  `version`, `screenshotUrl`, `thumbnailUrl`, `imageWidth`, `imageHeight`,
  `author: { name, avatarUrl }`, `categories`, `controlPorts: [{ name, default, min, max }]`.
- Favourites, the pedalboard, the compare selection and the theme live in `localStorage`
  (one slice of the Redux store each, persisted), since there are no accounts.

## Gaps to settle before building (do not invent an answer)

1. **Sort.** The API sorts by label only. "Name, Z to A", "Brand" and "Category" need an
   `orderby` parameter in `pedalboards-core-service`, or the dropdown ships with fewer options.
2. **Several brands at once.** The mockup lets the visitor tick several brands; the API takes one
   text per field. Either add OR filters to the API, or make Brand a single choice.
3. **Lists of categories and brands.** No route gives them. Add one (for instance
   `GET /api/facets`), or hard code the current lists in a constant, which goes stale.
4. **"Pairs well with"** on the plugin page has no data source (see above).
5. **Fonts.** Inter, Space Grotesk and JetBrains Mono: self-host them (for instance with the
   `@fontsource` packages) rather than calling Google Fonts, and mind `check:bundle`. A new
   dependency like this one may need a decision record.
6. **Phone layout.** The mockups are desktop (1440 px). At 390 px: the nav collapses, the left
   column becomes a "Filters" button that opens a sheet, the grid goes to one or two columns, the
   compare table and the signal chain scroll horizontally, dialogs take the full width. The
   visual tester must check it.
7. **Control units.** The API gives no unit for `controlPorts` (dB, ms...): show the raw values.

## Mockup shortcuts not to copy

- Every card links to the AutoFilter page, and the plugin page always shows AutoFilter: route
  each card to `/plugin/:id` and load that plugin.
- The number of knobs drawn on a CSS pedal is arbitrary.
- The "Favourites only" label wraps on two lines in the sidebar: give it room.
- Data is hard coded in the mockups; the real lists come from the API and `localStorage`.
