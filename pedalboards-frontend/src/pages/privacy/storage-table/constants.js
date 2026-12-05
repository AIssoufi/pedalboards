// Constants
import { BOARD_STORAGE_KEY } from '../../../redux/board/constants';
import { COMPARE_STORAGE_KEY } from '../../../redux/compare/constants';
import { FAVOURITES_STORAGE_KEY } from '../../../redux/favourites/constants';
import { THEME_STORAGE_KEY } from '../../../utils/theme/constants';
import { RELOAD_TIME_KEY } from '../../../utils/stale-chunk-reload/constants';

/** Name of the table, and of the region that scrolls it on a narrow screen. */
export const STORAGE_TABLE_LABEL = 'Cookies and browser storage of the site';

/** Headings of the columns, in their order. */
export const STORAGE_TABLE_COLUMNS = ['Name', 'Kind', 'What for', 'Kept', 'Needed'];

/** Answer of the last column, the same for every row: the site sets nothing it does not need. */
export const NEEDED_TEXT = 'Yes';

/**
 * A cookie or an entry of the browser storage that the site sets.
 *
 * @typedef {Object} StorageEntry
 * @property {string[]} names - Names of the cookies or keys, which one row lists together.
 * @property {string} kind - Where the browser keeps them.
 * @property {string} purpose - What the site keeps them for.
 * @property {string} kept - How long they stay.
 */

/**
 * Everything the site keeps in the browser. The cookies are those of the API
 * (pedalboards-core-service/src/constants.js): `__Secure-` and the `pb` prefix, then the session,
 * renewed at most once a day for 30 days, and the state of a sign-in with GitHub or Google, which
 * Better Auth keeps 5 minutes. The keys of the browser storage come from their own constants.
 *
 * @type {StorageEntry[]}
 */
export const STORAGE_ENTRIES = [
  {
    names: ['__Secure-pb_session'],
    kind: 'Cookie',
    purpose: 'Keeps you signed in',
    kept: '30 days after your last visit'
  },
  {
    names: ['__Secure-pb.state'],
    kind: 'Cookie',
    purpose: 'Checks a sign-in with GitHub or Google',
    kept: '5 minutes'
  },
  {
    names: [THEME_STORAGE_KEY],
    kind: 'Browser storage',
    purpose: 'Remembers dark or light',
    kept: 'Until you clear it'
  },
  {
    names: [BOARD_STORAGE_KEY, FAVOURITES_STORAGE_KEY, COMPARE_STORAGE_KEY],
    kind: 'Browser storage',
    purpose: 'Your board, favourites and comparison without an account',
    kept: 'Until you clear it'
  },
  {
    names: [RELOAD_TIME_KEY],
    kind: 'Tab storage',
    purpose: 'Reloads the page once after an update of the site',
    kept: 'Until you close the tab'
  }
];
