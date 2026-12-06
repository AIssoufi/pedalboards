// Constants
import { EMPTY_COUNT_TEXT, PREVIEW_PEDAL_COUNT } from './constants';

// Utils
import { toShownBoardName } from '../../redux/board/utils';
import { countWords } from '../../utils/board-meta';
import { toPluginIdList } from '../../utils/plugin-id';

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
 * Tells whether anyone can see the page of a pedalboard: a public one that the owner did not hide
 * (decision P8 of the accounts design).
 *
 * @param {{ isPublic?: boolean, isHidden?: boolean } | null | undefined} board - The pedalboard.
 * @returns {boolean} Whether its page is shown.
 */
export const isShownToPublic = board => board?.isPublic === true && board?.isHidden !== true;

/**
 * Tells the count under the heading, where a board that the owner hid is not public.
 *
 * @param {Array<{ isPublic: boolean, isHidden?: boolean }>} boards - Pedalboards of the account.
 * @returns {string} Such as "4 boards, 2 public", or an invitation without a board.
 */
export const buildCountText = (boards) => {
  if (boards.length === 0) return EMPTY_COUNT_TEXT;

  const publicCount = boards.filter(isShownToPublic).length;
  return `${countWords({ count: boards.length, word: 'board' })}, ${publicCount} public`;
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
