// Dependencies
import { useId } from 'react';

// Components
import ConfirmDialog from '../../../components/confirm-dialog';

// Constants
import { SIGN_BOARD_TEXTS } from './constants';
import { MAX_DISPLAY_NAME_LENGTH } from '../../../utils/display-name/constants';

// Style
import './style.scss';

/**
 * Props of {@link SignBoardDialog}.
 *
 * @typedef {Object} SignBoardDialogProps
 * @property {string} [name=''] - Display name typed so far.
 * @property {boolean} [isBusy=false] - Whether the name and the visibility are being saved.
 * @property {string} [error=''] - Why it failed, read out at once; none when blank.
 * @property {(name: string) => void} [onNameChange] - Called with what the member types.
 * @property {() => void} [onConfirm] - Called by "Make it public" and by Enter in the field.
 * @property {() => void} [onCancel] - Called by "Cancel" and on Escape.
 */

/**
 * Window that a member without a display name sees before one of their boards goes public: it
 * offers to choose the name that the public board shows, which stays optional. Its field takes the
 * focus, and Enter makes the board public.
 *
 * @param {SignBoardDialogProps} props
 */
const SignBoardDialog = ({
  name = '',
  isBusy = false,
  error = '',
  onNameChange,
  onConfirm,
  onCancel
}) => {
  const inputId = useId();
  const confirm = () => {
    if (typeof onConfirm === 'function') onConfirm();
  };

  return (
    <ConfirmDialog
      title={SIGN_BOARD_TEXTS.TITLE}
      description={SIGN_BOARD_TEXTS.DESCRIPTION}
      cancelText={SIGN_BOARD_TEXTS.CANCEL}
      confirmText={SIGN_BOARD_TEXTS.CONFIRM}
      isBusy={isBusy}
      error={error}
      onConfirm={confirm}
      onCancel={onCancel}
    >
      <form
        className="sign-board-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isBusy) confirm();
        }}
      >
        <label htmlFor={inputId}>{SIGN_BOARD_TEXTS.NAME_LABEL}</label>
        <input
          id={inputId}
          className="sign-board-input"
          type="text"
          value={typeof name === 'string' ? name : ''}
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          autoComplete="nickname"
          data-autofocus="true"
          onChange={(event) => {
            if (typeof onNameChange === 'function') onNameChange(event.target.value);
          }}
        />
      </form>
    </ConfirmDialog>
  );
};

export default SignBoardDialog;
