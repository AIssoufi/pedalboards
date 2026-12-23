// Constants
import { HEART_PATH } from '../../../components/heart-icon/constants';
import { EMPTY_QUERY } from '../../../utils/catalogue-query';
import { SEARCH_FIELDS } from '../../../utils/catalogue-query/constants';

/** States of a catalogue that lists no plugin, from what narrows it. */
export const EMPTY_KINDS = Object.freeze({
  SEARCH: 'search',
  FILTERS: 'filters',
  FAVOURITES: 'favourites'
});

/** Badge of a search or of filters that match no plugin. */
export const NO_RESULT_BADGE = '0 results';

/** Badge of the favourites only, while there is none. */
export const NO_FAVOURITE_BADGE = '0 favourites';

/** Quotes around a searched text. */
export const OPENING_QUOTE = '“';
export const CLOSING_QUOTE = '”';

/** Words between "No plugin" and the searched text, for each field of the search. */
export const SEARCH_FIELD_WORDS = Object.freeze({
  [SEARCH_FIELDS.NAME]: 'called',
  [SEARCH_FIELDS.BRAND]: 'from a brand called',
  [SEARCH_FIELDS.CATEGORY]: 'in a category called'
});

/** Start of the heading of a search without a result, before the words of its field. */
export const SEARCH_TITLE_START = 'No plugin';

/** Help of a search without a result. */
export const SEARCH_HELP_TEXT = 'Check the spelling, or look for it in another field.';

/** Added to the help of a search without a result while a filter narrows it too. */
export const FILTERS_NOTE_TEXT = 'Your filters are also narrowing the list.';

/** Start of a button that searches the same text in another field, as in "Search “fuzz” in brand". */
export const SEARCH_IN_FIELD_START = 'Search';

/** Button that empties the search. */
export const CLEAR_SEARCH_TEXT = 'Clear search';

/** Line before the categories suggested after a search without a result. */
export const BROWSE_TEXT = 'Or browse';

/**
 * Categories suggested after a search without a result, among the most common effects of the
 * library. Only those the library holds show.
 */
export const SUGGESTED_CATEGORIES = Object.freeze(['Distortion', 'Delay', 'Reverb', 'Modulator']);

/** Heading of filters that match no plugin. */
export const FILTERS_TITLE = 'Nothing matches these filters';

/** Help of filters that match no plugin. */
export const FILTERS_HELP_TEXT = 'No plugin ticks every box. Remove a filter to widen the search.';

/** Start of the name of the button that removes a filter, before the filter. */
export const REMOVE_FILTER_LABEL = 'Remove filter';

/** Text of the chip of the "Favourites only" switch. */
export const FAVOURITES_FILTER_TEXT = 'Favourites';

/** Button that removes the search and every filter. */
export const CLEAR_FILTERS_TEXT = 'Clear all filters';

/** Changes of the query that remove the search and every filter, keeping the sort. */
export const CLEAR_ALL_CHANGES = Object.freeze({
  search: EMPTY_QUERY.search,
  system: EMPTY_QUERY.system,
  category: EMPTY_QUERY.category,
  brands: EMPTY_QUERY.brands,
  favouritesOnly: EMPTY_QUERY.favouritesOnly
});

/** Heading of the favourites only, while there is none. */
export const FAVOURITES_TITLE = 'No favourites yet';

/** Help of the favourites only, while there is none. */
export const FAVOURITES_HELP_TEXT = 'Tap the heart on any pedal to keep it here, ready for your next board.';

/** Button that turns the "Favourites only" switch off. */
export const SHOW_ALL_TEXT = 'Show all plugins';

/** Changes of the query that turn the "Favourites only" switch off. */
export const SHOW_ALL_CHANGES = Object.freeze({ favouritesOnly: false });

/** Lines of the icons in the empty slot, drawn in 24 by 24 as the other line icons. */
export const SEARCH_ICON_PATHS = Object.freeze([
  'M18 11a7 7 0 1 1-14 0a7 7 0 1 1 14 0',
  'm20 20-3.5-3.5',
  'M9.3 9.2a1.9 1.9 0 1 1 2.6 1.8c-.6.3-.9.7-.9 1.3M11 14.4v.1'
]);
export const FILTER_ICON_PATHS = Object.freeze(['M4 5h16l-6 7.5V19l-4-2v-4.5z']);
export const HEART_ICON_PATHS = Object.freeze([HEART_PATH]);

/** Cross of the chip of a filter. */
export const CROSS_ICON_PATH = 'M6 6l12 12M18 6L6 18';
export const CROSS_ICON_SIZE = 12;
export const ICON_VIEW_BOX = '0 0 24 24';
