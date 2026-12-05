// Dependencies
import { useEffect, useId, useRef } from 'react';

// Constants
import { CONFIRM_TONES } from './constants';

// Utils
import { isNonEmptyText } from '../../utils/text';

// Style
import './style.scss';

/**
 * @typedef {object} ConfirmDialogProps
 * @property {boolean} [isOpen=false] - Whether the dialog shows.
 * @property {string} [title=''] - Question that the dialog asks.
 * @property {string} [description=''] - What answering yes does.
 * @property {string} [cancelText='Cancel'] - Text of the button that keeps things as they are.
 * @property {string} [confirmText='Confirm'] - Text of the button that goes on.
 * @property {string} [tone='default'] - One of CONFIRM_TONES: danger draws the confirm button in
 *   red, for an action that cannot be undone.
 * @property {boolean} [isBusy=false] - Whether the confirmed action runs: both buttons, and Escape,
 *   do nothing until it ends, and keep the focus where it is.
 * @property {string} [error=''] - Why the confirmed action failed, read at once by screen readers.
 * @property {import('react').ReactNode} [media] - Picture beside the question, such as the pedal.
 * @property {() => void} [onCancel] - Called by the cancel button and by Escape.
 * @property {() => void} [onConfirm] - Called by the confirm button.
 */

/**
 * Calls a callback that may be missing.
 *
 * @param {unknown} callback - Callback given as a prop.
 */
const callIfFunction = callback => {
  if (typeof callback === 'function') callback();
};

/**
 * The open dialog: a modal `alertdialog` that takes the focus on its cancel button, so that
 * Enter never confirms by mistake, and gives it back to the element that had it once it closes.
 *
 * @param {ConfirmDialogProps} props
 * @returns {import('react').ReactElement} The dialog.
 */
const OpenDialog = ({
  title, description, cancelText, confirmText, tone, isBusy, error, media, onCancel, onConfirm
}) => {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;

    dialog.showModal();
    cancelRef.current.focus();

    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  // The buttons answer only while the confirmed action does not run
  const answer = callback => {
    if (isBusy !== true) callIfFunction(callback);
  };

  // Escape asks to cancel: the dialog stays open until its owner closes it
  const handleKeyDown = event => {
    if (event.key !== 'Escape') return;

    event.preventDefault();
    answer(onCancel);
  };

  const handleCancelEvent = event => {
    event.preventDefault();
    answer(onCancel);
  };

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onKeyDown={handleKeyDown}
      onCancel={handleCancelEvent}
    >
      <div className="confirm-dialog-body">
        {media && <div className="confirm-dialog-media">{media}</div>}
        <div>
          <h2 id={titleId} className="confirm-dialog-title">{title}</h2>
          <p id={descriptionId} className="confirm-dialog-description">{description}</p>
          {isNonEmptyText(error) && <p className="confirm-dialog-error" role="alert">{error}</p>}
        </div>
      </div>
      <div className="confirm-dialog-actions">
        <button
          ref={cancelRef}
          type="button"
          className="btn confirm-dialog-cancel"
          aria-disabled={isBusy === true}
          onClick={() => answer(onCancel)}
        >
          {cancelText}
        </button>
        <button
          type="button"
          className="btn confirm-dialog-confirm"
          data-tone={tone}
          aria-disabled={isBusy === true}
          onClick={() => answer(onConfirm)}
        >
          {confirmText}
        </button>
      </div>
    </dialog>
  );
};

/**
 * Dialog that asks before an action: leaving a form with changes, deleting a plugin. It renders
 * nothing while closed.
 *
 * @param {ConfirmDialogProps} props - The question, the texts of the buttons and the callbacks.
 * @returns {import('react').ReactElement|null} The dialog, or nothing.
 */
const ConfirmDialog = ({
  isOpen = false,
  title = '',
  description = '',
  cancelText = 'Cancel',
  confirmText = 'Confirm',
  tone = CONFIRM_TONES.DEFAULT,
  isBusy = false,
  error = '',
  media = null,
  onCancel,
  onConfirm
}) => {
  if (isOpen !== true) return null;

  return (
    <OpenDialog
      title={title}
      description={description}
      cancelText={cancelText}
      confirmText={confirmText}
      tone={tone}
      isBusy={isBusy}
      error={error}
      media={media}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
};

export default ConfirmDialog;
