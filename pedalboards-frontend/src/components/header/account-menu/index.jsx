// Dependencies
import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router';

// Components
import MemberMenu from './member-menu';

// Redux
import { loadAccount, selectAccount, signOutAccount } from '../../../redux/account/slice';

// Constants
import { ACCOUNT_STATUS } from '../../../redux/account/constants';
import { SIGN_IN_LABEL } from './constants';

// Utils
import { buildSignInHrefFrom } from '../../../utils/sign-in-link';

// Style
import './style.scss';

/**
 * Props of {@link AccountMenu}.
 *
 * @typedef {Object} AccountMenuProps
 * @property {string|null} [adminOrigin=null] - Address of the admin, whose pages the menu opens:
 *   the admin for the owner, the author space for a member or an author; empty or null where the
 *   admin is not deployed.
 */

/**
 * Account part of the header: it reads the session once, then shows Sign in to a visitor who is
 * signed out, which goes back to the page shown once signed in, or the menu of the member signed
 * in. While the session is read, its place stays empty. After Sign out, the focus moves to the
 * Sign in link that replaces the menu. Must be rendered inside a router and the Redux store.
 *
 * @param {AccountMenuProps} props
 */
const AccountMenu = ({ adminOrigin = null }) => {
  const dispatch = useDispatch();
  const { status, member } = useSelector(selectAccount);
  const location = useLocation();
  // Set by Sign out, so that the Sign in link takes the focus that the menu had
  const shouldFocusSignInRef = useRef(false);

  useEffect(() => {
    if (status === ACCOUNT_STATUS.UNKNOWN) dispatch(loadAccount());
  }, [dispatch, status]);

  const signOut = useCallback(async () => {
    // Set before the store changes, since the link may show before the dispatch resolves
    shouldFocusSignInRef.current = true;
    const action = await dispatch(signOutAccount());
    const hasEnded = signOutAccount.fulfilled.match(action);
    if (!hasEnded) shouldFocusSignInRef.current = false;
    return hasEnded;
  }, [dispatch]);

  const focusAfterSignOut = useCallback((link) => {
    if (!link || !shouldFocusSignInRef.current) return;
    shouldFocusSignInRef.current = false;
    link.focus();
  }, []);

  if (status === ACCOUNT_STATUS.SIGNED_IN) {
    return (
      <div className="account-area">
        <MemberMenu member={member} adminOrigin={adminOrigin} onSignOut={signOut} />
      </div>
    );
  }

  return (
    <div className="account-area">
      {status === ACCOUNT_STATUS.SIGNED_OUT && (
        <Link ref={focusAfterSignOut} className="account-sign-in" to={buildSignInHrefFrom(location)}>
          {SIGN_IN_LABEL}
        </Link>
      )}
    </div>
  );
};

export default AccountMenu;
