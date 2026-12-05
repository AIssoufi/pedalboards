// Constants
import { NEW_PLUGIN_PATH, PLUGINS_PATH } from '../../../utils/admin-paths/constants';

/** Name of the app, beside the LED of the logo */
export const BRAND_NAME = 'Pedalboards';

/** Badge beside the name, which tells the admin from the site */
export const ADMIN_BADGE = 'Admin';

/** Name of the navigation landmark */
export const NAVIGATION_LABEL = 'Admin';

/** Visible text of the sign-out link */
export const SIGN_OUT_TEXT = 'Sign out';

/** Visible text of the button that opens the menu on a phone */
export const MENU_BUTTON_TEXT = 'Menu';

/** Id of the menu, which the menu button controls on a phone */
export const MENU_ID = 'admin-menu';

/** Lines of the icon of the plugins link: a list */
export const LIST_ICON_PATH = 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01';

/** Lines of the icon of the add link: a plus */
export const PLUS_ICON_PATH = 'M12 5v14M5 12h14';

/** Lines of the icon of a link that leaves the admin: an arrow out of a box */
export const EXTERNAL_ICON_PATH = 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5';

/** Lines of the icon of the sign-out link: an arrow out of a door */
export const SIGN_OUT_ICON_PATH = 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3';

/** Lines of the icon of the menu button: three bars */
export const MENU_ICON_PATH = 'M4 6h16M4 12h16M4 18h16';

/**
 * Pages of the admin that the navigation links to. `end` keeps the plugins link from staying
 * current on the form that adds a plugin, whose address starts with its own.
 */
export const NAV_LINKS = [
  { to: PLUGINS_PATH, text: 'Plugins', iconPath: LIST_ICON_PATH, end: true },
  { to: NEW_PLUGIN_PATH, text: 'Add a plugin', iconPath: PLUS_ICON_PATH, end: true }
];

/** Visible text of the link to the public site */
export const VIEW_SITE_TEXT = 'View the site';

/** Key that closes the menu on a phone */
export const ESCAPE_KEY = 'Escape';
