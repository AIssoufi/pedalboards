// Constants
import { PLUGIN_ORDERS } from '../../../utils/catalogue-query/constants';

/** Visible label of the menu of the sorts, which names its trigger and titles its list. */
export const SORT_LABEL = 'Sort by';

/**
 * Sorts of the catalogue, as the options of their menu: the name of the sort and how it groups
 * the plugins.
 *
 * @type {import('../../../components/select-menu/utils').SelectMenuOption[]}
 */
export const SORT_OPTIONS = Object.freeze([
  { value: PLUGIN_ORDERS.NAME, label: 'Name, A to Z', hint: 'Alphabetical' },
  { value: PLUGIN_ORDERS.NAME_DESCENDING, label: 'Name, Z to A', hint: 'Reverse alphabetical' },
  { value: PLUGIN_ORDERS.BRAND, label: 'Brand', hint: 'Grouped by maker' },
  { value: PLUGIN_ORDERS.CATEGORY, label: 'Category', hint: 'Grouped by effect type' }
]);

/** Words after the count of the plugins of a search or a filter. */
export const RESULT_NOUNS = Object.freeze({ ONE: 'result', OTHER: 'results' });

/** Words after the count of all the plugins. */
export const LIBRARY_NOUNS = Object.freeze({ ONE: 'plugin in the library', OTHER: 'plugins in the library' });
