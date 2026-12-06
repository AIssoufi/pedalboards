// Constants
import {
  DAY_AND_MONTH_FORMAT, DAY_MS, DAYS_IN_A_WEEK, FULL_DATE_FORMAT
} from 'pedalboards-frontend/src/utils/board-meta/constants';

/**
 * Reads a date that the API gives as an ISO text.
 *
 * @param {unknown} value - Date of the API, such as `2026-11-14T09:30:00.000Z`.
 * @returns {Date | null} The date, or null for a value that is not a readable date text.
 */
export const readApiDate = (value) => {
  if (typeof value !== 'string' || value.trim() === '') return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * Gives the time of the start of the day of a date, in the time zone of the browser.
 *
 * @param {Date} date - Date.
 * @returns {number} The time of its midnight.
 */
const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/**
 * Writes the day of a date: with its year only when it is not the current one.
 *
 * @param {Object} params
 * @param {unknown} params.date - Date of the API, as an ISO text.
 * @param {Date} [params.now] - Current time.
 * @returns {string} The day, such as `14 November` or `3 March 2025`, or an empty text for no
 *   readable date.
 * @example
 * formatDay({ date: '2026-11-14T09:30:00.000Z', now: new Date('2026-12-06') }); // '14 November'
 */
export const formatDay = ({ date, now = new Date() }) => {
  const day = readApiDate(date);
  if (!day) return '';

  const isThisYear = day.getFullYear() === now.getFullYear();
  return (isThisYear ? DAY_AND_MONTH_FORMAT : FULL_DATE_FORMAT).format(day);
};

/**
 * Writes how long ago a date was, in days: today, yesterday, a few days ago, or its day.
 *
 * @param {Object} params
 * @param {unknown} params.date - Date of the API, as an ISO text.
 * @param {Date} [params.now] - Current time.
 * @returns {string} The text, such as `yesterday`, `3 days ago` or `on 14 November`, or an empty
 *   text for no readable date.
 * @example
 * formatRelativeDay({ date: '2026-12-05T18:00:00.000Z', now: new Date('2026-12-06T10:00:00') });
 * // 'yesterday'
 */
export const formatRelativeDay = ({ date, now = new Date() }) => {
  const day = readApiDate(date);
  if (!day) return '';

  const days = Math.round((startOfDay(now) - startOfDay(day)) / DAY_MS);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < DAYS_IN_A_WEEK) return `${days} days ago`;

  return `on ${formatDay({ date, now })}`;
};
