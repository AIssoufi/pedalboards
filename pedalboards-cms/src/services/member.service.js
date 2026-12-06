// Helpers
import { RequestHelper } from '../helpers';

// Utils
import { Env } from '../utils';

// Constants
import { SIGN_OUT_API_PATH, SIGNED_IN_MEMBER_PATH } from './constants';

/**
 * Calls about the person signed in to the admin, whose session the sign-in of the site opens: the
 * admin shares it (decision 0017).
 */
class MemberService {
  constructor() {
    // Without an address, as in production, the admin calls the API on its own origin
    this.url = Env.get('core_service') || window.location.origin;
  }

  /**
   * Loads the signed-in member.
   * @returns {Promise<Object>} the answer of the service, with `{ id, email, name, image, role }`
   * in `data`. It rejects with the status 401 when no one is signed in, and 403 when the account
   * is suspended
   */
  async getSignedInMember() {
    return RequestHelper.get(`${this.url}${SIGNED_IN_MEMBER_PATH}`);
  }

  /**
   * Ends the session, on the site and on the admin at once.
   * @returns {Promise<Object>} the answer of the service
   */
  async signOut() {
    return RequestHelper.post({ url: `${this.url}${SIGN_OUT_API_PATH}` });
  }
}

export default new MemberService();
