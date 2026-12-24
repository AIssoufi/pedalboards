// Constants
import { EMPTY_CATALOGUE_TEXT } from '../../constants/catalogue';
import { FAVOURITES_KEY_SEPARATOR, LOADING_STATUS_TEXT, NO_STATUS_TEXT } from './constants';

// Utils
import { isFacetValue, isSystem, toBrandList } from '../../utils/catalogue-query';
import { toPluginIdList } from '../../utils/plugin-id';
import { isNonBlankText } from '../../utils/text';

/**
 * Builds what the status region of the plugins page reads to a screen reader: the waiting while
 * the plugins load, then the number of plugins found, or the empty state. A failed request has its
 * own alert, so the region reads nothing.
 *
 * @param {Object} params
 * @param {number} [params.pluginCount=0] - Number of plugins of the results, on all their pages.
 * @param {boolean} [params.isLoading=false] - Whether the plugins are loading.
 * @param {boolean} [params.hasFailed=false] - Whether the last request failed.
 * @param {string | null} [params.emptyText] - Heading and help of the panel that the page shows when
 *   a search or a filter finds no plugin. EMPTY_CATALOGUE_TEXT when it is not a text, since nothing
 *   narrows the list then.
 * @returns {string} The waiting, the number of plugins, the empty state, or an empty text.
 * @example
 * buildResultsStatus({ pluginCount: 12 }); // '12 plugins found'
 * buildResultsStatus({ pluginCount: 1 }); // '1 plugin found'
 * buildResultsStatus({ pluginCount: 0 }); // 'No plugins in the catalogue yet.'
 * buildResultsStatus({ pluginCount: 0, emptyText: 'No favourites yet.' }); // 'No favourites yet.'
 * buildResultsStatus({ isLoading: true }); // 'Loading plugins'
 */
const buildResultsStatus = ({
  pluginCount = 0, isLoading = false, hasFailed = false, emptyText
} = {}) => {
  if (isLoading) return LOADING_STATUS_TEXT;
  if (hasFailed) return NO_STATUS_TEXT;
  if (pluginCount === 0) return isNonBlankText(emptyText) ? emptyText : EMPTY_CATALOGUE_TEXT;

  const noun = pluginCount === 1 ? 'plugin' : 'plugins';

  return `${pluginCount} ${noun} found`;
};

/**
 * Counts the filters on in a query of the catalogue: its system, its category, each of its brands,
 * and the "Favourites only" switch.
 *
 * @param {Partial<import('../../utils/catalogue-query').CatalogueQuery>} [query] - Query of the
 *   catalogue.
 * @returns {number} The number of filters on, 0 without a query.
 * @example
 * countActiveFilters({ system: 'windows', category: 'Delay', brands: ['MDA', 'TAP'] }); // 4
 */
const countActiveFilters = (query) => {
  const singleFilters = [isSystem(query?.system), isFacetValue(query?.category), query?.favouritesOnly === true];

  return singleFilters.filter(Boolean).length + toBrandList(query?.brands).length;
};

/**
 * Builds the key under which the store keeps the list of a URL: its query string, followed by the
 * favourites when the list shows them only, since the same URL then lists other plugins once the
 * favourites change.
 *
 * @param {Object} params
 * @param {string} params.search - Query string of the URL.
 * @param {Partial<import('../../utils/catalogue-query').CatalogueQuery>} [params.query] -
 *   Query that the URL holds.
 * @param {unknown} [params.favouriteIds] - Ids of the favourites, as the store gives them.
 * @returns {string} The query string alone, or followed by the favourites.
 * @example
 * buildListKey({ search: 'q=Gx', query: {}, favouriteIds: ['abgate'] }); // 'q=Gx'
 * buildListKey({ search: 'favourites=only', query: { favouritesOnly: true }, favouriteIds: ['abgate'] });
 * // 'favourites=only#favourites=["abgate"]'
 */
const buildListKey = ({ search, query, favouriteIds }) => {
  const isFavouritesOnly = query?.favouritesOnly === true;
  if (!isFavouritesOnly) return search;

  return `${search}${FAVOURITES_KEY_SEPARATOR}${JSON.stringify(toPluginIdList(favouriteIds))}`;
};

export { buildListKey, buildResultsStatus, countActiveFilters };
