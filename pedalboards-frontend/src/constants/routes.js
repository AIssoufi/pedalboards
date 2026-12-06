/** Origin of the deployed site, which starts the canonical address of each page. */
export const SITE_ORIGIN = 'https://pedalboards.issoufi.fr';

/** Path of the home page, which redirects to the list of the plugins. */
export const HOME_PATHNAME = '/';

/** Path of the page that lists the plugins. */
export const PLUGINS_PATHNAME = '/plugins';

/** Start of the path of the page of one plugin, which its id ends. */
export const PLUGIN_DETAILS_PATHNAME = '/plugin';

/** Route pattern of the page of one plugin, for the router: its `id` parameter names the plugin. */
export const PLUGIN_DETAILS_ROUTE = `${PLUGIN_DETAILS_PATHNAME}/:id`;

/** Path of the page that compares the plugins of the compare selection side by side. */
export const COMPARE_PATHNAME = '/compare';

/** Path of the pedalboard builder, which a shared link completes with the chain. */
export const BOARD_PATHNAME = '/board';

/** Path of the page that says what the site keeps about its visitors and members. */
export const PRIVACY_PATHNAME = '/privacy';

/** Path of the terms of use. */
export const TERMS_PATHNAME = '/terms';

/** Path of the legal notice: who publishes the site and who hosts it. */
export const LEGAL_NOTICE_PATHNAME = '/legal';

/** Path of the page where a visitor signs in, or creates an account with the same buttons. */
export const SIGN_IN_PATHNAME = '/signin';

/** Path of the page that lists the pedalboards kept in the account of the member. */
export const MY_BOARDS_PATHNAME = '/me/boards';

/** Path of the settings of the account of the member: profile, sign-in methods, data, deletion. */
export const ACCOUNT_SETTINGS_PATHNAME = '/me/settings';

/** Start of the path of the page of a public pedalboard, which the slug of the board ends. */
export const PUBLIC_BOARD_PATHNAME = '/b';

/** Route pattern of the page of a public pedalboard: its `slug` parameter names the board. */
export const PUBLIC_BOARD_ROUTE = `${PUBLIC_BOARD_PATHNAME}/:slug`;

/** Route pattern matching any other path, which shows the missing page. */
export const ANY_OTHER_ROUTE = '*';
