// Helpers
import { RequestHelper } from '../helpers';

// Utils
import { Env } from '../utils';
import { isUsablePluginId } from './utils';

// Constants
import { MEMBERS_API_PATH, MISSING_MEMBER_ID_MESSAGE } from './constants';

/** Method of a change of a member */
const PATCH_METHOD = 'PATCH';

/**
 * Calls the routes of the members, under /api/admin/members, which the owner alone may call.
 */
class CommunityService {
  constructor() {
    // Without an address, as in production, the admin calls the API on its own origin
    this.url = Env.get('core_service') || window.location.origin;
  }

  /**
   * Loads the members whose name or address holds the search.
   * @param {string} [query] the search; every member without one
   * @returns {Promise<Object>} the answer of the service, with `{ members, total }` in `data`
   */
  async listMembers(query) {
    const search = typeof query === 'string' ? query.trim() : '';
    const address = `${this.url}${MEMBERS_API_PATH}`;

    return RequestHelper.get(search ? `${address}?${new URLSearchParams({ query: search })}` : address);
  }

  /**
   * Changes the role or the status of a member.
   * @param {Object} params
   * @param {string} params.id id of the member
   * @param {{ role: string } | { status: string }} params.change the new role or status
   * @returns {Promise<Object>} the answer of the service, with the member in `data`
   * @throws {Error} when the id cannot be the one of a member
   */
  async changeMember(params) {
    const { id, change } = params || {};
    if (!isUsablePluginId(id)) throw new Error(MISSING_MEMBER_ID_MESSAGE);

    return RequestHelper.sendJson({
      url: `${this.url}${MEMBERS_API_PATH}/${encodeURIComponent(id)}`,
      method: PATCH_METHOD,
      json: change
    });
  }
}

export default new CommunityService();
