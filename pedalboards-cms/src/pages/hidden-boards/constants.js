/** Small title above the title of the page, as on Members */
export const PAGE_EYEBROW = 'Community';

/** Title of the page */
export const PAGE_TITLE = 'Hidden boards';

/** Line under the title */
export const PAGE_LEDE = 'Public boards that you hid from the site, the last hidden first.';

/** Caption of the table, for screen readers */
export const TABLE_CAPTION = 'Boards hidden from the public';

/** Names of the columns of the table */
export const COLUMN_NAMES = Object.freeze(['Board', 'Author', 'Reason', 'Hidden', 'Actions']);

/** Text shown until the first answer of the API */
export const LOADING_TEXT = 'Loading the hidden boards…';

/** What failed, when the API gives no answer */
export const UNREACHABLE_DESCRIPTION = 'The hidden boards could not load.';

/** Text of a list without any board */
export const EMPTY_TEXT = 'No board is hidden.';

/** Note under the table, which tells how to show a board again */
export const FOOTER_TEXT = 'Only you can open a hidden board. Open it on the site and choose "Show it again": '
  + 'its author gets an email.';

/** Name of one hidden board and of several, in the count */
export const COUNT_WORDS = Object.freeze({ one: 'hidden board', many: 'hidden boards' });

/** Visible text of the link that opens a board on the site */
export const OPEN_TEXT = 'Open';

/** End of the accessible name of that link, after the name of the board */
export const OPEN_LABEL_END = 'on the site (new tab)';

/** Side of the icon of that link, in pixels, as the actions of the plugins */
export const OPEN_ICON_SIZE = 15;
