/**
 * Cards of the first row on the widest layout, four cards of at least 230 pixels in the 1004 pixels
 * that the column of the filters leaves: their screenshots load at once, the others once they near
 * the viewport.
 */
export const FIRST_ROW_CARD_COUNT = 4;

/** Placeholder cards of a loading grid that is not told how many cards its page holds. */
export const DEFAULT_PLACEHOLDER_COUNT = 10;

/** Most placeholder cards, the largest page of the API. */
export const MAX_PLACEHOLDER_COUNT = 100;

/** Shown in place of the cards when there is no plugin to show, unless the grid is given a text. */
export const EMPTY_STATE_TEXT = 'No plugin matches your search!';
