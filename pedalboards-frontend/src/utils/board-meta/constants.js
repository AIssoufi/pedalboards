/** Days after which a change is told as "last week", then by its date. */
export const DAYS_IN_A_WEEK = 7;
export const DAYS_IN_TWO_WEEKS = 14;

/** Milliseconds in a day. */
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Format of the date of a change older than two weeks, such as "18 November". */
export const DAY_AND_MONTH_FORMAT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' });

/** Format of the date of a change of another year, such as "18 November 2025". */
export const FULL_DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
