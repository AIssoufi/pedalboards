// Constants
import { MY_BOARDS_PATHNAME } from '../../constants/routes';
import {
  ACCOUNT_FULL_TEXT,
  CONFLICT_STATUS,
  COPIED_TEXT,
  COPY_FAILED_TEXT,
  COPY_OUTCOMES,
  MISSING_TEXT_END,
  MY_BOARDS_TEXT,
  OPEN_TEXT,
  SESSION_ENDED_TEXT,
  SIGN_IN_TEXT,
  UNAUTHORIZED_STATUS
} from './constants';

// Utils
import { toBoardPedals } from '../../redux/board/utils';
import { countWords } from '../../utils/board-meta';
import { buildSignInHref } from '../../utils/sign-in-link';
import { isNonBlankText } from '../../utils/text';

/**
 * A public pedalboard as the page shows it.
 *
 * @typedef {Object} PublicBoard
 * @property {string} slug - Slug of its page.
 * @property {string} name - Its name, blank for a nameless board.
 * @property {string} description - Its description, blank when it has none.
 * @property {Array<import('../../redux/board/utils').BoardPedal>} pedals - Its chain.
 * @property {string} updatedAt - ISO date of its last change, blank when the API gave none.
 * @property {string} authorName - Display name of its author, blank when they set none.
 * @property {Array<{ slug: string, name: string, pedalCount: number }>} otherBoards - The other
 *   public boards of the author.
 */

/**
 * Gives a text of the API, or a blank one.
 *
 * @param {unknown} value - Value of the API.
 * @returns {string} The text.
 */
const toText = value => (typeof value === 'string' ? value : '');

/**
 * Gives a count of pedals of the API, or 0.
 *
 * @param {unknown} value - Value of the API.
 * @returns {number} The count.
 */
const toPedalCount = value => (Number.isInteger(value) && value > 0 ? value : 0);

/**
 * Tells whether another board of the author can be linked: it has a slug.
 *
 * @param {unknown} board - Board of the API.
 * @returns {boolean} Whether it has one.
 */
const isLinkableBoard = board => isNonBlankText(board?.slug);

/**
 * Reads a public pedalboard from the answer of the API, with a blank text, an empty list or 0 in
 * place of each missing or malformed field.
 *
 * @param {unknown} data - `data` of the answer of `GET /api/boards/:slug`.
 * @returns {PublicBoard | null} The board, or null when the answer names no board.
 */
export const toPublicBoard = (data) => {
  if (!isNonBlankText(data?.slug)) return null;

  const otherBoards = Array.isArray(data.otherBoards) ? data.otherBoards.filter(isLinkableBoard) : [];
  return {
    slug: data.slug,
    name: toText(data.name),
    description: toText(data.description),
    pedals: toBoardPedals(data.pedals),
    updatedAt: toText(data.updatedAt),
    authorName: toText(data.author?.name).trim(),
    otherBoards: otherBoards.map(board => ({
      slug: board.slug,
      name: toText(board.name),
      pedalCount: toPedalCount(board.pedalCount)
    }))
  };
};

/**
 * Tells what a failed copy means for the member.
 *
 * @param {unknown} error - Error of the request.
 * @returns {string} One of COPY_OUTCOMES: the account is full, the session ended, or the API
 *   could not be reached.
 */
export const toFailedCopyOutcome = (error) => {
  if (error?.status === CONFLICT_STATUS) return COPY_OUTCOMES.ACCOUNT_FULL;
  if (error?.status === UNAUTHORIZED_STATUS) return COPY_OUTCOMES.SESSION_ENDED;
  return COPY_OUTCOMES.FAILED;
};

/**
 * Builds the contents of the toast of each outcome of a copy, whose sign-in link comes back to the
 * page of the board.
 *
 * @param {string} pathname - Path of the page of the board.
 * @returns {Record<string, import('../../components/board-toast').ToastContent>} The contents, by
 *   outcome.
 */
export const buildToastContents = (pathname) => {
  const myBoardsLink = { to: MY_BOARDS_PATHNAME, text: MY_BOARDS_TEXT };
  return {
    [COPY_OUTCOMES.COPIED]: { text: COPIED_TEXT, hasName: true, link: { to: MY_BOARDS_PATHNAME, text: OPEN_TEXT } },
    [COPY_OUTCOMES.ACCOUNT_FULL]: { text: ACCOUNT_FULL_TEXT, hasName: false, link: myBoardsLink },
    [COPY_OUTCOMES.SESSION_ENDED]: {
      text: SESSION_ENDED_TEXT, hasName: false, link: { to: buildSignInHref(pathname), text: SIGN_IN_TEXT }
    },
    [COPY_OUTCOMES.FAILED]: { text: COPY_FAILED_TEXT, hasName: false }
  };
};

/**
 * Builds the note on the pedals of the board that the catalogue no longer holds.
 *
 * @param {number} count - Number of those pedals, 1 or more.
 * @returns {string} Such as "2 pedals of this board are not in the catalogue."
 */
export const buildMissingNote = (count) => {
  const verb = count === 1 ? 'is' : 'are';
  return `${countWords({ count, word: 'pedal' })} of this board ${verb} ${MISSING_TEXT_END}`;
};
