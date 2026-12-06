// Dependencies
import { useEffect } from 'react';

// Components
import SessionScreen from '../session-screen';

// Constants
import { SIGN_IN_LINK_TEXT, SIGN_IN_TEXT, SIGN_IN_TITLE } from './constants';

// Utils
import { Env } from '../../../utils';
import { buildSiteSignInAddress, leaveAdminFor } from '../../../utils/site-sign-in';

// Style
import './style.scss';

/**
 * Screen of a person who is not signed in: the admin leaves at once for the sign-in of the site,
 * which comes back to the page that they opened. The screen keeps a link to it, for a browser that
 * does not leave by itself.
 *
 * @returns {import('react').ReactElement} The screen.
 */
const SignInRedirect = () => {
  const address = buildSiteSignInAddress({ siteUrl: Env.get('frontend'), next: window.location.href });

  useEffect(() => {
    if (address) leaveAdminFor({ address, isReplacing: true });
  }, [address]);

  return (
    <SessionScreen title={SIGN_IN_TITLE} text={SIGN_IN_TEXT}>
      {address && <a className="btn bg-primary sign-in-redirect-link" href={address}>{SIGN_IN_LINK_TEXT}</a>}
    </SessionScreen>
  );
};

export default SignInRedirect;
