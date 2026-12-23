// Answers that the smoke test gives the built frontend in place of the API, read from fixture
// plugins: the smoke test runs without the core service and without the live site

// Constants
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  FACET_PARAMS,
  FACETS_PATHNAME,
  MAX_PAGE_SIZE,
  MESSAGES,
  PAGE_PARAMS,
  PLUGIN_PATHNAME_PATTERN,
  PLUGINS_PATHNAME,
  SEARCH_PARAM_PATTERN,
  SESSION_PATHNAME,
  STATUS
} from './constants.mjs';

/**
 * @typedef {Object} FixtureAnswer
 * @property {number} status - HTTP status of the answer.
 * @property {unknown} body - Body of the answer, sent as JSON.
 */

/**
 * @typedef {Object} FixturePlugin
 * @property {string} _id - Id of the plugin, as the API names it.
 * @property {string} [name] - Name of the plugin.
 * @property {string} [label] - Name printed on its card.
 * @property {string} [brand] - Brand of the plugin.
 * @property {string[]} [categories] - Categories of the plugin.
 * @property {Object<string, string[]> | null} [systems] - Formats of the plugin on each system it is
 *   known to run on, null when nobody has told them.
 */

/**
 * Reads a whole number of a query parameter between 1 and a maximum, as the API reads its
 * pagination.
 *
 * @param {Object} params
 * @param {string | null} params.value - Value of the parameter, null when it is missing.
 * @param {number} params.fallback - Number given for a missing or invalid value.
 * @param {number} [params.max] - Largest number given; a larger one is lowered to it.
 * @returns {number} The number.
 */
const parsePositiveInteger = ({ value, fallback, max = Number.MAX_SAFE_INTEGER }) => {
  const number = Number(value);
  const isPositiveInteger = value !== null && Number.isInteger(number) && number >= 1;

  return isPositiveInteger ? Math.min(number, max) : fallback;
};

/**
 * Tells whether a text holds another one, the case aside, as the LIKE search of the API does.
 *
 * @param {Object} params
 * @param {unknown} params.value - Value of a field of a plugin: a text or a list of texts.
 * @param {string} params.text - Searched text.
 * @returns {boolean} Whether the value, or one of its texts, holds the searched text.
 */
const holdsText = ({ value, text }) => {
  const values = Array.isArray(value) ? value : [value];

  const searchedText = text.toLowerCase();

  return values.some(item => typeof item === 'string' && item.toLowerCase().includes(searchedText));
};

/**
 * Tells whether a text is one of a list, the case aside, as the facet filters of the API do.
 *
 * @param {Object} params
 * @param {unknown} params.value - A text of a plugin.
 * @param {string[]} params.texts - Texts of the filter.
 * @returns {boolean} Whether the value is one of the texts.
 */
const isOneOf = ({ value, texts }) => (
  typeof value === 'string' && texts.some(text => text.toLowerCase() === value.toLowerCase())
);

/**
 * Builds the filter of a page of plugins from the parameters of its request: a plugin matches
 * when one of its searched fields holds the searched text, and when it is known to run on one of the
 * systems, and has one of the brands, one of the categories and one of the ids asked, as the API
 * combines them.
 *
 * @param {URLSearchParams} searchParams - Parameters of the request.
 * @returns {(plugin: FixturePlugin) => boolean} The filter of the plugins.
 */
const buildPluginFilter = (searchParams) => {
  const searches = [...searchParams]
    .map(([param, text]) => [param.match(SEARCH_PARAM_PATTERN)?.[1], text])
    .filter(([field]) => field !== undefined);
  const systems = searchParams.getAll(FACET_PARAMS.SYSTEM);
  const brands = searchParams.getAll(FACET_PARAMS.BRAND);
  const categories = searchParams.getAll(FACET_PARAMS.CATEGORY);
  const ids = searchParams.getAll(FACET_PARAMS.ID);

  return (plugin) => {
    const isSearchMatched = searches.length === 0
      || searches.some(([field, text]) => holdsText({ value: plugin[field], text }));
    const isSystemMatched = systems.length === 0
      || Object.keys(plugin.systems ?? {}).some(system => isOneOf({ value: system, texts: systems }));
    const isBrandMatched = brands.length === 0 || isOneOf({ value: plugin.brand, texts: brands });
    const isCategoryMatched = categories.length === 0
      || (plugin.categories ?? []).some(category => isOneOf({ value: category, texts: categories }));
    const isIdMatched = ids.length === 0 || ids.includes(plugin._id);

    return isSearchMatched && isSystemMatched && isBrandMatched && isCategoryMatched && isIdMatched;
  };
};

