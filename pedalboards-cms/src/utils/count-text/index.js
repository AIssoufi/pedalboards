/**
 * Name of one item of a list and of several, such as `member` and `members`.
 *
 * @typedef {{ one: string, many: string }} CountWords
 */

/**
 * Reads a count of the API.
 *
 * @param {unknown} value - Count.
 * @returns {number} The count, or 0 for anything but a whole number from 0.
 */
const readCount = value => (Number.isInteger(value) && value >= 0 ? value : 0);

/**
 * Writes the count of a list that the API may give in part, as the lists of the admin show it.
 *
 * @param {Object} [params]
 * @param {unknown} [params.shown] - Items shown.
 * @param {unknown} [params.total] - Items in all, as the API counts them.
 * @param {CountWords} [params.words] - Name of one item and of several; the number alone without.
 * @returns {string} The count, such as `5 members`, or `200 of 340 members` when the API gave
 *   part of them. The total is never below the items shown.
 * @example
 * formatCount({ shown: 1, total: 1, words: { one: 'member', many: 'members' } }); // '1 member'
 * formatCount({ shown: 200, total: 340, words: { one: 'member', many: 'members' } });
 * // '200 of 340 members'
 */
export const formatCount = ({ shown, total, words } = {}) => {
  const shownCount = readCount(shown);
  const count = Math.max(readCount(total), shownCount);
  const word = count === 1 ? words?.one : words?.many;
  const number = shownCount < count ? `${shownCount} of ${count}` : `${count}`;

  return [number, typeof word === 'string' ? word.trim() : ''].filter(Boolean).join(' ');
};
