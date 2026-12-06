// Dependencies
import { useEffect, useState } from 'react';

// Services
import { CommunityService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

/** State of the page that a return to it from another tab brings */
const VISIBLE_STATE = 'visible';

/**
 * Boards that the owner hid.
 *
 * @typedef {Object} HiddenBoardList
 * @property {Object[]} boards - Boards, as the API gives them, the last hidden first.
 * @property {number | null} total - Hidden boards in all.
 * @property {boolean} hasLoaded - Whether the API answered once.
 * @property {boolean} isLoading - Whether a load waits for its answer.
 * @property {{ message: string, isUnreachable: boolean, detail: string } | null} failure - Why the
 *   last load failed.
 * @property {() => void} reload - Loads the list again.
 */

/**
 * Loads the boards that the owner hid. The owner shows a board again on the site, in another tab:
 * the list loads again each time they come back to the page, so that the board leaves it. The
 * answer of a former load, when it comes late, is ignored.
 *
 * @returns {HiddenBoardList} The boards and the state of their load.
 */
const useHiddenBoards = () => {
  const [list, setList] = useState({ boards: [], total: null });
  const [failure, setFailure] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [answeredAttempt, setAnsweredAttempt] = useState(null);

  useEffect(() => {
    // False once a later load starts or the page is left: the answer is then ignored
    let isCurrent = true;

    CommunityService.listHiddenBoards().then((answer) => {
      if (!isCurrent) return;

      const boards = Array.isArray(answer?.data?.boards) ? answer.data.boards : [];
      const total = Number.isInteger(answer?.data?.total) ? answer.data.total : null;
      setList({ boards, total });
      setFailure(null);
      setAnsweredAttempt(attempt);
    }, (error) => {
      if (!isCurrent) return;

      setFailure(RequestHelper.readRequestFailure(error));
      setAnsweredAttempt(attempt);
    });

    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  useEffect(() => {
    const reloadOnReturn = () => {
      if (document.visibilityState === VISIBLE_STATE) setAttempt(currentAttempt => currentAttempt + 1);
    };
    document.addEventListener('visibilitychange', reloadOnReturn);

    return () => {
      document.removeEventListener('visibilitychange', reloadOnReturn);
    };
  }, []);

  return {
    boards: list.boards,
    total: list.total,
    hasLoaded: answeredAttempt !== null,
    isLoading: answeredAttempt !== attempt,
    failure,
    reload: () => setAttempt(currentAttempt => currentAttempt + 1)
  };
};

export default useHiddenBoards;
