// Dependencies
import { useCallback, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';

// Services
import { MemberService } from '../../../../services';

// Redux
import { loadAccount } from '../../../../redux/account/slice';

// Constants
import { COPY_OUTCOMES } from '../../constants';

// Utils
import { toShownBoardName } from '../../../../redux/board/utils';
import { toFailedCopyOutcome } from '../../utils';

/**
 * Copies a public pedalboard to the account of the signed-in member, as a new private board of the
 * same name and chain. One copy runs at a time: a click meanwhile does nothing. A session that
 * ended is read again, so that the page and the header offer to sign in.
 *
 * @returns {{ copy: (board: { name?: string, pedals: Array<Object> }) => Promise<string | null>, isCopying: boolean }}
 *   `copy`, which resolves one of COPY_OUTCOMES, or null for a click during a copy, and whether a
 *   copy runs.
 */
const useBoardCopy = () => {
  const dispatch = useDispatch();
  const isCopyingRef = useRef(false);
  const [isCopying, setIsCopying] = useState(false);

  const copy = useCallback(async (board) => {
    if (isCopyingRef.current) return null;

    isCopyingRef.current = true;
    setIsCopying(true);
    try {
      await MemberService.createBoard({ name: toShownBoardName(board?.name), pedals: board?.pedals ?? [] });
      return COPY_OUTCOMES.COPIED;
    } catch (error) {
      const outcome = toFailedCopyOutcome(error);
      if (outcome === COPY_OUTCOMES.SESSION_ENDED) dispatch(loadAccount());
      return outcome;
    } finally {
      isCopyingRef.current = false;
      setIsCopying(false);
    }
  }, [dispatch]);

  return { copy, isCopying };
};

export default useBoardCopy;
