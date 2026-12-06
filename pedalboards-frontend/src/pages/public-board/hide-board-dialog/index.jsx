// Dependencies
import { useId } from 'react';

// Components
import ConfirmDialog from '../../../components/confirm-dialog';

// Constants
import { HIDE_BOARD_TEXTS, MAX_REASON_LENGTH, REASON_ROWS } from './constants';

// Utils
import { isNonBlankText } from '../../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link HideBoardDialog}.
 *
 * @typedef {Object} HideBoardDialogProps
 * @property {string} [reason=''] - Reason typed so far.
 * @property {boolean} [isBusy=false] - Whether the board is being hidden.
 * @property {string} [error=''] - Why it was not hidden, read out at once; none when blank.
 * @property {(reason: string) => void} [onReasonChange] - Called with what the owner types.
 * @property {() => void} [onConfirm] - Called by "Hide this board", once a reason is typed.
 * @property {() => void} [onCancel] - Called by "Cancel" and on Escape.
 */

/**
 * Window in which the owner hides a public board: what it does, and the required reason that its
 * author reads in an email (decision P8 of the accounts design). Its field takes the focus, and its
 * button waits for a reason.
 *
 * @param {HideBoardDialogProps} props
 */
const HideBoardDialog = ({
  reason = '',
  isBusy = false,
  error = '',
  onReasonChange,
  onConfirm,
  onCancel
}) => {
  const fieldId = useId();
  const typedReason = typeof reason === 'string' ? reason : '';

  return (
    <ConfirmDialog
      title={HIDE_BOARD_TEXTS.TITLE}
      description={HIDE_BOARD_TEXTS.DESCRIPTION}
      cancelText={HIDE_BOARD_TEXTS.CANCEL}
      confirmText={HIDE_BOARD_TEXTS.CONFIRM}
      busyText={HIDE_BOARD_TEXTS.BUSY}
      isDanger
      isBusy={isBusy}
      isConfirmDisabled={!isNonBlankText(typedReason)}
      error={error}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <div className="hide-board-field">
        <label htmlFor={fieldId}>{HIDE_BOARD_TEXTS.REASON_LABEL}</label>
        <textarea
          id={fieldId}
          className="hide-board-reason"
          value={typedReason}
          rows={REASON_ROWS}
          maxLength={MAX_REASON_LENGTH}
          required
          aria-required="true"
          data-autofocus="true"
          onChange={(event) => {
            if (typeof onReasonChange === 'function') onReasonChange(event.target.value);
          }}
        />
      </div>
    </ConfirmDialog>
  );
};

export default HideBoardDialog;
