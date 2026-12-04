// Constants
import { DEFAULT_SEARCH_FIELD as DEFAULT_CATALOGUE_SEARCH_FIELD, SEARCH_FIELDS } from '../../utils/catalogue-query/constants';

/** Name of the text field, read by screen readers and shown while it is empty. */
export const SEARCH_TEXT_NAME = 'Search plugins';

/** Name of the field of the form that holds the searched text. */
export const SEARCH_VALUE_FIELD = 'value';

/** Name of the field of the form that holds the field of the plugins searched in. */
export const SEARCH_FIELD_FIELD = 'field';

/** Pause of the typing in the text field after which the search submits, in milliseconds. */
export const SEARCH_DEBOUNCE_MS = 900;

/**
 * Fields of a plugin that the search looks in, as the options of its menu: the name of the
 * option, an example, and the word of the trigger, such as "in name".
 *
 * @type {import('../select-menu/utils').SelectMenuOption[]}
 */
export const SEARCH_FIELD_OPTIONS = Object.freeze([
  {
    value: SEARCH_FIELDS.NAME, label: 'Name', hint: 'e.g. AutoFilter', triggerLabel: 'name'
  },
  {
    value: SEARCH_FIELDS.BRAND, label: 'Brand', hint: 'e.g. Guitarix', triggerLabel: 'brand'
  },
  {
    value: SEARCH_FIELDS.CATEGORY, label: 'Category', hint: 'e.g. Reverb', triggerLabel: 'category'
  }
]);

/** Field the menu shows when the URL filters on none of SEARCH_FIELD_OPTIONS. */
export const DEFAULT_SEARCH_FIELD = DEFAULT_CATALOGUE_SEARCH_FIELD;

/** Title of the menu of the fields, and name of its trigger before the selected field. */
export const SEARCH_FIELD_MENU_TITLE = 'Search in';

/** Muted word of the trigger before the selected field. */
export const SEARCH_FIELD_PREFIX = 'in';

/** Side of the magnifying glass, in pixels. */
export const SEARCH_ICON_SIZE = 18;

/** Box of the magnifying glass, drawn in 24 by 24 as the other line icons of the design. */
export const SEARCH_ICON_VIEW_BOX = '0 0 24 24';

/** Handle of the magnifying glass, from its lens of radius 7 at (11, 11). */
export const SEARCH_ICON_HANDLE_PATH = 'm20 20-3.5-3.5';
