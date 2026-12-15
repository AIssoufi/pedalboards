// Constants
import { LINE_ICONS } from '../../line-icon/constants';
import {
  HIDDEN_BOARDS_PATH,
  MEMBERS_PATH,
  MY_PLUGINS_PATH,
  NEW_PLUGIN_PATH,
  PLUGINS_PATH,
  PROPOSE_PLUGIN_PATH,
  REVIEW_QUEUE_PATH
} from '../../../utils/admin-paths/constants';

/** Name of the app, in live text after the mark of the logo */
export const BRAND_NAME = 'Pedalboards';


/** Badge beside the name, which tells the admin from the site, before the space of the member */
export const ADMIN_BADGE = 'Admin';

/** Visible text of the button that opens the menu on a phone */
export const MENU_BUTTON_TEXT = 'Menu';

/** Id of the menu, which the menu button controls on a phone */
export const MENU_ID = 'admin-menu';

/**
 * Space of the owner: the badge beside the name, which tells the admin from the site, the name of
 * the navigation landmark, and the pages it links to. `end` keeps the plugins link from staying
 * current on the form that adds a plugin, whose address starts with its own; the review queue stays
 * current on the review of a proposal. `showsPendingCount` adds the count of the proposals waiting.
 */
export const OWNER_SPACE = Object.freeze({
  badge: ADMIN_BADGE,
  navigationLabel: 'Admin',
  links: [
    { to: PLUGINS_PATH, text: 'Plugins', iconPath: LINE_ICONS.list, end: true },
    {
      to: REVIEW_QUEUE_PATH, text: 'Review queue', iconPath: LINE_ICONS.review, end: false, showsPendingCount: true
    },
    { to: MEMBERS_PATH, text: 'Members', iconPath: LINE_ICONS.members, end: true },
    { to: HIDDEN_BOARDS_PATH, text: 'Hidden boards', iconPath: LINE_ICONS.eyeOff, end: true },
    { to: NEW_PLUGIN_PATH, text: 'Add a plugin', iconPath: LINE_ICONS.plus, end: true }
  ]
});

/** End of the name of the count of the review queue, for screen readers: "3 waiting" */
export const PENDING_COUNT_SUFFIX = ' waiting';

/** Space of a member or an author, who propose plugins (#297) */
export const AUTHOR_SPACE = Object.freeze({
  badge: 'Author',
  navigationLabel: 'Author space',
  links: [
    { to: MY_PLUGINS_PATH, text: 'My plugins', iconPath: LINE_ICONS.plug, end: true },
    { to: PROPOSE_PLUGIN_PATH, text: 'Propose a plugin', iconPath: LINE_ICONS.plus, end: true }
  ]
});

/** Visible text of the link to the public site */
export const VIEW_SITE_TEXT = 'View the site';

/** Key that closes the menu on a phone */
export const ESCAPE_KEY = 'Escape';
