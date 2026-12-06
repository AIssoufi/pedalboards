// Helpers
import { RequestHelper } from '../helpers';

// Utils
import { Env } from '../utils';
import { hasNoFavouriteToList, toApiParams } from '../utils/catalogue-query';
import { toPluginIdList } from '../utils/plugin-id';

// Constants
import { FIRST_PAGE } from '../utils/page/constants';
import { API_ID_PARAM } from '../utils/catalogue-query/constants';
import { DEFAULT_PAGE_SIZE, EMPTY_PLUGINS_ANSWER } from './constants';

/**
 * Client of the API of the core service. Each method rejects with a `RequestError` when the
 * request gets no usable answer (see `helpers/request.helper.js`).
 */
class PedalboardsService {
  constructor() {
    this.url = Env.get('core_service');
  }

  /**
   * Builds the URL of one plugin, with its id encoded so that a `?`, `#` or `/` in it stays in
   * the path segment.
   *
   * @param {string} id - Id of the plugin, such as 'mda-overdrive'.
   * @returns {string} The URL of the plugin in the API.
   */
  pluginUrl(id) {
    return `${this.url}/api/plugin/${encodeURIComponent(id)}`;
  }

  /**
   * Builds the URL of a page of plugins. A missing or null page or page size takes its default.
   *
   * @param {Object} [params]
   * @param {number} [params.page] - Page to read, from 1.
   * @param {number} [params.pageSize] - Number of plugins on each page.
   * @returns {URL} The URL of the page in the API.
   */
  pluginsUrl({ page, pageSize } = {}) {
    const url = new URL(`${this.url}/api/plugins`, window.location.origin);
    url.searchParams.append('page', page ?? FIRST_PAGE);
    url.searchParams.append('pagesize', pageSize ?? DEFAULT_PAGE_SIZE);

    return url;
  }

  /**
   * Reads a page of the plugins that a query of the catalogue shows: its search, its filters and
   * its sort (see `toApiParams`). A query without them reads all the plugins, sorted by name. The
   * favourites only, while there is none, answer an empty list without a request: the API would
   * read no id as no filter.
   *
   * @param {Object} [params]
   * @param {Partial<import('../utils/catalogue-query').CatalogueQuery>} [params.query] - Query of
   *   the catalogue, whose page is the page to read.
   * @param {number} [params.pageSize] - Number of plugins on each page.
   * @returns {Promise<*>} The answer of the API.
   */
  async findPlugins({ query, pageSize } = {}) {
    if (hasNoFavouriteToList(query)) return EMPTY_PLUGINS_ANSWER;

    const url = this.pluginsUrl({ page: query?.page, pageSize });

    toApiParams(query).forEach((value, param) => {
      url.searchParams.append(param, value);
    });

    return RequestHelper.get(url);
  }

  /**
   * Reads the plugins of some ids, on one page: the columns of the compare page or the pedals of
   * the builder. The API answers them in the order of their labels and leaves out the ids it does
   * not know. Without a valid id, it answers an empty list without a request: the API would read
   * no id as no filter.
   *
   * @param {unknown} ids - Ids of the plugins, each once, up to MAX_PLUGIN_ID_COUNT; the others are
   *   dropped.
   * @returns {Promise<*>} The answer of the API.
   */
  async findPluginsByIds(ids) {
    const pluginIds = toPluginIdList(ids);
    if (pluginIds.length === 0) return EMPTY_PLUGINS_ANSWER;

    const url = this.pluginsUrl({ page: FIRST_PAGE, pageSize: pluginIds.length });
    pluginIds.forEach((id) => {
      url.searchParams.append(API_ID_PARAM, id);
    });

    return RequestHelper.get(url);
  }

  /**
   * Reads the brands and the categories of the plugins, each with its number of plugins.
   *
   * @returns {Promise<*>} The answer of the API, `{ data: { brands, categories } }`.
   */
  async getFacets() {
    return RequestHelper.get(`${this.url}/api/facets`);
  }

  async getPlugin(id) {
    return RequestHelper.get(this.pluginUrl(id));
  }

  /**
   * Reads a public pedalboard by the slug of its page, with the display name of its author and
   * their other public boards. A private, deleted or unknown board rejects with a 404.
   *
   * @param {string} slug - Slug of the page, such as 'k7mq2x9pa4re', encoded in the path.
   * @returns {Promise<*>} The answer of the API, `{ data: { slug, name, description, pedals,
   *   updatedAt, author, otherBoards } }`.
   */
  async getPublicBoard(slug) {
    return RequestHelper.get(`${this.url}/api/boards/${encodeURIComponent(slug)}`);
  }
}

export default new PedalboardsService();
