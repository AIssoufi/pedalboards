// Dependencies
import { useCallback, useRef, useState } from 'react';

// Services
import { MemberService } from '../../../../../services';

// Utils
import { isDeleteWordTyped, toDeleteErrorMessage } from '../../utils';

/** State of the dialog while it is closed. */
const CLOSED_STATE = Object.freeze({
  isOpen: false, typed: '', isBusy: false, error: ''
});

/**
 * State and actions of the deletion of the account.
 *
 * @typedef {Object} AccountDeletion
 * @property {boolean} isOpen - Whether the dialog is open.
 * @property {string} typed - Text of its field.
 * @property {boolean} canDelete - Whether the field holds the word that confirms.
 * @property {boolean} isBusy - Whether the API is deleting the account.
 * @property {string} error - Why it was not deleted, empty otherwise.
 * @property {() => void} open - Opens the dialog, its field empty.
 * @property {() => void} close - Closes it, unless the deletion runs.
 * @property {(value: string) => void} changeTyped - Takes what the member types.
 * @property {() => Promise<void>} confirm - Deletes the account, once the word is typed.
 */

/**
 * Asks the member to type a word before their account is deleted, then deletes it once.
 *
 * @param {Object} params
 * @param {() => void} [params.onDeleted] - Called once the API deleted the account.
 * @returns {AccountDeletion} The state of the dialog, and its actions.
 */
const useAccountDeletion = ({ onDeleted }) => {
  const [state, setState] = useState(CLOSED_STATE);
  const isBusyRef = useRef(false);
  const canDelete = isDeleteWordTyped(state.typed);

  const open = useCallback(() => setState({ ...CLOSED_STATE, isOpen: true }), []);

  const close = useCallback(() => {
    if (!isBusyRef.current) setState(CLOSED_STATE);
  }, []);

  const changeTyped = useCallback((value) => {
    setState(previous => ({ ...previous, typed: typeof value === 'string' ? value : '', error: '' }));
  }, []);

  const confirm = useCallback(async () => {
    if (isBusyRef.current || !canDelete) return;
    isBusyRef.current = true;
    setState(previous => ({ ...previous, isBusy: true, error: '' }));
    try {
      await MemberService.deleteAccount();
    } catch (error) {
      setState(previous => ({ ...previous, isBusy: false, error: toDeleteErrorMessage(error) }));
      return;
    } finally {
      isBusyRef.current = false;
    }
    setState(CLOSED_STATE);
    if (typeof onDeleted === 'function') onDeleted();
  }, [canDelete, onDeleted]);

  return {
    ...state, canDelete, open, close, changeTyped, confirm
  };
};

export default useAccountDeletion;