/**
 * Answers a page of the plugins that match the request, in the order of the fixtures. The sort
 * of the request is not applied.
 *
 * @param {Object} params
 * @param {FixturePlugin[]} params.plugins - Fixture plugins.
 * @param {URLSearchParams} params.searchParams - Parameters of the request.
 * @returns {FixtureAnswer} The page, with the count of the matching plugins and of the pages.
 */
const answerPluginPage = ({ plugins, searchParams }) => {
  const page = parsePositiveInteger({
    value: searchParams.get(PAGE_PARAMS.PAGE), fallback: DEFAULT_PAGE
  });
  const pageSize = parsePositiveInteger({
    value: searchParams.get(PAGE_PARAMS.PAGE_SIZE), fallback: DEFAULT_PAGE_SIZE, max: MAX_PAGE_SIZE
  });
  const matches = plugins.filter(buildPluginFilter(searchParams));
  const start = (page - 1) * pageSize;

  return {
    status: STATUS.OK,
    body: {
      msg: MESSAGES.PLUGINS_FOUND,
      data: matches.slice(start, start + pageSize),
      count: matches.length,
      currentPage: page,
      numberPages: Math.ceil(matches.length / pageSize)
    }
  };
};

/**
 * Counts the plugins of each value of a facet, sorted by value.
 *
 * @param {string[]} values - Value of the facet for each plugin, once per plugin and value.
 * @returns {{ name: string, count: number }[]} Each value with its number of plugins.
 */
const countValues = (values) => {
  const counts = Map.groupBy(values, value => value);

  return [...counts]
    .map(([name, occurrences]) => ({ name, count: occurrences.length }))
    .sort((first, second) => first.name.localeCompare(second.name));
};

/**
 * Answers the brands and the categories of the plugins, each with its number of plugins.
 *
 * @param {FixturePlugin[]} plugins - Fixture plugins.
 * @returns {FixtureAnswer} The facets.
 */
const answerFacets = (plugins) => ({
  status: STATUS.OK,
  body: {
    msg: MESSAGES.FACETS_FOUND,
    data: {
      brands: countValues(plugins.map(({ brand }) => brand).filter(brand => typeof brand === 'string')),
      categories: countValues(plugins.flatMap(plugin => plugin.categories ?? []))
    }
  }
});

/**
 * Answers one plugin, or a 404 when no fixture has its id.
 *
 * @param {Object} params
 * @param {FixturePlugin[]} params.plugins - Fixture plugins.
 * @param {string} params.encodedId - Last segment of the route, the encoded id of the plugin.
 * @returns {FixtureAnswer} The plugin, or the 404 of the API.
 */
const answerPlugin = ({ plugins, encodedId }) => {
  const plugin = plugins.find(({ _id }) => encodeURIComponent(_id) === encodedId);

  return plugin === undefined
    ? { status: STATUS.NOT_FOUND, body: { msg: MESSAGES.PLUGIN_NOT_FOUND } }
    : { status: STATUS.OK, body: { msg: MESSAGES.PLUGIN_FOUND, data: plugin } };
};

/**
 * Answers a request of the API from fixture plugins, as the core service would for a visitor
 * signed out. A route without a fixture answers 501, so that the page that asked it logs an error
 * and fails the smoke test, until the route gets its fixture here.
 *
 * @param {Object} params
 * @param {URL | string} params.url - URL of the request, on any origin.
 * @param {FixturePlugin[]} [params.plugins] - Fixture plugins, in the order of their names.
 * @returns {FixtureAnswer} The answer to send.
 * @example
 * answerApiRequest({ url: 'https://pedalboards.issoufi.fr/api/plugin/abgate', plugins });
 * // { status: 200, body: { msg: 'plugin details', data: { _id: 'abgate', ... } } }
 */
const answerApiRequest = ({ url, plugins } = {}) => {
  const requestUrl = URL.parse(url);
  if (requestUrl === null) return { status: STATUS.BAD_REQUEST, body: { msg: MESSAGES.BAD_URL } };

  const fixtures = Array.isArray(plugins) ? plugins : [];
  const { pathname, searchParams } = requestUrl;
  const encodedId = pathname.match(PLUGIN_PATHNAME_PATTERN)?.[1];

  if (pathname === SESSION_PATHNAME) return { status: STATUS.OK, body: null };
  if (pathname === FACETS_PATHNAME) return answerFacets(fixtures);
  if (pathname === PLUGINS_PATHNAME) return answerPluginPage({ plugins: fixtures, searchParams });
  if (encodedId !== undefined) return answerPlugin({ plugins: fixtures, encodedId });

  return { status: STATUS.NOT_IMPLEMENTED, body: { msg: `No fixture answers ${pathname}` } };
};

export { answerApiRequest };
