// Constants
import { ACCOUNT_SETTINGS_PATHNAME, MY_BOARDS_PATHNAME, PLUGINS_PATHNAME } from '../../../constants/routes';
import { MEMBER_ROLES } from '../../../redux/account/constants';
import { HEART_PATH } from '../../heart-icon/constants';
import { FAVOURITES_ONLY_VALUE, FAVOURITES_PARAM } from '../../../utils/catalogue-query/constants';
import { ADMIN_PATHS } from '../../../utils/admin-href/constants';

/** Text of the link to the sign-in page, shown to a visitor who is signed out. */
export const SIGN_IN_LABEL = 'Sign in';

/** Start of the name of the menu button, which the name of the member ends. */
export const MENU_BUTTON_LABEL_START = 'Account menu of';

/** Name of the menu, for screen readers. */
export const MENU_LABEL = 'Account';

/** Id of the menu, which its button controls. */
export const MENU_ID = 'account-menu';

/** Text of the item that ends the session. */
export const SIGN_OUT_LABEL = 'Sign out';

/** Message shown in the menu when the session could not be ended. */
export const SIGN_OUT_ERROR = 'Could not sign out. Check your connection and try again.';

/** Name of each role, in the badge under the address of the member. */
export const ROLE_LABELS = Object.freeze({
  [MEMBER_ROLES.MEMBER]: 'Member',
  [MEMBER_ROLES.AUTHOR]: 'Plugin author',
  [MEMBER_ROLES.OWNER]: 'Owner'
});

/** Side of the icons of the menu, in pixels. */
export const MENU_ICON_SIZE = 16;

/** Side of the chevron of the menu button, in pixels. */
export const CHEVRON_SIZE = 14;

/** Box of the icons of the menu, drawn in 24 by 24 as the other line icons of the design. */
export const MENU_ICON_VIEW_BOX = '0 0 24 24';

/** Chevron of the menu button, pointing down. */
export const CHEVRON_PATH = 'm6 9 6 6 6-6';

/** Pedalboard of the My pedalboards item, from the design: a board and three footswitches. */
export const BOARDS_ICON_PATH = 'M5 7h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM7 11v2M12 11v2M17 11v2';

/** Plug of the My plugins and Admin items, from the design. */
export const PLUG_ICON_PATH = 'M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0V8zM12 18v4';

/** Ticked box of the Review queue item, from the design. */
export const REVIEW_ICON_PATH = 'M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11';

/** What the badge of the Review queue item counts, for screen readers. */
export const PENDING_COUNT_LABEL = 'waiting';

/** Gear of the Account settings item, from the design: its hub, then its teeth. */
export const SETTINGS_ICON_PATH = 'M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0'
  + 'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21'
  + 'a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1'
  + 'a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8'
  + 'l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1'
  + 'a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9'
  + 'a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z';

/** Door and arrow of the Sign out item, from the design. */
export const SIGN_OUT_ICON_PATH = 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3';

/** Catalogue listing the favourites only, which the Favourites item opens. */
export const FAVOURITES_HREF = `${PLUGINS_PATHNAME}?${FAVOURITES_PARAM}=${FAVOURITES_ONLY_VALUE}`;

/**
 * Item of the menu: a page of the site (`to`) or of the admin (`isExternal`, at `adminPath`),
 * shown to the members of `roles`, or to everyone without it.
 *
 * @typedef {Object} AccountMenuItem
 * @property {string} id - Key of the item.
 * @property {string} label - Text of the item.
 * @property {string} iconPath - Path of its icon, in MENU_ICON_VIEW_BOX.
 * @property {string} [to] - Page of the site it opens.
 * @property {boolean} [isExternal] - Whether it opens the admin, whose address the build gives.
 * @property {string} [adminPath] - Page of the admin it opens, one of ADMIN_PATHS.
 * @property {string[]} [roles] - Roles that see it.
 * @property {boolean} [showsPendingCount] - Whether its badge shows the proposals waiting for the
 *   decision of the owner.
 */

/**
 * Items of the menu, in their order, before Sign out. My plugins opens the author space of the
 * admin, for an author: a member proposes a plugin from the account settings. Review queue opens
 * the proposals that wait for the owner, with their count.
 *
 * @type {ReadonlyArray<AccountMenuItem>}
 */
export const MENU_ITEMS = Object.freeze([
  {
    id: 'boards', label: 'My pedalboards', iconPath: BOARDS_ICON_PATH, to: MY_BOARDS_PATHNAME
  },
  {
    id: 'favourites', label: 'Favourites', iconPath: HEART_PATH, to: FAVOURITES_HREF
  },
  {
    id: 'my-plugins',
    label: 'My plugins',
    iconPath: PLUG_ICON_PATH,
    isExternal: true,
    adminPath: ADMIN_PATHS.MY_PLUGINS,
    roles: [MEMBER_ROLES.AUTHOR]
  },
  {
    id: 'admin',
    label: 'Admin',
    iconPath: PLUG_ICON_PATH,
    isExternal: true,
    adminPath: ADMIN_PATHS.PLUGINS,
    roles: [MEMBER_ROLES.OWNER]
  },
  {
    id: 'review',
    label: 'Review queue',
    iconPath: REVIEW_ICON_PATH,
    isExternal: true,
    adminPath: ADMIN_PATHS.REVIEW_QUEUE,
    roles: [MEMBER_ROLES.OWNER],
    showsPendingCount: true
  },
  {
    id: 'settings', label: 'Account settings', iconPath: SETTINGS_ICON_PATH, to: ACCOUNT_SETTINGS_PATHNAME
  }
]);

/** Selector of the items of the menu, which the arrow keys move between. */
export const MENU_ITEM_SELECTOR = '[role="menuitem"]';

/** Keys that the menu and its button answer. */
export const KEYS = Object.freeze({
  ARROW_DOWN: 'ArrowDown',
  ARROW_UP: 'ArrowUp',
  HOME: 'Home',
  END: 'End',
  ESCAPE: 'Escape',
  TAB: 'Tab'
});

/** Item that takes the focus when the menu opens. */
export const FOCUS_TARGETS = Object.freeze({ FIRST: 'first', LAST: 'last' });
