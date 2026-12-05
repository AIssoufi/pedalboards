// Constants
import {
  BOARD_PATHNAME, COMPARE_PATHNAME, PLUGIN_DETAILS_PATHNAME, PLUGINS_PATHNAME
} from '../../constants/routes';

/** Page of the CMS where the admin panel starts: the list of the plugins. */
export const ADMIN_PANEL_PATH = '/plugins';

/** Name of the link to the admin panel of the CMS. */
export const ADMIN_PANEL_LABEL = 'Admin Panel';

/** Name of the link to the repository. */
export const REPOSITORY_LABEL = 'View on GitHub';

/** Name of the main navigation, which tells it apart from the pagination. */
export const MAIN_NAV_LABEL = 'Main';

/**
 * Entries of the main navigation, in their order. `sectionPaths` lists the paths under which the
 * entry is the current one: the page of a plugin belongs to the catalogue. `countLabel` marks the
 * entry whose badge counts the pedals of the board, and says what it counts.
 *
 * @type {ReadonlyArray<{ to: string, label: string, sectionPaths: string[], countLabel?: string }>}
 */
export const NAV_ITEMS = Object.freeze([
  { to: PLUGINS_PATHNAME, label: 'Catalogue', sectionPaths: [PLUGINS_PATHNAME, PLUGIN_DETAILS_PATHNAME] },
  {
    to: BOARD_PATHNAME, label: 'My pedalboard', sectionPaths: [BOARD_PATHNAME], countLabel: 'pedals'
  },
  { to: COMPARE_PATHNAME, label: 'Compare', sectionPaths: [COMPARE_PATHNAME] }
]);

/** Id of the panel of the links, which the menu button shows and hides on small screens. */
export const MENU_PANEL_ID = 'site-menu';

/** Name of the menu button, whose state says whether the panel is open. */
export const MENU_BUTTON_LABEL = 'Menu';

/** Side of the icons of the header, in pixels. */
export const HEADER_ICON_SIZE = 18;

/** Box of the icons of the header, drawn in 24 by 24 as the theme button's. */
export const HEADER_ICON_VIEW_BOX = '0 0 24 24';

/** Mark of GitHub, from the design. */
export const GITHUB_MARK_PATH = 'M12 2C6.5 2 2 6.6 2 12.2c0 4.5 2.9 8.3 6.8 9.7.5.1.7-.2.7-.5v-1.7'
  + 'c-2.8.6-3.4-1.4-3.4-1.4-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1.1 1.5 1.1.9 1.6 2.4 1.1'
  + ' 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1'
  + 'a9.4 9.4 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5'
  + ' .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10.2 10.2 0 0 0 22 12.2C22 6.6 17.5 2 12 2z';

/** Three lines of the menu icon, while the panel is closed. */
export const MENU_OPEN_ICON_PATH = 'M4 6h16M4 12h16M4 18h16';

/** Cross of the menu icon, while the panel is open. */
export const MENU_CLOSE_ICON_PATH = 'M6 6l12 12M18 6L6 18';

/** Key that closes the open panel. */
export const ESCAPE_KEY = 'Escape';
