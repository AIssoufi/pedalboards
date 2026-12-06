/** Page of plugins asked for when the caller gives none */
const DEFAULT_PAGE = 1;

/** Number of plugins in a page when the caller gives none */
const DEFAULT_PAGE_SIZE = 10;

/** Message of a load or a change asked for a plugin without an id, shown to the user */
const MISSING_PLUGIN_ID_MESSAGE = 'The plugin has no id';

/**
 * Ids that `encodeURIComponent` leaves as they are and that the URL parser then removes as path
 * steps, so that the address of the plugin would name another resource
 */
const DOT_SEGMENTS = ['.', '..'];

/** Path of the admin routes of the plugins, which Cloudflare Access closes to visitors */
const ADMIN_PLUGINS_PATH = '/api/admin/plugins';

/** Path of the admin route that tells who is signed in, from the token of Cloudflare Access */
const SIGNED_IN_MEMBER_PATH = '/api/me';

const SIGN_OUT_API_PATH = '/api/auth/sign-out';

const SUBMISSIONS_API_PATH = '/api/me/submissions';

const SUBMISSION_IMAGE_PATH_END = '/image';

const MISSING_SUBMISSION_ID_MESSAGE = 'The proposal has no id';

/** Path of the review queue of the owner */
const REVIEW_API_PATH = '/api/admin/submissions';

/** End of the path of the counts of the review queue */
const REVIEW_COUNTS_PATH_END = '/counts';

/** End of the path of the decision on a proposal */
const DECISION_PATH_END = '/decision';

/** Path of the members, for the owner */
const MEMBERS_API_PATH = '/api/admin/members';

/** Path of the boards that the owner hid, for the owner */
const HIDDEN_BOARDS_API_PATH = '/api/admin/boards';

/** Message of a change asked for a member without an id, shown to the user */
const MISSING_MEMBER_ID_MESSAGE = 'The member has no id';

export {
  ADMIN_PLUGINS_PATH,
  DEFAULT_PAGE,
  DECISION_PATH_END,
  DEFAULT_PAGE_SIZE,
  DOT_SEGMENTS,
  HIDDEN_BOARDS_API_PATH,
  MEMBERS_API_PATH,
  MISSING_MEMBER_ID_MESSAGE,
  MISSING_PLUGIN_ID_MESSAGE,
  MISSING_SUBMISSION_ID_MESSAGE,
  REVIEW_API_PATH,
  REVIEW_COUNTS_PATH_END,
  SIGN_OUT_API_PATH,
  SIGNED_IN_MEMBER_PATH,
  SUBMISSION_IMAGE_PATH_END,
  SUBMISSIONS_API_PATH
};
