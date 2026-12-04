// Constants
import { COMPARE_PATHNAME } from '../../constants/routes';
import { MAX_COMPARE_COUNT } from '../../redux/compare/constants';
import { COMPARE_IDS_PARAM, COMPARE_IDS_SEPARATOR, MAX_COMPARE_IDS_LENGTH } from './constants';

// Utils
import { isPluginId } from '../plugin-id';

/**
 * Keeps the plugins that the compare page can show side by side: valid ids, each once, the first
 * MAX_COMPARE_COUNT of them.
 *
 * @param {unknown} ids - Ids of the plugins, from the URL or the store.
 * @returns {Array<string>} The ids, in their order, without spaces around them; none when the
 *   value is not a list.
 * @example
 * toCompareIds(['abgate', ' abgate ', '', 'rkr-distortion']); // ['abgate', 'rkr-distortion']
 */
export const toCompareIds = (ids) => {
  if (!Array.isArray(ids)) return [];

  const trimmedIds = ids.filter(isPluginId).map(id => id.trim());
  return [...new Set(trimmedIds)].slice(0, MAX_COMPARE_COUNT);
};

/**
 * Reads the plugins that a URL of the compare page names, such as `ids=abgate,rkr-distortion`. A
 * shared link may be edited by hand: unknown ids show no column, while repeated, blank or extra
 * ids are dropped here.
 *
 * @param {unknown} value - Value of the `ids` parameter, as `URLSearchParams.get` gives it.
 * @returns {Array<string>} The ids, in their order, up to MAX_COMPARE_COUNT; none for a value
 *   that is not a text or is too long.
 * @example
 * parseCompareIds('abgate,rkr-distortion,abgate'); // ['abgate', 'rkr-distortion']
 * parseCompareIds(null); // []
 */
export const parseCompareIds = (value) => {
  const isReadable = typeof value === 'string' && value.length <= MAX_COMPARE_IDS_LENGTH;
  if (!isReadable) return [];

  return toCompareIds(value.split(COMPARE_IDS_SEPARATOR));
};

/**
 * Builds the query string of the compare page for some plugins, which keeps the commas between
 * the ids readable and encodes the rest of each id.
 *
 * @param {unknown} ids - Ids of the plugins, in the order of their columns.
 * @returns {string} Such as `ids=abgate,rkr-distortion`, or `ids=` without a plugin.
 */
export const buildCompareSearch = (ids) => {
  const encodedIds = toCompareIds(ids).map(encodeURIComponent);
  return `${COMPARE_IDS_PARAM}=${encodedIds.join(COMPARE_IDS_SEPARATOR)}`;
};

/**
 * Builds the address of the compare page for some plugins, which a visitor can share.
 *
 * @param {unknown} ids - Ids of the plugins, in the order of their columns.
 * @returns {string} Such as `/compare?ids=abgate,rkr-distortion`, or `/compare` without a plugin.
 * @example
 * buildComparePath(['abgate']); // '/compare?ids=abgate'
 */
export const buildComparePath = (ids) => {
  const hasIds = toCompareIds(ids).length > 0;
  return hasIds ? `${COMPARE_PATHNAME}?${buildCompareSearch(ids)}` : COMPARE_PATHNAME;
};
