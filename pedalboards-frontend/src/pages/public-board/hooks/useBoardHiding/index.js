// Dependencies
import { useCallback, useRef, useState } from 'react';

// Services
import { HiddenBoardService } from '../../../../services';

// Constants
import { HIDING_MESSAGES } from '../../constants';

// Utils
import { toHidingErrorMessage } from '../../utils';

/**
 * Window that asks the owner why they hide a board.
 *
 * @typedef {Object} HidingDialog
 * @property {string} reason - Reason typed so far.
 * @property {boolean} isBusy - Whether the board is being hidden.
 * @property {string} error - Why it was not hidden, empty otherwise.
 */

/**
 * The hiding of a public board by the owner, and its actions.
 *
 * @typedef {Object} BoardHiding
 * @property {HidingDialog | null} dialog - The open window, null when closed.
 * @property {boolean} isShowing - Whether the board is being shown again.
 * @property {string} showError - Why it was not shown again, empty otherwise.
 * @property {string} message - What the last change did, for the status region.
 * @property {number} changeCount - Count of the changes made, which moves the focus to the new
 *   control once it changes.
 * @property {() => void} openDialog - Opens the window, with an empty reason.
 * @property {(reason: string) => void} changeReason - Takes what the owner types.
 * @property {() => void} cancel - Closes the window, unless the board is being hidden.
 * @property {() => Promise<void>} hide - Hides the board with the reason typed.
 * @property {() => Promise<void>} show - Shows the board again.
 */

/**
 * Hides a public board from everyone else with the reason of the owner, or shows it again
 * (decision P8 of the accounts design). One change runs at a time. Each one hands the board that
 * the API gave back to `onChanged`, and the window stays open with the reason of a failure.
 *
 * @param {Object} params
 * @param {string} params.slug - Slug of the board.
 * @param {(data: unknown) => void} [params.onChanged] - Called with the board once changed.
 * @returns {BoardHiding} The state of the hiding, and its actions.
 */
const useBoardHiding = ({ slug, onChanged }) => {
  const [dialog, setDialog] = useState(null);
  const [showing, setShowing] = useState({ slug, isBusy: false, error: '' });
  const [done, setDone] = useState({ slug, message: '', count: 0 });
  const isSendingRef = useRef(false);

  const finish = useCallback(({ data, message }) => {
    if (typeof onChanged === 'function') onChanged(data);
    setDone(previous => ({ slug, message, count: previous.count + 1 }));
  }, [onChanged, slug]);

  const openDialog = useCallback(() => setDialog({ reason: '', isBusy: false, error: '' }), []);

  const changeReason = useCallback((reason) => {
    const typedReason = typeof reason === 'string' ? reason : '';
    setDialog(previous => (previous ? { ...previous, reason: typedReason, error: '' } : previous));
  }, []);

  const cancel = useCallback(() => {
    if (!isSendingRef.current) setDialog(null);
  }, []);

  const hide = useCallback(async () => {
    const reason = dialog?.reason.trim() ?? '';
    if (!reason || isSendingRef.current) return;

    isSendingRef.current = true;
    setDialog(previous => ({ ...previous, isBusy: true, error: '' }));
    try {
      const response = await HiddenBoardService.setHidden({ slug, isHidden: true, reason });
      setDialog(null);
      finish({ data: response?.data, message: HIDING_MESSAGES.HIDDEN });
    } catch (error) {
      setDialog(previous => ({ ...previous, isBusy: false, error: toHidingErrorMessage({ error, isHiding: true }) }));
    } finally {
      isSendingRef.current = false;
    }
  }, [dialog, finish, slug]);

  const show = useCallback(async () => {
    if (isSendingRef.current) return;

    isSendingRef.current = true;
    setShowing({ slug, isBusy: true, error: '' });
    try {
      const response = await HiddenBoardService.setHidden({ slug, isHidden: false });
      setShowing({ slug, isBusy: false, error: '' });
      finish({ data: response?.data, message: HIDING_MESSAGES.SHOWN });
    } catch (error) {
      setShowing({ slug, isBusy: false, error: toHidingErrorMessage({ error, isHiding: false }) });
    } finally {
      isSendingRef.current = false;
    }
  }, [finish, slug]);

  // A change of slug, through a link to another board, leaves the state of the previous one behind
  const isShowingOfSlug = showing.slug === slug;
  const isDoneOfSlug = done.slug === slug;

  return {
    dialog,
    isShowing: isShowingOfSlug && showing.isBusy,
    showError: isShowingOfSlug ? showing.error : '',
    message: isDoneOfSlug ? done.message : '',
    changeCount: isDoneOfSlug ? done.count : 0,
    openDialog,
    changeReason,
    cancel,
    hide,
    show
  };
};

export default useBoardHiding;
