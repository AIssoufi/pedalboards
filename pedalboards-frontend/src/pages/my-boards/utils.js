// Constants
import {
  DAY_AND_MONTH_FORMAT,
  DAY_MS,
  DAYS_IN_A_WEEK,
  DAYS_IN_TWO_WEEKS,
  EMPTY_COUNT_TEXT,
  FULL_DATE_FORMAT,
  PREVIEW_PEDAL_COUNT
} from './constants';

// Utils
import { toShownBoardName } from '../../redux/board/utils';
import { toPluginIdList } from '../../utils/plugin-id';

/**
 * Counts things in words, such as "1 board" or "3 boards".
 *
 * @param {Object} params
 * @param {number} params.count - Number of things.
 * @param {string} params.word - Word of one thing, which takes an "s" for another number.
 * @returns {string} The count and its word.
 */
const countWords = ({ count, word }) => `${count} ${count === 1 ? word : `${word}s`}`;

/**
 * Tells two chains apart, pedal by pedal.
 *
 * @param {Object} params
 * @param {Array<{ id: string, isOn: boolean }>} params.first - One chain.
 * @param {Array<{ id: string, isOn: boolean }>} params.second - The other.
 * @returns {boolean} Whether they hold the same pedals, in the same order and state.
 */
const isSameChain = ({ first, second }) => first.length === second.length
  && first.every((pedal, index) => pedal.id === second[index].id && pedal.isOn === second[index].isOn);

/**
 * Tells whether a pedalboard of the account holds the board of the browser as it is.
 *
 * @param {Object} params
 * @param {import('../../services/member.service').AccountBoard} params.accountBoard - Pedalboard of
 *   the account.
 * @param {import('../../redux/board/utils').BoardState} params.board - Board of the browser.
 * @returns {boolean} Whether they have the same name, as shown, and the same chain.
 */
export const isSameBoard = ({ accountBoard, board }) => accountBoard.name === toShownBoardName(board.name)
  && isSameChain({ first: accountBoard.pedals ?? [], second: board.pedals });

/**
 * Tells the count under the heading.
 *
 * @param {Array<{ isPublic: boolean }>} boards - Pedalboards of the account.
 * @returns {string} Such as "4 boards, 2 public", or an invitation without a board.
 */
export const buildCountText = (boards) => {
  if (boards.length === 0) return EMPTY_COUNT_TEXT;

  const publicCount = boards.filter(board => board.isPublic).length;
  return `${countWords({ count: boards.length, word: 'board' })}, ${publicCount} public`;
};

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
 * @param {import('../../services/member.service').AccountBoard} params.board - The pedalboard.
 * @param {Date} params.now - Time of the visit.
 * @returns {string} Such as "4 pedals, updated 2 days ago", or "No pedal" for an empty chain.
 */
export const buildBoardMeta = ({ board, now }) => {
  const count = board.pedals?.length ?? 0;
  const pedals = count === 0 ? 'No pedal' : countWords({ count, word: 'pedal' });
  const update = formatUpdate({ date: board.updatedAt, now });
  return update ? `${pedals}, ${update}` : pedals;
};

/**
 * Tells the title of the banner that offers to add the boards of the browser.
 *
 * @param {number} count - Number of boards that the browser keeps.
 * @returns {string} Such as "1 pedalboard was saved in this browser before you signed in".
 */
export const buildImportTitle = count => (count === 1
  ? '1 pedalboard was saved in this browser before you signed in'
  : `${count} pedalboards were saved in this browser before you signed in`);

/**
 * Tells why the banner offers to add the boards of the browser.
 *
 * @param {number} count - Number of boards that the browser keeps.
 * @returns {string} The sentence, which names them "it" or "them".
 */
export const buildImportText = count => `Add ${count === 1 ? 'it' : 'them'} to your account to find ${count === 1 ? 'it' : 'them'} on your other devices.`;

/**
 * Tells the text of the button of the banner.
 *
 * @param {number} count - Number of boards that the browser keeps.
 * @returns {string} "Add it" or "Add them".
 */
export const buildImportAction = count => (count === 1 ? 'Add it' : 'Add them');

/**
 * Tells whether the browser holds a board that the account lacks, which the banner offers to add:
 * a chain of one pedal or more, not linked to the account, and that no pedalboard of the account
 * holds as it is.
 *
 * @param {Object} params
 * @param {import('../../redux/board/utils').BoardState} params.board - Board of the browser.
 * @param {import('../../services/member.service').AccountBoard[]} params.accountBoards - Pedalboards
 *   of the account.
 * @returns {boolean} Whether to offer it.
 */
export const isBoardToImport = ({ board, accountBoards }) => {
  const isLinked = board.accountId !== null;
  const isEmpty = board.pedals.length === 0;
  if (isLinked || isEmpty) return false;
  return !accountBoards.some(accountBoard => isSameBoard({ accountBoard, board }));
};

/**
 * Tells whether opening another board in the builder would lose work: the board of the browser
 * has pedals, and its account copy is missing or differs from it.
 *
 * @param {Object} params
 * @param {import('../../redux/board/utils').BoardState} params.board - Board of the browser.
 * @param {import('../../services/member.service').AccountBoard[]} params.accountBoards - Pedalboards
 *   of the account.
 * @returns {boolean} Whether to ask before replacing it.
 */
export const hasUnsavedWork = ({ board, accountBoards }) => {
  if (board.pedals.length === 0) return false;

  const copies = board.accountId === null
    ? accountBoards
    : accountBoards.filter(accountBoard => accountBoard.id === board.accountId);
  return !copies.some(accountBoard => isSameBoard({ accountBoard, board }));
};

/**
 * Picks the plugins that the cards draw: the first PREVIEW_PEDAL_COUNT pedals of each pedalboard,
 * each plugin once, as many as one request of the API takes.
 *
 * @param {import('../../services/member.service').AccountBoard[]} boards - Pedalboards of the account.
 * @returns {string[]} The ids of the plugins.
 */
export const pickPreviewIds = boards => toPluginIdList(
  boards.flatMap(board => (board.pedals ?? []).slice(0, PREVIEW_PEDAL_COUNT).map(pedal => pedal.id))
);
