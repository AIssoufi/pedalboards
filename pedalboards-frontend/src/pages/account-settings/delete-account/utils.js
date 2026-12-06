// Constants
import {
  DELETE_WORD, DESCRIPTION_END, MESSAGES, OWNER_REFUSED_STATUS
} from './constants';

/**
 * Counts the pedalboards of the member, and those of them that are public.
 *
 * @param {unknown} boards - Their pedalboards, as the API lists them.
 * @returns {{ total: number, publicCount: number } | null} The counts, or null without a list.
 * @example
 * countBoards([{ isPublic: true }, { isPublic: false }]); // { total: 2, publicCount: 1 }
 */
export const countBoards = (boards) => {
  if (!Array.isArray(boards)) return null;
  return { total: boards.length, publicCount: boards.filter(board => board?.isPublic === true).length };
};

/**
 * Names the pedalboards that the deletion erases.
 *
 * @param {{ total: number, publicCount: number }} counts - Counts of `countBoards`.
 * @returns {string} Their name, such as "Your 4 pedalboards, including 2 public ones,".
 */
const toBoardsText = ({ total, publicCount }) => {
  if (total === 1) return publicCount === 1 ? 'Your pedalboard, which is public,' : 'Your pedalboard';
  if (publicCount === 0) return `Your ${total} pedalboards`;
  if (publicCount === total) return `Your ${total} pedalboards, all public,`;
  return `Your ${total} pedalboards, including ${publicCount} public ${publicCount === 1 ? 'one' : 'ones'},`;
};

/**
 * Builds the description of the dialog: what the deletion erases, from the pedalboards of the
 * member when they are known.
 *
 * @param {{ total: number, publicCount: number } | null} counts - Counts of `countBoards`, null
 *   while unknown.
 * @returns {string} The description.
 * @example
 * buildDeleteDescription({ total: 4, publicCount: 2 });
 * // 'Your 4 pedalboards, including 2 public ones, and your favourites are erased at once. …'
 * buildDeleteDescription(null);
 * // 'Your pedalboards and your favourites are erased at once. …'
 */
export const buildDeleteDescription = (counts) => {
  const hasCounts = Number.isInteger(counts?.total) && Number.isInteger(counts?.publicCount);
  if (!hasCounts) return `Your pedalboards and your favourites ${DESCRIPTION_END}`;
  if (counts.total === 0) return `Your profile and your favourites ${DESCRIPTION_END}`;
  return `${toBoardsText(counts)} and your favourites ${DESCRIPTION_END}`;
};

/**
 * Tells whether the member typed the word that confirms the deletion, spaces around it aside.
 *
 * @param {unknown} value - Text of the field.
 * @returns {boolean} Whether the deletion can go.
 * @example
 * isDeleteWordTyped(' DELETE '); // true
 * isDeleteWordTyped('delete'); // false
 */
export const isDeleteWordTyped = value => typeof value === 'string' && value.trim() === DELETE_WORD;

/**
 * Gives the message of a deletion that the API did not do.
 *
 * @param {{ status?: number } | undefined} error - Error of the request, a `RequestError`.
 * @returns {string} The message: the owner keeps their account, or try again.
 */
export const toDeleteErrorMessage = error => (
  error?.status === OWNER_REFUSED_STATUS ? MESSAGES.OWNER_REFUSED : MESSAGES.DELETE_FAILED
);
