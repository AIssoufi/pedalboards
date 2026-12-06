// Dependencies
import { useCallback, useEffect, useState } from 'react';

// Services
import { HiddenBoardService, PedalboardService } from '../../../../services';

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
 * @property {(data: unknown) => void} replaceBoard - Shows the board that the API gave back after a
 *   change, such as its hiding.
 * @property {boolean} isOwnerView - Whether the board shown is the one that the owner reads, with
 *   whether it is hidden and whether it is theirs.
 */

/**
 * Tells whether an answer of the API is the one of a reading.
 *
 * @param {Object} params
 * @param {Object | null} params.answer - Answer kept, with the reading that it answers.
 * @param {Object} params.reading - The reading: its slug, its attempt and whether the owner reads.
 * @returns {boolean} Whether it answers that reading.
 */
const isAnswerOf = ({ answer, reading }) => answer !== null
  && answer.slug === reading.slug
  && answer.attempt === reading.attempt
  && answer.isOwner === reading.isOwner;

/**
 * Reads a public pedalboard by the slug of its page, again for each new slug. The owner reads it
 * on the route that gives a hidden board too, with its reason (decision P8 of the accounts
 * design). A late answer for a previous slug is ignored, and the board of a previous slug never
 * shows under a new one. When the visitor turns out to be the owner, the board read for anyone
 * stays on screen while the owner's reading runs.
 *
 * @param {Object} params
 * @param {string} params.slug - Slug of the page.
 * @param {boolean} [params.isOwner=false] - Whether the owner reads it.
 * @returns {PublicBoardReading} The board and the step of its reading.
 */
const usePublicBoard = ({ slug, isOwner = false }) => {
  const [attempt, setAttempt] = useState(0);
  // Answer of the API, with the reading that it answers
  const [answer, setAnswer] = useState(null);

  useEffect(() => {
    // False once the reading changes, so that a late answer is ignored
    let isCurrentRequest = true;
    const reading = { slug, attempt, isOwner };
    const request = isOwner ? HiddenBoardService.getBoard(slug) : PedalboardService.getPublicBoard(slug);

    request
      .then((response) => {
        if (!isCurrentRequest) return;
        const board = toPublicBoard(response?.data);
        setAnswer({ ...reading, status: board ? BOARD_STATUSES.READY : BOARD_STATUSES.FAILED, board });
      })
      .catch((error) => {
        if (!isCurrentRequest) return;
        const status = error?.status === NOT_FOUND_STATUS ? BOARD_STATUSES.NOT_FOUND : BOARD_STATUSES.FAILED;
        setAnswer({ ...reading, status, board: null });
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [slug, attempt, isOwner]);

  const reload = useCallback(() => setAttempt(previous => previous + 1), []);

  const replaceBoard = useCallback((data) => {
    const board = toPublicBoard(data);
    if (!board) return;
    setAnswer(previous => (previous?.slug === board.slug ? { ...previous, status: BOARD_STATUSES.READY, board } : previous));
  }, []);

  const reading = { slug, attempt, isOwner };
  const isCurrentAnswer = isAnswerOf({ answer, reading });
  // The board that anyone sees stays while the owner's reading of the same page runs, never the
  // owner's once they are gone
  const isShownMeanwhile = isOwner
    && !isCurrentAnswer
    && isAnswerOf({ answer, reading: { ...reading, isOwner: false } })
    && answer.status === BOARD_STATUSES.READY;
  const isAnswerShown = isCurrentAnswer || isShownMeanwhile;

  return {
    status: isAnswerShown ? answer.status : BOARD_STATUSES.LOADING,
    board: isAnswerShown ? answer.board : null,
    reload,
    replaceBoard,
    isOwnerView: isCurrentAnswer && isOwner
  };
};

export default usePublicBoard;
