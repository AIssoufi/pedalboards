// Dependencies
import {
  useCallback, useEffect, useRef, useState
} from 'react';

// Services
import { MemberService } from '../../../../services';

// Constants
import {
  CONFLICT_STATUS, IMPORT_OUTCOMES, LIST_STATUSES, NOT_FOUND_STATUS
} from '../../constants';

// Utils
import { toShownBoardName } from '../../../../redux/board/utils';
import { isSameBoard } from '../../utils';

/**
 * Reads a list of pedalboards that the API answered.
 *
 * @param {unknown} boards - Data of the answer.
 * @returns {import('../../../../services/member.service').AccountBoard[]} The pedalboards, none
 *   when the data is not a list.
 */
const toBoardList = boards => (Array.isArray(boards) ? boards : []);

/**
 * Pedalboards of the signed-in member, and the actions on them.
 *
 * @typedef {Object} MemberBoards
 * @property {string} status - One of LIST_STATUSES.
 * @property {import('../../../../services/member.service').AccountBoard[]} boards - The pedalboards,
 *   the last changed first when read.
 * @property {string[]} busyIds - Ids of the pedalboards whose visibility changes.
 * @property {() => void} reload - Reads them again.
 * @property {(board: Object) => Promise<boolean | null>} toggleVisibility - Makes a pedalboard
 *   public or private: resolves whether it worked, or null when it already changes.
 * @property {(board: Object) => Promise<boolean>} removeBoard - Deletes a pedalboard: resolves
 *   whether it is gone, which it is too when it was already.
 * @property {(board: import('../../../../redux/board/utils').BoardState) => Promise<{ outcome: string, id?: string }>} importBoard
 *   Adds the board of the browser to the account: resolves one of IMPORT_OUTCOMES, and the id of
 *   its account copy once imported.
 */

/**
 * Reads the pedalboards of the signed-in member once enabled, and changes them: their visibility,
 * their deletion and the import of the board that the browser keeps. A pedalboard deleted on
 * another device leaves the list when an action finds it gone. A changed pedalboard keeps its
 * place in the list, so that the cards never move under the pointer.
 *
 * @param {Object} params
 * @param {boolean} params.isEnabled - Whether the member is signed in, so that the API answers.
 * @returns {MemberBoards} The pedalboards and the actions.
 */
const useMemberBoards = ({ isEnabled }) => {
  const [list, setList] = useState({ status: LIST_STATUSES.LOADING, boards: [] });
  const [loadCount, setLoadCount] = useState(0);
  const [busyIds, setBusyIds] = useState([]);
  const busyIdsRef = useRef(new Set());

  useEffect(() => {
    if (!isEnabled) return undefined;

    // False once the page is left or the list is read again, so that a late answer is ignored
    let isCurrent = true;
    MemberService.listBoards()
      .then((boards) => {
        if (isCurrent) setList({ status: LIST_STATUSES.READY, boards: toBoardList(boards) });
      })
      .catch(() => {
        if (isCurrent) setList(previous => ({ ...previous, status: LIST_STATUSES.FAILED }));
      });
    return () => {
      isCurrent = false;
    };
  }, [isEnabled, loadCount]);

  const reload = useCallback(() => {
    setList(previous => ({ ...previous, status: LIST_STATUSES.LOADING }));
    setLoadCount(count => count + 1);
  }, []);

  const dropBoard = useCallback((id) => {
    setList(previous => ({ ...previous, boards: previous.boards.filter(board => board.id !== id) }));
  }, []);

  const toggleVisibility = useCallback(async (board) => {
    if (busyIdsRef.current.has(board.id)) return null;

    busyIdsRef.current.add(board.id);
    setBusyIds([...busyIdsRef.current]);
    try {
      const changed = await MemberService.updateBoard({ id: board.id, changes: { isPublic: !board.isPublic } });
      setList(previous => ({
        ...previous,
        boards: previous.boards.map(item => (item.id === board.id ? { ...item, ...changed } : item))
      }));
      return true;
    } catch (error) {
      if (error?.status === NOT_FOUND_STATUS) dropBoard(board.id);
      return false;
    } finally {
      busyIdsRef.current.delete(board.id);
      setBusyIds([...busyIdsRef.current]);
    }
  }, [dropBoard]);

  const removeBoard = useCallback(async (board) => {
    try {
      await MemberService.deleteBoard(board.id);
    } catch (error) {
      if (error?.status !== NOT_FOUND_STATUS) return false;
    }
    dropBoard(board.id);
    return true;
  }, [dropBoard]);

  const importBoard = useCallback(async (browserBoard) => {
    try {
      const answer = await MemberService.importBoards([{ name: toShownBoardName(browserBoard.name), pedals: browserBoard.pedals }]);
      const boards = toBoardList(answer?.boards);
      setList({ status: LIST_STATUSES.READY, boards });
      const copy = boards.find(accountBoard => isSameBoard({ accountBoard, board: browserBoard }));
      return { outcome: IMPORT_OUTCOMES.IMPORTED, id: copy?.id };
    } catch (error) {
      return { outcome: error?.status === CONFLICT_STATUS ? IMPORT_OUTCOMES.FULL : IMPORT_OUTCOMES.FAILED };
    }
  }, []);

  return {
    status: list.status,
    boards: list.boards,
    busyIds,
    reload,
    toggleVisibility,
    removeBoard,
    importBoard
  };
};

export default useMemberBoards;
