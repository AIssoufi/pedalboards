// Constants
import { LINE_ICONS } from '../../line-icon/constants';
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

/**
 * Pages of the admin that the navigation links to. `end` keeps the plugins link from staying
 * current on the form that adds a plugin, whose address starts with its own.
 */
export const NAV_LINKS = [
  { to: PLUGINS_PATH, text: 'Plugins', iconPath: LINE_ICONS.list, end: true },
  { to: NEW_PLUGIN_PATH, text: 'Add a plugin', iconPath: LINE_ICONS.plus, end: true }
];

/** Visible text of the link to the public site */
export const VIEW_SITE_TEXT = 'View the site';

/** Key that closes the menu on a phone */
export const ESCAPE_KEY = 'Escape';
