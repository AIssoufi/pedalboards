/** Text of the status region after a failure, which the alert of the page announces. */
export const NO_STATUS_TEXT = '';

/**
 * Read by the status region while the plugins load, in place of the placeholder cards that screen
 * readers skip. It stays between two answers, so that a search with the same number of plugins as
 * the last one still changes the text, which is read again.
 */
export const LOADING_STATUS_TEXT = 'Loading plugins';

/** Name of the page in the title of the tab. */
export const PAGE_NAME = 'Plugins';

/** Line above the main heading, in amber capitals. */
export const HERO_EYEBROW = 'LV2 effects library';

/** Two lines of the main heading, which screen readers read with a space between them. */
export const HERO_TITLE_LINES = Object.freeze(['Find the pedal.', 'Build the board.']);

/** Line under the main heading. */
export const HERO_INTRO = 'Browse the audio plugins of the library, each shown as its pedal.';

/** Number of plugins on each page, and of placeholder cards while a page loads. */
export const PAGE_SIZE = 10;

/** Names the list for a screen reader once a page change moves the focus to it. */
export const LIST_LABEL = 'Plugin list';

/**
 * Line under the count while a system is picked: the list then leaves out the plugins whose systems
 * nobody has told.
 */
export const UNKNOWN_SYSTEMS_NOTE = 'Plugins whose systems are unknown are not listed.';

/**
 * Widths of a phone or a narrow tablet, where the filters leave their column for a sheet: below
 * 960 pixels, the column and two columns of cards no longer fit side by side.
 */
export const NARROW_LAYOUT_QUERY = '(max-width: 959px)';

/** Names the column of the filters, a landmark beside the plugins. */
export const FILTERS_REGION_LABEL = 'Filters';

/** Level of the headings of the filters inside their sheet, under its title. */
export const SHEET_FILTERS_HEADING_LEVEL = 3;

/**
 * Separates the query string of the URL from the favourites in the key of a list that shows the
 * favourites only. A query string never holds it, so the key of no other list can match.
 */
export const FAVOURITES_KEY_SEPARATOR = '#favourites=';
