// Components
import SessionScreen from '../session-screen';
import SignOutButton from '../sign-out-button';

// Constants
import {
  REFUSED_TEXT, REFUSED_TITLE, SITE_LINK_TEXT, SUSPENDED_TEXT, SUSPENDED_TITLE
} from './constants';

// Utils
import { Env } from '../../../utils';

// Style
import './style.scss';

/**
 * @typedef {Object} AccountRefusedProps
 * @property {boolean} [isSuspended=false] - Whether the account is suspended, rather than of a
 *   role that may not open the admin.
 */

/**
 * Screen of a person signed in with an account that may not open the admin: why, a link back to
 * the site, and the sign-out, to use another account.
 *
 * @param {AccountRefusedProps} props
 * @returns {import('react').ReactElement} The screen.
 */
const AccountRefused = ({ isSuspended = false }) => (
  <SessionScreen
    title={isSuspended ? SUSPENDED_TITLE : REFUSED_TITLE}
    text={isSuspended ? SUSPENDED_TEXT : REFUSED_TEXT}
  >
    <div className="account-refused-actions">
      <a className="btn bg-primary account-refused-site" href={Env.get('frontend') || '/'}>{SITE_LINK_TEXT}</a>
      <SignOutButton className="account-refused-sign-out" />
    </div>
  </SessionScreen>
);

export default AccountRefused;
