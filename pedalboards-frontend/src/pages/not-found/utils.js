// Constants
import { PLUGIN_DETAILS_PATHNAME } from '../../constants/routes';
import { DEFAULT_SEARCH_FIELD } from '../../utils/catalogue-query/constants';
import {
  ELLIPSIS, MAX_SHOWN_PATH_LENGTH, PAGE_TEXT_END, PLUGIN_TEXT_END
} from './constants';

// Utils
import { buildCatalogueLink, createCatalogueSearch } from '../../utils/catalogue-query';

/**
 * Decodes a path for reading, such as `%20` into a space, keeping it as it is when it is not a
 * valid encoding.
 *
 * @param {string} pathname - Path of the URL.
 * @returns {string} The decoded path.
 */
const decodePath = (pathname) => {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
};

/**
 * Builds the path shown in the help of the page: decoded, and cut with an ellipsis when it is
 * too long to read.
 *
 * @param {unknown} pathname - Path of the URL asked for.
 * @returns {string} The path to show, `/` when it is not a text.
 * @example
 * buildShownPath('/plugin/big%20muff'); // '/plugin/big muff'
 */
const buildShownPath = (pathname) => {
  const path = typeof pathname === 'string' && pathname !== '' ? decodePath(pathname) : '/';
  const characters = [...path];
  if (characters.length <= MAX_SHOWN_PATH_LENGTH) return path;

  return `${characters.slice(0, MAX_SHOWN_PATH_LENGTH).join('')}${ELLIPSIS}`;
};

/**
 * Tells whether a path names a plugin: `/plugin/` followed by an id.
 *
 * @param {unknown} pathname - Path of the URL.
 * @returns {boolean} True for the path of a plugin.
 * @example
 * isPluginPath('/plugin/big-muff'); // true
 * isPluginPath('/plugin'); // false
 */
const isPluginPath = (pathname) => {
  const start = `${PLUGIN_DETAILS_PATHNAME}/`;

  return typeof pathname === 'string' && pathname.startsWith(start) && pathname.length > start.length;
};

/**
 * Picks the end of the help, which says why a plugin or a page is missing.
 *
 * @param {unknown} pathname - Path of the URL asked for.
 * @returns {string} The end of the help.
 */
const pickHelpEnd = pathname => (isPluginPath(pathname) ? PLUGIN_TEXT_END : PAGE_TEXT_END);

/**
 * Builds the link of the search form: the catalogue searching the text in the names of the plugins,
 * or the whole catalogue for a blank text.
 *
 * @param {unknown} text - Text typed in the field.
 * @returns {{ pathname: string, search: string }} The location of the catalogue.
 * @example
 * buildSearchLink(' fuzz '); // { pathname: '/plugins', search: '?q=fuzz' }
 * buildSearchLink(''); // { pathname: '/plugins', search: '' }
 */
const buildSearchLink = text => buildCatalogueLink({
  search: createCatalogueSearch({ field: DEFAULT_SEARCH_FIELD, text })
});

export {
  buildSearchLink, buildShownPath, isPluginPath, pickHelpEnd
};
