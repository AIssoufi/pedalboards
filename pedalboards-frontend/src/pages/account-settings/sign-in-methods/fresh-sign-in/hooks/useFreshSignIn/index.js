// Dependencies
import { useCallback, useRef, useState } from 'react';

// Services
import { AccountService } from '../../../../../../services';

// Constants
import {
  FRESH_SIGN_IN_STATUSES, MESSAGES, SIGN_IN_AGAIN_CALLBACKS
} from '../../constants';

// Utils
import { isProviderUrl, leaveForProvider } from '../../../../../../utils/provider-redirect';
import { isProviderMethod, toSendErrorMessage } from '../../utils';

/**
 * State and action of signing in again.
 *
 * @typedef {Object} FreshSignIn
 * @property {string} status - One of FRESH_SIGN_IN_STATUSES.
 * @property {string} error - Why it could not start, empty otherwise.
 * @property {() => Promise<void>} signInAgain - Starts the sign-in, unless one runs or the link
 *   went.
 */

/**
 * Signs the member in again with the method of their session, so that they can disconnect a
 * GitHub or Google account (decision P6 of the accounts design). GitHub and Google leave the site
 * for the provider; the email link goes to their address, after the Turnstile check, and the page
 * says so. Both come back to the Sign-in methods section.
 *
 * @param {Object} params
 * @param {string} params.method - One of SIGN_IN_METHODS, as `toFreshSignInMethod` gives it.
 * @param {string} [params.email] - Address of the account, where the link goes.
 * @param {string} [params.providerLabel] - Name of the provider, for its message.
 * @param {() => Promise<string | undefined>} [params.getToken] - Runs the Turnstile check.
 * @returns {FreshSignIn} The state, and the action.
 */
const useFreshSignIn = ({
  method, email = '', providerLabel = '', getToken
}) => {
  const [status, setStatus] = useState(FRESH_SIGN_IN_STATUSES.IDLE);
  const [error, setError] = useState('');
  const isRunningRef = useRef(false);

  const openProvider = useCallback(async () => {
    setStatus(FRESH_SIGN_IN_STATUSES.OPENING);
    let answer;
    try {
      answer = await AccountService.startSocialSignIn({ provider: method, ...SIGN_IN_AGAIN_CALLBACKS });
    } catch {
      answer = null;
    }
    if (!isProviderUrl(answer?.url)) {
      setStatus(FRESH_SIGN_IN_STATUSES.IDLE);
      setError(`${providerLabel} ${MESSAGES.OPEN_FAILED_END}`);
      return;
    }
    // The page stays busy while the browser leaves for the provider
    leaveForProvider(answer.url);
  }, [method, providerLabel]);

  const sendLink = useCallback(async () => {
    setStatus(FRESH_SIGN_IN_STATUSES.SENDING);
    try {
      const captchaToken = typeof getToken === 'function' ? await getToken() : undefined;
      await AccountService.sendSignInLink({ email, captchaToken, ...SIGN_IN_AGAIN_CALLBACKS });
      setStatus(FRESH_SIGN_IN_STATUSES.SENT);
    } catch (failure) {
      setStatus(FRESH_SIGN_IN_STATUSES.IDLE);
      setError(toSendErrorMessage(failure));
    }
  }, [email, getToken]);

  const signInAgain = useCallback(async () => {
    if (isRunningRef.current) return;
    isRunningRef.current = true;
    setError('');
    try {
      if (isProviderMethod(method)) await openProvider();
      else await sendLink();
    } finally {
      isRunningRef.current = false;
    }
  }, [method, openProvider, sendLink]);

  return { status, error, signInAgain };
};

export default useFreshSignIn;
