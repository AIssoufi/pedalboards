// Components
import ModalDialog from '../modal-dialog';

// Constants
import { DEFAULT_CANCEL_TEXT, DEFAULT_CONFIRM_TEXT } from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link ConfirmDialog}.
 *
 * @typedef {Object} ConfirmDialogProps
 * @property {string} [title=''] - Question that the dialog asks, such as "Delete Funky wah rig?".
 * @property {string} [description=''] - What the action does, such as "This cannot be undone."
 * @property {string} [cancelText='Cancel'] - Text of the button that keeps things as they are.
 * @property {string} [confirmText='Confirm'] - Text of the button that acts.
 * @property {string} [busyText] - Text of the confirm button while the action runs; its own text
 *   by default.
 * @property {boolean} [isDanger=false] - Whether the action destroys something: its button is red.
 * @property {boolean} [isBusy=false] - Whether the action runs: the confirm button does nothing
 *   until it ends.
 * @property {boolean} [isConfirmDisabled=false] - Whether the action waits for something, such as a
 *   word to type: its button does nothing until then.
 * @property {string} [error=''] - Why the action failed, read out at once; none when blank.
 * @property {string} [iconPath=''] - Path of an icon before the question, such as a warning.
 * @property {import('react').ReactNode} [children] - Content between the question and the
 *   buttons, such as a field. Its element marked with `data-autofocus` takes the focus instead of
 *   the cancel button.
 * @property {() => void} [onConfirm] - Called by the confirm button.
 * @property {() => void} [onCancel] - Called by the cancel button and on Escape.
 */

/**
 * Alert dialog that asks to confirm an action, such as a deletion: its question, what the action
 * does, and two buttons. The cancel button takes the focus, so that Enter never destroys anything
 * by mistake, unless the content holds a field to fill first.
 *
 * @param {ConfirmDialogProps} props
 */
const ConfirmDialog = ({
  title = '',
  description = '',
  cancelText = DEFAULT_CANCEL_TEXT,
  confirmText = DEFAULT_CONFIRM_TEXT,
  busyText,
  isDanger = false,
  isBusy = false,
  isConfirmDisabled = false,
  error = '',
  iconPath = '',
  onConfirm,
  onCancel,
  children
}) => {
  const canConfirm = !isBusy && !isConfirmDisabled;
  const confirmClassName = [
    'confirm-dialog-confirm', isDanger && 'confirm-dialog-danger', isConfirmDisabled && 'confirm-dialog-waiting'
  ].filter(Boolean).join(' ');
  const cancel = () => {
    if (typeof onCancel === 'function') onCancel();
  };
  const confirm = () => {
    if (canConfirm && typeof onConfirm === 'function') onConfirm();
  };

  return (
    <ModalDialog
      title={title}
      description={description}
      className={isDanger ? 'confirm-dialog confirm-dialog-is-danger' : 'confirm-dialog'}
      isAlert
      iconPath={iconPath}
      onClose={cancel}
    >
      {children}
      <p className="confirm-dialog-error" role="alert">{isNonBlankText(error) ? error : ''}</p>
      <div className="confirm-dialog-actions">
        <button type="button" className="confirm-dialog-cancel" data-autofocus="true" onClick={cancel}>
          {cancelText}
        </button>
        <button
          type="button"
          className={confirmClassName}
          aria-disabled={!canConfirm || undefined}
          onClick={confirm}
        >
          {isBusy && isNonBlankText(busyText) ? busyText : confirmText}
        </button>
      </div>
    </ModalDialog>
  );
};

export default ConfirmDialog;
