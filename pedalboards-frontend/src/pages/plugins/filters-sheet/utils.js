// Constants
import { FILTERS_LABEL, PLUGIN_NOUNS, SHOW_RESULTS_TEXT } from './constants';
import { RESULT_NOUNS } from '../catalogue-toolbar/constants';

// Utils
import { isPageCount } from '../../../utils/page';

/**
 * Builds the name of the button that opens the sheet, which tells how many filters are on, as its
 * badge does.
 *
 * @param {unknown} activeCount - Number of filters on.
 * @returns {string} "Filters", followed by the number of filters on when there are some.
 * @example
 * buildFiltersButtonName(2); // 'Filters (2 on)'
 * buildFiltersButtonName(0); // 'Filters'
 */
export const buildFiltersButtonName = (activeCount) => {
  const hasActiveFilters = Number.isInteger(activeCount) && activeCount > 0;
  return hasActiveFilters ? `${FILTERS_LABEL} (${activeCount} on)` : FILTERS_LABEL;
};

/**
 * Builds the text of the button of the sheet that closes it on the plugins it filters.
 *
 * @param {Object} [params]
 * @param {unknown} params.pluginCount - Number of plugins of the results.
 * @param {boolean} [params.isNarrowed=false] - Whether a search or a filter narrows the plugins.
 * @param {boolean} [params.isCountKnown=true] - Whether the count is up to date, false while the
 *   plugins load.
 * @returns {string} Such as "Show 12 results" or "Show 50 plugins", or "Show results" while the
 *   count is unknown.
 */
export const buildShowResultsText = ({ pluginCount, isNarrowed = false, isCountKnown = true } = {}) => {
  if (!isCountKnown || !isPageCount(pluginCount)) return SHOW_RESULTS_TEXT;

  const nouns = isNarrowed ? RESULT_NOUNS : PLUGIN_NOUNS;
  const noun = pluginCount === 1 ? nouns.ONE : nouns.OTHER;
  return `Show ${pluginCount} ${noun}`;
};
