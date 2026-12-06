// Dependencies
import { useId } from 'react';

// Components
import { ConfirmDialog } from '../../../components';

// Constants
import { CONFIRM_TONES } from '../../../components/confirm-dialog/constants';
import { MAX_REASON_LENGTH, REASON_ROWS, SUSPEND_TEXTS } from './constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toSuspendTitle } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link SuspendDialog}.
 *
 * @typedef {Object} SuspendDialogProps
 * @property {boolean} [isOpen=false] - Whether the window shows.
 * @property {string} [name=''] - Name of the member, as their row shows it.
 * @property {string} [reason=''] - Reason typed so far.
 * @property {boolean} [isBusy=false] - Whether the suspension is being saved.
 * @property {string} [error=''] - Why it was not saved, read out at once; none when blank.
 * @property {(reason: string) => void} [onReasonChange] - Called with what the owner types.
 * @property {() => void} [onConfirm] - Called by "Suspend", once a reason is typed.
 * @property {() => void} [onCancel] - Called by "Cancel" and on Escape.
 */

/**
 * Window in which the owner suspends a member: what it does, and the required reason that the
 * member reads in an email (#333). Its field takes the focus, and its button waits for a reason.
 *
 * @param {SuspendDialogProps} props
 * @returns {import('react').ReactElement | null} The window, or nothing while closed.
 */
const SuspendDialog = ({
  isOpen = false,
  name = '',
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
      isOpen={isOpen}
      title={toSuspendTitle(name)}
      description={SUSPEND_TEXTS.DESCRIPTION}
      cancelText={SUSPEND_TEXTS.CANCEL}
      confirmText={SUSPEND_TEXTS.CONFIRM}
      busyText={SUSPEND_TEXTS.BUSY}
      tone={CONFIRM_TONES.DANGER}
      isBusy={isBusy}
      isConfirmDisabled={!isNonBlankText(typedReason)}
      error={error}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <div className="suspend-dialog-field">
        <label htmlFor={fieldId}>{SUSPEND_TEXTS.REASON_LABEL}</label>
        <textarea
          id={fieldId}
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

export default SuspendDialog;
