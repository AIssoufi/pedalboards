// Dependencies
import { useCallback, useRef, useState } from 'react';

// Services
import { MemberService } from '../../../../services';

// Utils
import { toNameSaveErrorMessage } from '../../../../utils/display-name';

/**
 * Window open before a pedalboard goes public, for a member without a display name.
 *
 * @typedef {Object} BoardSigning
 * @property {Object} board - The pedalboard to make public.
 * @property {string} name - Display name typed so far.
 * @property {boolean} isBusy - Whether the name is being saved.
 * @property {string} error - Why the name was not saved, empty otherwise.
 */

/**
 * The window that signs a public pedalboard, and its actions.
 *
 * @typedef {Object} BoardSigningState
 * @property {BoardSigning | null} signing - The open window, null when closed.
 * @property {(board: Object) => void} open - Opens the window for a pedalboard.
 * @property {(name: string) => void} changeName - Takes what the member types.
 * @property {() => void} cancel - Closes the window, unless the name is being saved.
 * @property {() => Promise<void>} confirm - Saves the typed name, if any, then closes the window
 *   and hands the pedalboard over to be made public.
 */

/**
 * Keeps the window that a member without a display name sees before a pedalboard goes public
 * (decision P9 of the accounts package). The name stays optional: a blank one goes on at once, a
 * typed one is saved first, and the window stays open with the reason when it cannot be.
 *
 * @param {Object} [params]
 * @param {(name: string) => void} [params.onRenamed] - Called with the name that the API saved.
 * @param {(board: Object) => void} [params.onSigned] - Called with the pedalboard once the window
 *   closed, to make it public.
 * @returns {BoardSigningState} The window and its actions.
 */
const useBoardSigning = ({ onRenamed, onSigned } = {}) => {
  const [signing, setSigning] = useState(null);
  const isSavingRef = useRef(false);

  const open = useCallback((board) => {
    if (board) setSigning({ board, name: '', isBusy: false, error: '' });
  }, []);

  const changeName = useCallback((name) => {
    const typedName = typeof name === 'string' ? name : '';
    setSigning(previous => (previous ? { ...previous, name: typedName, error: '' } : previous));
  }, []);

  const cancel = useCallback(() => {
    if (!isSavingRef.current) setSigning(null);
  }, []);

  const confirm = useCallback(async () => {
    if (!signing || isSavingRef.current) return;

    const name = signing.name.trim();
    if (name) {
      isSavingRef.current = true;
      setSigning(previous => ({ ...previous, isBusy: true, error: '' }));
      try {
        const profile = await MemberService.updateDisplayName(name);
        const savedName = typeof profile?.name === 'string' ? profile.name : name;
        if (typeof onRenamed === 'function') onRenamed(savedName);
      } catch (error) {
        setSigning(previous => ({ ...previous, isBusy: false, error: toNameSaveErrorMessage(error) }));
        return;
      } finally {
        isSavingRef.current = false;
      }
    }

    setSigning(null);
    if (typeof onSigned === 'function') onSigned(signing.board);
  }, [signing, onRenamed, onSigned]);

  return {
    signing, open, changeName, cancel, confirm
  };
};

export default useBoardSigning;
