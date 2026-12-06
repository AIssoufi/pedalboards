// Dependencies
import { useCallback, useEffect, useState } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Constants
import { BOARD_STATUSES, NOT_FOUND_STATUS } from '../../constants';

// Utils
import { toPublicBoard } from '../../utils';

/**
 * Reading of a public pedalboard.
 *
 * @typedef {Object} PublicBoardReading
 * @property {string} status - One of BOARD_STATUSES.
 * @property {import('../../utils').PublicBoard | null} board - The board, once read.
 * @property {() => void} reload - Reads the board again, after a failure.
 */

/**
 * Reads a public pedalboard by the slug of its page, again for each new slug. A late answer for a
 * previous slug is ignored, and the board of a previous slug never shows under a new one.
 *
 * @param {string} slug - Slug of the page.
 * @returns {PublicBoardReading} The board and the step of its reading.
 */
const usePublicBoard = (slug) => {
  const [attempt, setAttempt] = useState(0);
  // Answer of the API, with the slug and the attempt that it answers
  const [answer, setAnswer] = useState(null);

  useEffect(() => {
    // False once the slug or the attempt change, so that a late answer is ignored
    let isCurrentRequest = true;

    PedalboardService.getPublicBoard(slug)
      .then((response) => {
        if (!isCurrentRequest) return;
        const board = toPublicBoard(response?.data);
        setAnswer({
          slug, attempt, status: board ? BOARD_STATUSES.READY : BOARD_STATUSES.FAILED, board
        });
      })
      .catch((error) => {
        if (!isCurrentRequest) return;
        const status = error?.status === NOT_FOUND_STATUS ? BOARD_STATUSES.NOT_FOUND : BOARD_STATUSES.FAILED;
        setAnswer({
          slug, attempt, status, board: null
        });
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [slug, attempt]);

  const reload = useCallback(() => setAttempt(previous => previous + 1), []);
  const isCurrentAnswer = answer?.slug === slug && answer?.attempt === attempt;

  return {
    status: isCurrentAnswer ? answer.status : BOARD_STATUSES.LOADING,
    board: isCurrentAnswer ? answer.board : null,
    reload
  };
};

export default usePublicBoard;
