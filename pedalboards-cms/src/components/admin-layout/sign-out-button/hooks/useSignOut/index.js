// Dependencies
import { useState } from 'react';

// Services
import { MemberService } from '../../../../../services';

// Constants
import { SIGN_OUT_ERROR } from '../../constants';

// Utils
import { Env } from '../../../../../utils';
import { leaveAdminFor } from '../../../../../utils/site-sign-in';

/**
 * @typedef {Object} SignOutState
 * @property {() => Promise<void>} signOut - Ends the session, then leaves for the site.
 * @property {boolean} isSigningOut - Whether the session is ending.
 * @property {string} error - Message when it could not end, empty otherwise.
 */

/**
 * Ends the session, which the site and the admin share, then leaves for the site. When the API
 * cannot end it, the person stays, with a message: leaving would let them believe that they are
 * signed out.
 *
 * @returns {SignOutState} The function and its state.
 */
const useSignOut = () => {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState('');

  const signOut = async () => {
    if (isSigningOut) return;

    setIsSigningOut(true);
    setError('');
    try {
      await MemberService.signOut();
      leaveAdminFor({ address: Env.get('frontend') || '/' });
    } catch {
      setError(SIGN_OUT_ERROR);
      setIsSigningOut(false);
    }
  };

  return { signOut, isSigningOut, error };
};

export default useSignOut;
