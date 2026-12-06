// Dependencies
import { useCallback, useRef, useState } from 'react';

// Services
import { AccountService } from '../../../../services';

// Constants
import { DEFAULT_NEXT_PATH } from '../../../../utils/sign-in-link/constants';
import { LINK_REQUEST } from '../../constants';

// Utils
import { isProviderUrl, leaveForProvider } from '../../../../utils/provider-redirect';
import { buildSignInCallbacks, toRequestErrorMessage } from '../../utils';

// Check of a page without Turnstile: no token, which the API then does not ask for
const getNoToken = async () => undefined;

/**
 * State and actions of the sign-in page.
 *
 * @typedef {Object} SignIn
 * @property {string|null} sentTo - Address that the last link went to, null before one is sent.
 * @property {boolean} hasResent - Whether the link was sent again to that address.
 * @property {string|null} error - Message of the last request that failed, null without one.
 * @property {boolean} isBusy - Whether a request is running: the page ignores the others.
 * @property {string|null} pendingRequest - The request that runs: LINK_REQUEST, or the provider
 *   chosen; null without one.
 * @property {(provider: string) => Promise<void>} continueWith - Leaves for GitHub or Google.
 * @property {(email: string) => Promise<void>} requestLink - Asks for a link sent to an address.
 * @property {() => Promise<void>} resendLink - Sends the link again to the same address.
 * @property {() => void} changeEmail - Goes back to the form, to give another address.
 */

/**
 * Actions of the sign-in page: leaving for a provider, or asking for a link by email, each
 * request after a fresh Turnstile check. A request that fails leaves a message; a new one clears
 * it.
 *
 * @param {Object} [params]
 * @param {string} [params.nextPath] - Page to go back to once signed in.
 * @param {() => Promise<string|undefined>} [params.getToken] - Runs the Turnstile check, as
 *   `useTurnstile` gives it; no check without it.
 * @param {string|null} [params.initialError] - Message to show at first, such as that of a link
 *   that expired.
 * @returns {SignIn} The state and the actions.
 */
const useSignIn = ({ nextPath = DEFAULT_NEXT_PATH, getToken = getNoToken, initialError = null } = {}) => {
  const [sentTo, setSentTo] = useState(null);
  const [hasResent, setHasResent] = useState(false);
  const [error, setError] = useState(initialError);
  const [pendingRequest, setPendingRequest] = useState(null);
  // Read by the actions, which a double click could otherwise start twice before a render
  const isBusyRef = useRef(false);

  /**
   * Runs one request at a time, and keeps the message of its failure.
   *
   * @param {Object} params
   * @param {string} params.name - What the request does: LINK_REQUEST, or a provider.
   * @param {() => Promise<void>} params.send - The request.
   * @returns {Promise<boolean>} Whether it went through; false when another one was running.
   */
  const runRequest = useCallback(async ({ name, send }) => {
    if (isBusyRef.current) return false;
    isBusyRef.current = true;
    setPendingRequest(name);
    setError(null);
    try {
      await send();
      return true;
    } catch (requestError) {
      setError(toRequestErrorMessage(requestError));
      return false;
    } finally {
      isBusyRef.current = false;
      setPendingRequest(null);
    }
  }, []);

  const continueWith = useCallback(async (provider) => {
    await runRequest({
      name: provider,
      send: async () => {
        const answer = await AccountService.startSocialSignIn({ provider, ...buildSignInCallbacks(nextPath) });
        if (!isProviderUrl(answer?.url)) throw new Error('The API gave no address of the provider');
        leaveForProvider(answer.url);
      }
    });
  }, [nextPath, runRequest]);

  /**
   * Sends a link to an address, after a fresh check.
   *
   * @param {string} email - Address to send it to.
   * @returns {Promise<boolean>} Whether the API sent it.
   */
  const sendLink = useCallback(email => runRequest({
    name: LINK_REQUEST,
    send: async () => {
      const captchaToken = await getToken();
      await AccountService.sendSignInLink({ email, captchaToken, ...buildSignInCallbacks(nextPath) });
    }
  }), [getToken, nextPath, runRequest]);

  const requestLink = useCallback(async (email) => {
    const address = typeof email === 'string' ? email.trim() : '';
    if (!address) return;
    const isSent = await sendLink(address);
    if (!isSent) return;
    setSentTo(address);
    setHasResent(false);
  }, [sendLink]);

  const resendLink = useCallback(async () => {
    if (!sentTo) return;
    const isSent = await sendLink(sentTo);
    if (isSent) setHasResent(true);
  }, [sendLink, sentTo]);

  const changeEmail = useCallback(() => {
    setSentTo(null);
    setHasResent(false);
    setError(null);
  }, []);

  return {
    sentTo,
    hasResent,
    error,
    isBusy: pendingRequest !== null,
    pendingRequest,
    continueWith,
    requestLink,
    resendLink,
    changeEmail
  };
};

export default useSignIn;
