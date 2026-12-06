// Dependencies
import { useId } from 'react';

// Hooks
import useDisplayNameForm from './hooks/useDisplayNameForm';

// Constants
import {
  NAME_LABEL, PRIVACY_HINT, SAVE_TEXT, SAVED_TEXT, SAVING_TEXT
} from './constants';
import { MAX_DISPLAY_NAME_LENGTH } from '../../../utils/display-name/constants';

// Utils
import { toInitials } from '../../../utils/initials';
import { readAvatarName } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link ProfileForm}.
 *
 * @typedef {Object} ProfileFormProps
 * @property {{ name?: string, email?: string }} [profile] - Profile of the member.
 * @property {(profile: Object) => void} [onSaved] - Called with the profile once the name is saved.
 */

/**
 * Profile of the member: the initials of their avatar and their display name, which Save sends to
 * the API. "Saved" is read out once it is, and an error at once when it is not.
 *
 * @param {ProfileFormProps} props
 */
const ProfileForm = ({ profile, onSaved }) => {
  const {
    name, changeName, save, isSaving, isSaved, error
  } = useDisplayNameForm({ initialName: profile?.name, onSaved });
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const hasError = error !== '';

  const submit = (event) => {
    event.preventDefault();
    save();
  };

  return (
    <form className="profile-form" noValidate onSubmit={submit}>
      <div className="profile-form-row">
        <span className="profile-form-avatar" aria-hidden="true">
          {toInitials(readAvatarName({ name, email: profile?.email }))}
        </span>
        <div className="profile-form-field">
          <label htmlFor={inputId}>{NAME_LABEL}</label>
          <input
            id={inputId}
            className="profile-form-input"
            type="text"
            value={name}
            maxLength={MAX_DISPLAY_NAME_LENGTH}
            autoComplete="nickname"
            aria-invalid={hasError || undefined}
            aria-describedby={hasError ? `${errorId} ${hintId}` : hintId}
            onChange={event => changeName(event.target.value)}
          />
        </div>
      </div>
      <p id={hintId} className="profile-form-hint">{PRIVACY_HINT}</p>
      <p id={errorId} className="profile-form-error" role="alert">{error}</p>
      <div className="profile-form-actions">
        <p className="profile-form-saved" role="status">{isSaved ? SAVED_TEXT : ''}</p>
        <button type="submit" className="profile-form-save" aria-disabled={isSaving || undefined}>
          {isSaving ? SAVING_TEXT : SAVE_TEXT}
        </button>
      </div>
    </form>
  );
};

export default ProfileForm;
