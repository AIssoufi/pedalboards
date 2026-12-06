// Dependencies
import { useId } from 'react';

// Components
import ConfirmDialog from '../../../components/confirm-dialog';

// Hooks
import useAccountDeletion from './hooks/useAccountDeletion';
import useBoardCounts from './hooks/useBoardCounts';

// Constants
import {
  BUSY_TEXT,
  CANCEL_TEXT,
  CONFIRM_LABEL,
  CONFIRM_TEXT,
  DELETE_BUTTON_TEXT,
  DIALOG_TITLE,
  OWNER_NOTE,
  WARNING_ICON_PATH
} from './constants';

// Utils
import { buildDeleteDescription } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link DeleteAccount}.
 *
 * @typedef {Object} DeleteAccountProps
 * @property {boolean} [isOwner=false] - Whether the member owns the site, whose account stays.
 * @property {() => void} [onDeleted] - Called once the API deleted the account.
 */

/**
 * Deletion of the account: a button that opens an alert dialog, which names the pedalboards that
 * go and asks the member to type DELETE before "Delete for good" acts. The field takes the focus,
 * and the button does nothing until the word is typed. The owner gets a note instead.
 *
 * @param {DeleteAccountProps} props
 */
const DeleteAccount = ({ isOwner = false, onDeleted }) => {
  const {
    isOpen, typed, canDelete, isBusy, error, open, close, changeTyped, confirm
  } = useAccountDeletion({ onDeleted });
  const counts = useBoardCounts({ isEnabled: isOpen });
  const inputId = useId();

  if (isOwner) return <p className="delete-account-note">{OWNER_NOTE}</p>;

  return (
    <div className="delete-account">
      <button type="button" className="delete-account-open" onClick={open}>{DELETE_BUTTON_TEXT}</button>
      {isOpen && (
        <ConfirmDialog
          title={DIALOG_TITLE}
          description={buildDeleteDescription(counts)}
          cancelText={CANCEL_TEXT}
          confirmText={CONFIRM_TEXT}
          busyText={BUSY_TEXT}
          iconPath={WARNING_ICON_PATH}
          isDanger
          isBusy={isBusy}
          isConfirmDisabled={!canDelete}
          error={error}
          onConfirm={confirm}
          onCancel={close}
        >
          <form
            className="delete-account-form"
            onSubmit={(event) => {
              event.preventDefault();
              confirm();
            }}
          >
            <label htmlFor={inputId}>{CONFIRM_LABEL}</label>
            <input
              id={inputId}
              className="delete-account-input"
              type="text"
              value={typed}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              data-autofocus="true"
              onChange={event => changeTyped(event.target.value)}
            />
          </form>
        </ConfirmDialog>
      )}
    </div>
  );
};

export default DeleteAccount;
