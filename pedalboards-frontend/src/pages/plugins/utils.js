// Constants
import { EMPTY_STATE_TEXT } from '../../constants/search';
import { LOADING_STATUS_TEXT, NO_STATUS_TEXT } from './constants';

// Utils
import { isFacetValue, toBrandList } from '../../utils/catalogue-query';

/**
 * Builds what the status region of the plugins page reads to a screen reader: the waiting while
 * the plugins load, then the number of plugins found. A failed request has its own alert, so the
 * region reads nothing.
 *
 * @param {Object} params
 * @param {number} [params.pluginCount=0] - Number of plugins of the results, on all their pages.
 * @param {boolean} [params.isLoading=false] - Whether the plugins are loading.
 * @param {boolean} [params.hasFailed=false] - Whether the last request failed.
 * @returns {string} The waiting, the number of plugins, the empty state, or an empty text.
 * @example
 * buildResultsStatus({ pluginCount: 12 }); // '12 plugins found'
 * buildResultsStatus({ pluginCount: 1 }); // '1 plugin found'
 * buildResultsStatus({ pluginCount: 0 }); // 'No plugin matches your search!'
 * buildResultsStatus({ isLoading: true }); // 'Loading plugins'
 */
const buildResultsStatus = ({ pluginCount = 0, isLoading = false, hasFailed = false } = {}) => {
  if (isLoading) return LOADING_STATUS_TEXT;
  if (hasFailed) return NO_STATUS_TEXT;
  if (pluginCount === 0) return EMPTY_STATE_TEXT;

  const noun = pluginCount === 1 ? 'plugin' : 'plugins';

  return `${pluginCount} ${noun} found`;
};

/**
 * Counts the filters on in a query of the catalogue: its category and each of its brands.
 *
 * @param {Partial<import('../../utils/catalogue-query').CatalogueQuery>} [query] - Query of the
 *   catalogue.
 * @returns {number} The number of filters on, 0 without a query.
 * @example
 * countActiveFilters({ category: 'Delay', brands: ['MDA', 'TAP'] }); // 3
 */
const countActiveFilters = (query) => {
  const hasCategory = isFacetValue(query?.category);
  return (hasCategory ? 1 : 0) + toBrandList(query?.brands).length;
};

export { buildResultsStatus, countActiveFilters };
