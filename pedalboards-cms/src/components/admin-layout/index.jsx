// Dependencies
import { Outlet } from 'react-router';

// Components
import AccountRefused from './account-refused';
import ApiUnreachable from '../api-unreachable';
import SessionScreen from './session-screen';
import SignInRedirect from './sign-in-redirect';
import Sidebar from './sidebar';

// Hooks
import useSignedInMember from './hooks/useSignedInMember';

// Constants
import { CHECKING_TEXT, SESSION_STATUS, UNREACHABLE_DESCRIPTION } from './constants';

// Utils
import { canOpenAdmin } from './utils';

// Style
import './style.scss';

/**
 * Frame of every page of the admin. It first asks the API who is signed in, with the session that
 * the site opened (decision 0017): a person signed out leaves for the sign-in of the site, an
 * account that may not open the admin gets a screen that says why, and the owner gets the side bar
 * beside the page of the route.
 *
 * @returns {import('react').ReactElement} The frame, or the screen of the session.
 */
const AdminLayout = () => {
  const {
    status, member, detail, retry
  } = useSignedInMember();

  if (status === SESSION_STATUS.CHECKING) return <SessionScreen text={CHECKING_TEXT} isBusy />;
  if (status === SESSION_STATUS.SIGNED_OUT) return <SignInRedirect />;
  if (status === SESSION_STATUS.SUSPENDED) return <AccountRefused isSuspended />;
  if (status === SESSION_STATUS.UNREACHABLE) {
    return (
      <SessionScreen>
        <ApiUnreachable description={UNREACHABLE_DESCRIPTION} detail={detail} onRetry={retry} />
      </SessionScreen>
    );
  }
  if (!canOpenAdmin(member)) return <AccountRefused />;

  return (
    <div className="admin-layout">
      <Sidebar member={member} />
      <main className="admin-main">
        <Outlet context={{ member }} />
      </main>
    </div>
  );
};

export default AdminLayout;
