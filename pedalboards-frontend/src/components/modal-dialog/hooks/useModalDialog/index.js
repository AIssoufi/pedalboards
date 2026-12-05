// Dependencies
import { useEffect, useRef } from 'react';

// Constants
import { ESCAPE_KEY } from '../../constants';

// Utils
import {
  closeDialog, findInitialFocus, openDialog, restoreFocus
} from '../../utils';

/**
 * Opens the dialog of the ref as a modal for as long as the component that holds it is mounted:
 * it moves the focus into the dialog, asks the parent to close it on Escape, and gives the focus
 * back to the element that had it once the dialog closes. The parent closes the dialog by no
 * longer rendering it.
 *
 * @param {Object} params
 * @param {() => void} [params.onClose] - Called on Escape, for the parent to close the dialog.
 * @returns {import('react').RefObject<HTMLDialogElement | null>} The ref to give the dialog.
 */
const useModalDialog = ({ onClose }) => {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);

  // The latest handler, without opening the dialog again when the parent passes a new one
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const opener = document.activeElement;
    // The parent decides: the dialog stays open until it is no longer rendered
    const requestClose = (event) => {
      event.preventDefault();
      if (typeof onCloseRef.current === 'function') onCloseRef.current();
    };
    const handleKeyDown = (event) => {
      if (event.key === ESCAPE_KEY) requestClose(event);
    };

    openDialog(dialog);
    findInitialFocus(dialog)?.focus();
    // The browser asks to close a modal dialog on Escape, or with the back gesture of a phone
    dialog.addEventListener('cancel', requestClose);
    dialog.addEventListener('keydown', handleKeyDown);

    return () => {
      dialog.removeEventListener('cancel', requestClose);
      dialog.removeEventListener('keydown', handleKeyDown);
      closeDialog(dialog);
      restoreFocus(opener);
    };
  }, []);

  return dialogRef;
};

export default useModalDialog;
