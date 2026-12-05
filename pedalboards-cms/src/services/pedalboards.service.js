// Helpers
import { RequestHelper } from '../helpers';

// Utils
import { Env } from '../utils';
import { capSearchText } from '../utils/search-text';
import { isUsablePluginId } from './utils';

// Constants
import {
  ADMIN_PLUGINS_PATH,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MISSING_PLUGIN_ID_MESSAGE,
  SIGNED_IN_OWNER_PATH
} from './constants';

class PedalboardService {
  constructor() {
    // Without an address, as in production, the admin calls the API on its own origin, where the
    // Worker serves /api/* (decision 0014)
    this.url = Env.get('core_service') || window.location.origin;
  }

  /**
   * Builds the address of a plugin, its id encoded so that a `/`, `?` or `#` stays in the id.
   * @param {string} id id of the plugin
   * @returns {string} the address of the plugin
   */
  buildPluginUrl(id) {
    return `${this.url}/api/plugin/${encodeURIComponent(id)}`;
  }

  /**
   * Builds the address of a plugin among the admin routes, which change it, its id encoded.
   * @param {string} id id of the plugin
   * @returns {string} the address of the plugin, under /api/admin/plugins
   */
  buildAdminPluginUrl(id) {
    return `${this.url}${ADMIN_PLUGINS_PATH}/${encodeURIComponent(id)}`;
  }

  /**
   * Counts every plugin of the catalogue.
   * @returns {Promise<Object>} the answer of the service, with the number in `data`
   */
  async countPlugins() {
    return RequestHelper.get(`${this.url}/api/plugins/count`);
  }

  /**
   * Loads each brand and each category of the catalogue, with the number of plugins that have it.
   * @returns {Promise<Object>} the answer of the service, with `brands` and `categories` in `data`
   */
  async getFacets() {
    return RequestHelper.get(`${this.url}/api/facets`);
  }

  /**
   * Loads a page of every plugin.
   * @param {Object|null} [params]
   * @param {number} [params.page=1] number of the page, from 1
   * @param {number} [params.pageSize=10] number of plugins in a page
   * @returns {Promise<Object>} the page, with its plugins in `data`
   */
  async getPlugins(params) {
    const { page = DEFAULT_PAGE, pageSize = DEFAULT_PAGE_SIZE } = params || {};
    const url = new URL(`${this.url}/api/plugins`);

    url.searchParams.append('page', page);
    url.searchParams.append('pagesize', pageSize);

    return RequestHelper.get(url);
  }

  /**
   * Loads a page of the plugins that match a search.
   * @param {Object|null} [params]
   * @param {URLSearchParams} [params.searchParams] fields to filter by, as `name=gate`. Without
   * them, every plugin matches
   * @param {number} [params.page=1] number of the page, from 1
   * @param {number} [params.pageSize=10] number of plugins in a page
   * @returns {Promise<Object>} the page, with its plugins in `data`
   */
  async findPlugins(params) {
    const { searchParams, page = DEFAULT_PAGE, pageSize = DEFAULT_PAGE_SIZE } = params || {};
    const url = new URL(`${this.url}/api/plugins`);

    url.searchParams.append('page', page);
    url.searchParams.append('pagesize', pageSize);

    if (searchParams instanceof URLSearchParams) {
      for (const pair of searchParams.entries()) {
        // The API refuses a text whose LIKE pattern is longer than D1 takes: send its longest start
        url.searchParams.append(`filterby[${pair[0]}]`, capSearchText(pair[1]));
      }
    }

    return RequestHelper.get(url);
  }

  /**
   * Loads a plugin.
   * @param {string} id id of the plugin. Without it, or with `.` or `..`, nothing is sent and the
   * promise rejects
   * @returns {Promise<Object>} the answer of the service, with the plugin in `data`
   */
  async getPlugin(id) {
    if (!isUsablePluginId(id)) throw new Error(MISSING_PLUGIN_ID_MESSAGE);

    const url = this.buildPluginUrl(id);

    return RequestHelper.get(url);
  }

  /**
   * Replaces the fields of a plugin.
   * @param {Object|null} [params]
   * @param {string} [params.id] id of the plugin. Without it, or with `.` or `..`, nothing is sent
   * and the promise rejects
   * @param {FormData} [params.formData] new fields of the plugin
   * @returns {Promise<Object>} the answer of the service, with the plugin in `data`
   */
  async updatePlugin(params) {
    const { id, formData } = params || {};

    if (!isUsablePluginId(id)) throw new Error(MISSING_PLUGIN_ID_MESSAGE);

    const url = this.buildAdminPluginUrl(id);

    return RequestHelper.put({ url, body: formData });
  }

  /**
   * Loads the identity of the signed-in owner, which the API reads from the token of Cloudflare
   * Access.
   * @returns {Promise<Object>} the answer of the service, with `{ email }` in `data`
   */
  async getSignedInOwner() {
    return RequestHelper.get(`${this.url}${SIGNED_IN_OWNER_PATH}`);
  }

  /**
   * Creates a plugin.
   * @param {FormData} data fields of the new plugin, with its image if any
   * @returns {Promise<Object>} the answer of the service, with the plugin in `data`
   */
  async createPlugin(data) {
    const url = `${this.url}${ADMIN_PLUGINS_PATH}`;

    return RequestHelper.post({ url, body: data });
  }

  /**
   * Deletes a plugin.
   * @param {Object|null} [params]
   * @param {string} [params.id] id of the plugin. Without it, or with `.` or `..`, nothing is sent
   * and the promise rejects
   * @returns {Promise<Object>} the answer of the service
   */
  async deletePlugin(params) {
    const { id } = params || {};

    if (!isUsablePluginId(id)) throw new Error(MISSING_PLUGIN_ID_MESSAGE);

    return RequestHelper.remove(this.buildAdminPluginUrl(id));
  }
}

export default new PedalboardService();
