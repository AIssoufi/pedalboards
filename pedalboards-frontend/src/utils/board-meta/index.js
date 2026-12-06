// Constants
import {
  DAY_AND_MONTH_FORMAT, DAY_MS, DAYS_IN_A_WEEK, DAYS_IN_TWO_WEEKS, FULL_DATE_FORMAT
} from './constants';

/**
 * Counts things in words, such as "1 board" or "3 boards".
 *
 * @param {Object} params
 * @param {number} params.count - Number of things.
 * @param {string} params.word - Word of one thing, which takes an "s" for another number.
 * @returns {string} The count and its word.
 */
export const countWords = ({ count, word }) => `${count} ${count === 1 ? word : `${word}s`}`;

/**
 * Gives the start of the day of a time, in the time zone of the visitor.
 *
 * @param {Date} time - The time.
 * @returns {number} Its midnight, in milliseconds.
 */
const startOfDay = time => new Date(time.getFullYear(), time.getMonth(), time.getDate()).getTime();

/**
 * Tells when a pedalboard was changed, from the day of the visitor.
 *
 * @param {Object} params
 * @param {string} params.date - ISO date of the change.
 * @param {Date} params.now - Time of the visit.
 * @returns {string} Such as "updated today", "updated 2 days ago", "updated last week" or
 *   "updated on 18 November"; empty for a date that cannot be read.
 */
export const formatUpdate = ({ date, now }) => {
  const changedAt = new Date(date);
  if (typeof date !== 'string' || Number.isNaN(changedAt.getTime())) return '';

  const days = Math.round((startOfDay(now) - startOfDay(changedAt)) / DAY_MS);
  if (days <= 0) return 'updated today';
  if (days === 1) return 'updated yesterday';
  if (days < DAYS_IN_A_WEEK) return `updated ${days} days ago`;
  if (days < DAYS_IN_TWO_WEEKS) return 'updated last week';

  const isThisYear = changedAt.getFullYear() === now.getFullYear();
  return `updated on ${(isThisYear ? DAY_AND_MONTH_FORMAT : FULL_DATE_FORMAT).format(changedAt)}`;
};

/**
 * Tells the count of the pedals of a card and when it was changed.
 *
 * @param {Object} params
 * @param {{ pedals?: Array<Object>, updatedAt?: string }} params.board - The pedalboard, of the
 *   account or public.
 * @param {Date} params.now - Time of the visit.
 * @returns {string} Such as "4 pedals, updated 2 days ago", or "No pedal" for an empty chain.
 */
export const buildBoardMeta = ({ board, now }) => {
  const count = board.pedals?.length ?? 0;
  const pedals = count === 0 ? 'No pedal' : countWords({ count, word: 'pedal' });
  const update = formatUpdate({ date: board.updatedAt, now });
  return update ? `${pedals}, ${update}` : pedals;
};
