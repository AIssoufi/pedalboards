// Constants
import { SEARCH_FIELD_OPTIONS } from '../../../components/search/constants';
import { SYSTEM_NAMES } from '../../../constants/plugin-facts';
import {
  CLOSING_QUOTE,
  EMPTY_KINDS,
  FAVOURITES_FILTER_TEXT,
  FAVOURITES_HELP_TEXT,
  FAVOURITES_TITLE,
  FILTERS_HELP_TEXT,
  FILTERS_NOTE_TEXT,
  FILTERS_TITLE,
  OPENING_QUOTE,
  SEARCH_FIELD_WORDS,
  SEARCH_HELP_TEXT,
  SEARCH_IN_FIELD_START,
  SEARCH_TITLE_START,
  SUGGESTED_CATEGORIES
} from './constants';

// Utils
import {
  createCatalogueSearch, isFacetValue, isSameFacetValue, isSystem, toBrandList
} from '../../../utils/catalogue-query';

/**
 * A filter on in the catalogue, which a chip of the empty state removes.
 *
 * @typedef {Object} ActiveFilter
 * @property {string} key - Key of the chip, unique among the filters.
 * @property {string} label - Text of the chip: the name of the system, the category, the brand, or
 *   "Favourites".
 * @property {Partial<import('../../../utils/catalogue-query').CatalogueQuery>} changes - Changes of
 *   the query that remove the filter.
 */

/**
 * Reads the search of a query, if any.
 *
 * @param {unknown} query - Query of the catalogue.
 * @returns {import('../../../utils/catalogue-query').CatalogueSearch | null} The search, or null.
 */
const readSearch = query => createCatalogueSearch(query?.search ?? {});

/**
 * Tells whether a facet of the plugins narrows a query: its system, its category or a brand.
 *
 * @param {unknown} query - Query of the catalogue.
 * @returns {boolean} True when one of them is picked.
 */
const hasFacet = query => (
  isSystem(query?.system) || isFacetValue(query?.category) || toBrandList(query?.brands).length > 0
);

/**
 * Tells whether a filter narrows a query: its system, its category, a brand, or the favourites only.
 *
 * @param {unknown} query - Query of the catalogue.
 * @returns {boolean} True when a filter is on.
 * @example
 * hasActiveFilter({ brands: ['MDA'] }); // true
 * hasActiveFilter({ search: { field: 'name', text: 'Gx' } }); // false
 */
const hasActiveFilter = query => hasFacet(query) || query?.favouritesOnly === true;

/**
 * Picks the state of a catalogue that lists no plugin, from what narrows it: its search first, then
 * its system, category or brands, then the favourites only.
 *
 * @param {unknown} query - Query of the catalogue.
 * @returns {string | null} One of EMPTY_KINDS, or null when nothing narrows the catalogue.
 * @example
 * pickEmptyKind({ search: { field: 'name', text: 'fuzz' }, category: 'Delay' }); // 'search'
 * pickEmptyKind({ category: 'Delay', favouritesOnly: true }); // 'filters'
 * pickEmptyKind({ favouritesOnly: true }); // 'favourites'
 * pickEmptyKind({}); // null
 */
const pickEmptyKind = (query) => {
  if (readSearch(query)) return EMPTY_KINDS.SEARCH;
  if (hasFacet(query)) return EMPTY_KINDS.FILTERS;
  if (query?.favouritesOnly === true) return EMPTY_KINDS.FAVOURITES;
  return null;
};

/**
 * Quotes a searched text.
 *
 * @param {string} text - Searched text.
 * @returns {string} The text between curly quotes.
 */
const quote = text => `${OPENING_QUOTE}${text}${CLOSING_QUOTE}`;

/**
 * Builds the heading of a search without a result, which names its field and its text.
 *
 * @param {unknown} search - Search of the catalogue.
 * @returns {string} The heading, or an empty text without a search.
 * @example
 * buildSearchTitle({ field: 'name', text: 'fuzz' }); // 'No plugin called “fuzz”'
 * buildSearchTitle({ field: 'brand', text: 'Boss' }); // 'No plugin from a brand called “Boss”'
 */
const buildSearchTitle = (search) => {
  const shownSearch = createCatalogueSearch(search ?? {});
  if (!shownSearch) return '';

  return `${SEARCH_TITLE_START} ${SEARCH_FIELD_WORDS[shownSearch.field]} ${quote(shownSearch.text)}`;
};

/**
 * Builds the help of a search without a result, which says when a filter narrows it too.
 *
 * @param {Object} [params]
 * @param {boolean} [params.hasFilter=false] - Whether a filter narrows the search too.
 * @returns {string} The help.
 */
