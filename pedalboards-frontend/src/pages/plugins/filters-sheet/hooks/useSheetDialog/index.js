// Dependencies
import { useEffect, useRef, useState } from 'react';

// Constants
import { ESCAPE_KEY } from '../../constants';

/**
 * Shows a dialog as a modal: the browser keeps the focus inside it and hides the page behind it
 * from screen readers. Where `showModal` is missing, as in jsdom, the dialog only opens.
 *
 * @param {HTMLDialogElement} dialog - Dialog to show.
 */
const showDialog = (dialog) => {
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
};

/**
 * Hides a dialog.
 *
 * @param {HTMLDialogElement} dialog - Dialog to hide.
 */
const hideDialog = (dialog) => {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
};

/**
 * Opens and closes a modal dialog from a trigger button. The dialog closes from a close button, on
 * Escape, on a click on its backdrop, or when the browser closes it, and the focus then goes back
 * to the trigger.
 *
 * @returns {{
 *   isOpen: boolean,
 *   triggerRef: import('react').RefObject<HTMLButtonElement>,
 *   dialogRef: import('react').RefObject<HTMLDialogElement>,
 *   open: () => void,
 *   close: () => void,
 *   handleDialogKeyDown: (event: KeyboardEvent) => void,
 *   handleDialogClick: (event: MouseEvent) => void
 * }} The state of the dialog, the refs of the trigger and the dialog, and their handlers.
 */
const useSheetDialog = () => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);
  const dialogRef = useRef(null);

  // Follows the state with the dialog, which the browser may also close on its own
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const isShown = dialog.hasAttribute('open');
    if (isOpen && !isShown) showDialog(dialog);
    if (!isOpen && isShown) hideDialog(dialog);
  }, [isOpen]);

  const open = () => setIsOpen(true);
  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  // Escape closes it the same way in every browser, the focus going back to the trigger
  const handleDialogKeyDown = (event) => {
    if (event.key !== ESCAPE_KEY) return;

    event.preventDefault();
    close();
  };

  // The panel fills the dialog, so a click on the dialog itself is a click on its backdrop
  const handleDialogClick = (event) => {
    if (event.target === dialogRef.current) close();
  };

  return {
    isOpen, triggerRef, dialogRef, open, close, handleDialogKeyDown, handleDialogClick
  };
};

export default useSheetDialog;
