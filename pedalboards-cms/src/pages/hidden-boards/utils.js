// Constants
import { COUNT_WORDS, OPEN_LABEL_END, OPEN_TEXT } from './constants';

// Utils
import { toShownBoardName } from 'pedalboards-frontend/src/redux/board/utils';
import { buildPublicBoardPathname } from 'pedalboards-frontend/src/utils/public-board-link';
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { formatCount } from '../../utils/count-text';
import { formatDay, readApiDate } from '../../utils/relative-day';

/**
 * A row of the table of the hidden boards.
 *
 * @typedef {Object} HiddenBoardRow
 * @property {string} slug - Slug of its page.
 * @property {string} name - Name of the board, as the site shows it.
 * @property {string} authorName - Display name of its author, or their email without one.
 * @property {string} authorEmail - Email of the author under their name; empty when it stands for
 *   the name, or without one.
 * @property {string} reason - Why the owner hid it.
 * @property {string} hiddenAt - ISO date of the hiding, for the time element; empty for no
 *   readable date.
 * @property {string} hiddenDay - Day of the hiding, such as `6 December`.
 * @property {string} href - Address of its page on the site, where the owner shows it again.
 * @property {string} openLabel - Accessible name of the link that opens it.
 */

/**
 * Keeps a text other than spaces, trimmed.
 *
 * @param {unknown} value - Value to read.
 * @returns {string} The trimmed text, or an empty text for any other value.
 */
const toTrimmedText = value => (isNonBlankText(value) ? value.trim() : '');

/**
 * Builds the row of a hidden board.
 *
 * @param {Object} params
 * @param {Object} params.board - Board, as `GET /api/admin/boards` gives it, with a slug.
 * @param {string} params.pathname - Path of its page, from its slug.
 * @param {unknown} [params.siteUrl] - Address of the site, without a trailing slash.
 * @param {Date} [params.now] - Current time, which tells whether the day needs its year.
 * @returns {HiddenBoardRow} The row.
 */
const toHiddenBoardRow = ({
  board, pathname, siteUrl, now
}) => {
  const name = toShownBoardName(board.name);
  const email = toTrimmedText(board.author?.email);
  const authorName = toTrimmedText(board.author?.name) || email;
  const hiddenDate = readApiDate(board.hiddenAt);

  return {
    slug: board.slug,
    name,
    authorName,
    authorEmail: authorName === email ? '' : email,
    reason: toTrimmedText(board.reason),
    hiddenAt: hiddenDate ? hiddenDate.toISOString() : '',
    hiddenDay: formatDay({ date: board.hiddenAt, now }),
    href: `${typeof siteUrl === 'string' ? siteUrl : ''}${pathname}`,
    openLabel: `${OPEN_TEXT} ${name} ${OPEN_LABEL_END}`
  };
};

/**
 * Builds the rows of the table of the hidden boards, in the order of the API: the last hidden first.
 *
 * @param {Object} [params]
 * @param {unknown} [params.boards] - Boards, as the API gives them.
 * @param {unknown} [params.siteUrl] - Address of the site, without a trailing slash; the links
 *   are paths alone without it.
 * @param {Date} [params.now] - Current time.
 * @returns {HiddenBoardRow[]} The rows, without the boards that have no slug to open.
 */
export const toHiddenBoardRows = ({ boards, siteUrl, now = new Date() } = {}) => {
  if (!Array.isArray(boards)) return [];

  return boards.flatMap((board) => {
    const pathname = buildPublicBoardPathname(board?.slug);
    return pathname ? [toHiddenBoardRow({
      board, pathname, siteUrl, now
    })] : [];
  });
};

/**
 * Writes the count of the hidden boards.
 *
 * @param {Object} params
 * @param {number} params.shown - Boards in the table.
 * @param {unknown} params.total - Hidden boards in all, as the API counts them.
 * @returns {string} The count, such as `2 hidden boards`, or `200 of 240 hidden boards`.
 */
export const toCountText = ({ shown, total }) => formatCount({ shown, total, words: COUNT_WORDS });
