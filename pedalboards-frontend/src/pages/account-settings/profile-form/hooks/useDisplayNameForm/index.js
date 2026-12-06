// Dependencies
import { useCallback, useRef, useState } from 'react';

// Services
import { MemberService } from '../../../../../services';

// Constants
import { MESSAGES } from '../../constants';

// Utils
import { toNameSaveErrorMessage } from '../../../../../utils/display-name';

/**
 * State and actions of the display name form.
 *
 * @typedef {Object} DisplayNameForm
 * @property {string} name - Name in the field.
 * @property {(name: string) => void} changeName - Takes what the member types.
 * @property {() => Promise<void>} save - Saves the name, once at a time.
 * @property {boolean} isSaving - Whether the API is saving it.
 * @property {boolean} isSaved - Whether the name in the field is the one just saved.
 * @property {string} error - Why it was not saved, empty otherwise.
 */

/**
 * Keeps the display name that the member types, and saves it. A blank name is refused before any
 * request, as the API refuses it too.
 *
 * @param {Object} params
 * @param {unknown} params.initialName - Name of the account, empty until they choose one.
 * @param {(profile: Object) => void} [params.onSaved] - Called with the profile that the API gave
 *   back once saved.
 * @returns {DisplayNameForm} The state of the form, and its actions.
 */
const useDisplayNameForm = ({ initialName, onSaved }) => {
  const [name, setName] = useState(typeof initialName === 'string' ? initialName : '');
  const [state, setState] = useState({ isSaving: false, isSaved: false, error: '' });
  const isSavingRef = useRef(false);

  const changeName = useCallback((value) => {
    setName(typeof value === 'string' ? value : '');
    setState(previous => ({ ...previous, isSaved: false, error: '' }));
  }, []);

  const save = useCallback(async () => {
    if (isSavingRef.current) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setState({ isSaving: false, isSaved: false, error: MESSAGES.NAME_REQUIRED });
      return;
    }

    isSavingRef.current = true;
    setState({ isSaving: true, isSaved: false, error: '' });
    try {
      const profile = await MemberService.updateDisplayName(trimmedName);
      const savedName = typeof profile?.name === 'string' ? profile.name : trimmedName;
      setName(savedName);
      setState({ isSaving: false, isSaved: true, error: '' });
      if (typeof onSaved === 'function') onSaved({ ...profile, name: savedName });
    } catch (error) {
      setState({ isSaving: false, isSaved: false, error: toNameSaveErrorMessage(error) });
    } finally {
      isSavingRef.current = false;
    }
  }, [name, onSaved]);

  return {
    name, changeName, save, ...state
  };
};

export default useDisplayNameForm;
