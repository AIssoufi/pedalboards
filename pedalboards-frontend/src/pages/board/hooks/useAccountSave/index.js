// Dependencies
import { useCallback, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';

// Services
import { MemberService } from '../../../../services';

// Redux
import { loadAccount } from '../../../../redux/account/slice';
import { linkBoardToAccount } from '../../../../redux/board/slice';

// Constants
import { SAVE_OUTCOMES } from '../../constants';

// Utils
import { toShownBoardName } from '../../../../redux/board/utils';

// Statuses of the API that the save tells apart
const UNAUTHORIZED_STATUS = 401;
const NOT_FOUND_STATUS = 404;
const CONFLICT_STATUS = 409;

/**
 * Saves the pedalboard in the account: it changes the copy that the board is linked to, or adds a
 * new one when the board has none, or when that copy was deleted meanwhile.
 *
 * @param {import('../../../../redux/board/utils').BoardState} board - The board, whose blank name
 *   saves as the default one.
 * @returns {Promise<import('../../../../services/member.service').AccountBoard>} The account copy.
 */
const saveToAccount = async (board) => {
  const fields = { name: toShownBoardName(board.name), pedals: board.pedals };
  if (board.accountId) {
    try {
      return await MemberService.updateBoard({ id: board.accountId, changes: fields });
    } catch (error) {
      if (error?.status !== NOT_FOUND_STATUS) throw error;
    }
  }
  return MemberService.createBoard(fields);
};

/**
 * Tells what a failed save means for the visitor.
 *
 * @param {unknown} error - Error of the request.
 * @returns {string} One of SAVE_OUTCOMES: the account is full, the session ended, or the API
 *   could not be reached.
 */
const toFailedOutcome = (error) => {
  if (error?.status === CONFLICT_STATUS) return SAVE_OUTCOMES.ACCOUNT_FULL;
  if (error?.status === UNAUTHORIZED_STATUS) return SAVE_OUTCOMES.SESSION_ENDED;
  return SAVE_OUTCOMES.ACCOUNT_FAILED;
};

/**
 * Saves the pedalboard of the visitor in the account of the signed-in member, and links it to
 * its account copy, so that saving it again changes that copy. One save runs at a time: a click
 * meanwhile does nothing. A session that ended is read again, so that the header offers to sign in.
 *
 * @returns {{ save: (board: import('../../../../redux/board/utils').BoardState) => Promise<string | null>, isSaving: boolean }}
 *   `save`, which resolves one of SAVE_OUTCOMES, or null for a click during a save, and whether a
 *   save runs.
 */
const useAccountSave = () => {
  const dispatch = useDispatch();
  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const save = useCallback(async (board) => {
    if (isSavingRef.current) return null;

    isSavingRef.current = true;
    setIsSaving(true);
    try {
      const saved = await saveToAccount(board);
      dispatch(linkBoardToAccount(saved?.id));
      return SAVE_OUTCOMES.SAVED_TO_ACCOUNT;
    } catch (error) {
      const outcome = toFailedOutcome(error);
      if (outcome === SAVE_OUTCOMES.SESSION_ENDED) dispatch(loadAccount());
      return outcome;
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [dispatch]);

  return { save, isSaving };
};

export default useAccountSave;
