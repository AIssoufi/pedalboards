// Constants
import { PILL_TONES } from '../../components/status-pill/constants';
import { ACCOUNT_STATUSES, ROLES } from '../../utils/roles/constants';

/** Small title above the title of the page */
export const PAGE_EYEBROW = 'Community';

/** Title of the page */
export const PAGE_TITLE = 'Members';

/** Line under the title */
export const PAGE_LEDE = 'Who can save boards, who can propose plugins, and who is suspended.';

/** Accessible name of the search field */
export const SEARCH_LABEL = 'Search members';

/** Hint of the search field, which tells the fields it reads */
export const SEARCH_PLACEHOLDER = 'Search by name or email';

/** Longest search, in characters, as the API takes it */
export const MAX_SEARCH_LENGTH = 100;

/** Caption of the table, for screen readers */
export const TABLE_CAPTION = 'Members of the site';

/** Names of the columns of the table */
export const COLUMN_NAMES = Object.freeze(['Member', 'Role', 'Boards', 'Plugins', 'Status', 'Actions']);

/** Text shown until the first answer of the API */
export const LOADING_TEXT = 'Loading the members…';

/** What failed, when the API gives no answer */
export const UNREACHABLE_DESCRIPTION = 'The members could not load.';

/** Text of a search that finds no member */
export const EMPTY_TEXT = 'No member matches this search.';

/** Note under the table, which tells what a suspension and the author role do */
export const FOOTER_TEXT = 'A suspended member can no longer sign in; their public boards are hidden and their proposals paused. '
  + 'Plugin authors can propose plugins and changes to their own plugins.';

/** Words of the count of the members */
export const COUNT_WORDS = Object.freeze({ one: 'member', many: 'members' });

/** Format of the month a member joined, such as `Oct 2026` */
export const JOINED_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

/** Name and tone of the pill of each status of an account */
export const STATUS_PILLS = Object.freeze({
  [ACCOUNT_STATUSES.active]: { label: 'Active', tone: PILL_TONES.ok },
  [ACCOUNT_STATUSES.suspended]: { label: 'Suspended', tone: PILL_TONES.danger }
});

/** Text of the actions of the row of the owner, who never changes here */
export const OWN_ROW_TEXT = 'You';

/** Actions on the role of a member, by their current role: the change asked for and its toast */
export const ROLE_ACTIONS = Object.freeze({
  [ROLES.author]: {
    text: 'Remove author role',
    change: { role: ROLES.member },
    toast: name => `${name} is a member again`
  },
  [ROLES.member]: {
    text: 'Make author',
    change: { role: ROLES.author },
    toast: name => `${name} can now propose plugins`
  }
});

/**
 * Actions on the status of a member, by their current status: the change asked for and its toast.
 * A suspension first asks for the reason that the member reads by email (#333); both send one.
 */
export const STATUS_ACTIONS = Object.freeze({
  [ACCOUNT_STATUSES.active]: {
    text: 'Suspend',
    change: { status: ACCOUNT_STATUSES.suspended },
    toast: name => `${name} is suspended. They get an email with your reason.`,
    isDanger: true,
    needsReason: true
  },
  [ACCOUNT_STATUSES.suspended]: {
    text: 'Restore',
    change: { status: ACCOUNT_STATUSES.active },
    toast: name => `${name} is restored. They get an email.`,
    isDanger: false
  }
});
