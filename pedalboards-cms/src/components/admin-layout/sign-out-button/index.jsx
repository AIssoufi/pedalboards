// Components
import LineIcon from '../../line-icon';

// Hooks
import useSignOut from './hooks/useSignOut';

// Constants
import { LINE_ICONS } from '../../line-icon/constants';
import { SIGN_OUT_TEXT, SIGNING_OUT_TEXT } from './constants';

// Style
import './style.scss';

/**
 * @typedef {Object} SignOutButtonProps
 * @property {string} [className=''] - Class of the button, which its parent styles.
 */

/**
 * Button that ends the session of the site and of the admin, then leaves for the site. A message
 * that the parent shows below it says when the session could not end.
 *
 * @param {SignOutButtonProps} props
 * @returns {import('react').ReactElement} The button, and its message.
 */
const SignOutButton = ({ className = '' }) => {
  const { signOut, isSigningOut, error } = useSignOut();

  return (
    <>
      <button
        type="button"
        className={`sign-out-button ${className}`.trim()}
        aria-disabled={isSigningOut}
        onClick={signOut}
      >
        <LineIcon path={LINE_ICONS.signOut} />
        {isSigningOut ? SIGNING_OUT_TEXT : SIGN_OUT_TEXT}
      </button>
      {error && <p className="sign-out-button-error" role="alert">{error}</p>}
    </>
  );
};

export default SignOutButton;