const buildSearchHelpText = ({ hasFilter = false } = {}) => (
  hasFilter === true ? `${SEARCH_HELP_TEXT} ${FILTERS_NOTE_TEXT}` : SEARCH_HELP_TEXT
);

/**
 * Lists the other fields that a search could look in, with the text of their button.
 *
 * @param {unknown} search - Search of the catalogue.
 * @returns {Array<{ field: string, text: string }>} The other fields, in the order of the menu of
 *   the search, or none without a search.
 * @example
 * listOtherSearchFields({ field: 'name', text: 'fuzz' });
 * // [{ field: 'brand', text: 'Search “fuzz” in brand' },
 * //  { field: 'category', text: 'Search “fuzz” in category' }]
 */
const listOtherSearchFields = (search) => {
  const shownSearch = createCatalogueSearch(search ?? {});
  if (!shownSearch) return [];

  return SEARCH_FIELD_OPTIONS
    .filter(option => option.value !== shownSearch.field)
    .map(option => ({
      field: option.value,
      text: `${SEARCH_IN_FIELD_START} ${quote(shownSearch.text)} in ${option.triggerLabel}`
    }));
};

/**
 * Picks the categories to suggest after a search without a result: those of SUGGESTED_CATEGORIES
 * that the library holds, spelt as the library spells them.
 *
 * @param {unknown} categories - Categories of the library, as the facets give them.
 * @returns {Array<string>} The categories, in the order of SUGGESTED_CATEGORIES.
 * @example
 * pickSuggestedCategories([{ name: 'reverb', count: 3 }, { name: 'Delay', count: 2 }]);
 * // ['Delay', 'reverb']
 */
const pickSuggestedCategories = (categories) => {
  const names = (Array.isArray(categories) ? categories : [])
    .map(category => category?.name)
    .filter(isFacetValue);

  return SUGGESTED_CATEGORIES
    .map(suggested => names.find(name => isSameFacetValue({ first: name, second: suggested })))
    .filter(name => name !== undefined);
};

/**
 * Lists the filters on in a query, each with the changes that remove it.
 *
 * @param {unknown} query - Query of the catalogue.
 * @returns {Array<ActiveFilter>} The system, then the category, then each brand, then the favourites
 *   only.
 * @example
 * buildActiveFilters({ system: 'macos', category: 'Reverb', brands: ['Guitarix'] });
 * // [{ key: 'system', label: 'macOS', changes: { system: null } },
 * //  { key: 'category', label: 'Reverb', changes: { category: null } },
 * //  { key: 'brand-Guitarix', label: 'Guitarix', changes: { brands: [] } }]
 */
const buildActiveFilters = (query) => {
  const brands = toBrandList(query?.brands);
  const systemFilters = isSystem(query?.system)
    ? [{ key: 'system', label: SYSTEM_NAMES.get(query.system), changes: { system: null } }]
    : [];
  const categoryFilters = isFacetValue(query?.category)
    ? [{ key: 'category', label: query.category, changes: { category: null } }]
    : [];
  const brandFilters = brands.map(brand => ({
    key: `brand-${brand}`,
    label: brand,
    changes: { brands: brands.filter(other => other !== brand) }
  }));
  const favouritesFilters = query?.favouritesOnly === true
    ? [{ key: 'favourites', label: FAVOURITES_FILTER_TEXT, changes: { favouritesOnly: false } }]
    : [];

  return [...systemFilters, ...categoryFilters, ...brandFilters, ...favouritesFilters];
};

/**
 * Builds what the status region reads when the catalogue lists no plugin: the heading of its state
 * and its help.
 *
 * @param {unknown} query - Query of the catalogue.
 * @returns {string | null} The text, or null when nothing narrows the catalogue.
 * @example
 * buildEmptyStatus({ favouritesOnly: true });
 * // 'No favourites yet. Tap the heart on any pedal to keep it here, ready for your next board.'
 */
const buildEmptyStatus = (query) => {
  const kind = pickEmptyKind(query);

  if (kind === EMPTY_KINDS.SEARCH) {
    return `${buildSearchTitle(query.search)}. ${buildSearchHelpText({ hasFilter: hasActiveFilter(query) })}`;
  }
  if (kind === EMPTY_KINDS.FILTERS) return `${FILTERS_TITLE}. ${FILTERS_HELP_TEXT}`;
  if (kind === EMPTY_KINDS.FAVOURITES) return `${FAVOURITES_TITLE}. ${FAVOURITES_HELP_TEXT}`;
  return null;
};

export {
  buildActiveFilters,
  buildEmptyStatus,
  buildSearchHelpText,
  buildSearchTitle,
  hasActiveFilter,
  listOtherSearchFields,
  pickEmptyKind,
  pickSuggestedCategories
};
