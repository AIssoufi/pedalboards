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

/** Route pattern matching any other path, which shows the missing page. */
export const ANY_OTHER_ROUTE = '*';
