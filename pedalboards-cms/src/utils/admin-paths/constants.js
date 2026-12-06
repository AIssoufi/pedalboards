/** Address of the list of the plugins, the home page of the admin */
export const PLUGINS_PATH = '/plugins';

/** Address of the form that adds a plugin */
export const NEW_PLUGIN_PATH = '/plugins/new';

/** Route of the form that edits a plugin, whose id is the `id` parameter */
export const EDIT_PLUGIN_ROUTE = '/plugins/:id/edit';

/** Home of the author space, where a member or an author finds their plugins and proposals */
export const MY_PLUGINS_PATH = '/my-plugins';

/** Form of the author space that proposes a new plugin */
export const PROPOSE_PLUGIN_PATH = '/my-plugins/new';

/** Route of the form that proposes changes to a plugin of the member */
export const PROPOSE_CHANGES_ROUTE = '/my-plugins/:id/changes';

/** Route of the form that corrects a proposal and sends it again */
export const EDIT_PROPOSAL_ROUTE = '/my-plugins/proposals/:submissionId';

/** Review queue of the owner, whose tab the `status` of the query names */
export const REVIEW_QUEUE_PATH = '/review';

/** Route of the review of one proposal */
export const REVIEW_PROPOSAL_ROUTE = '/review/:submissionId';

/** Members page of the owner */
export const MEMBERS_PATH = '/members';

/** Page of the boards that the owner hid, which they open on the site to show again (#349) */
export const HIDDEN_BOARDS_PATH = '/hidden-boards';
