// Dependencies
import { useCallback, useRef, useState } from 'react';

// Services
import { AccountService } from '../../../../../services';

// Constants
import { ACCOUNT_SETTINGS_PATHNAME } from '../../../../../constants/routes';
import { ACTIONS, DISCONNECTED_TEXT_END, MESSAGES } from '../../constants';

// Utils
import { isProviderUrl, leaveForProvider } from '../../../../../utils/provider-redirect';
import { isStaleSessionError, toDisconnectErrorMessage, toProviderLabel } from '../../utils';

/**
 * State and actions of the sign-in methods.
 *
 * @typedef {Object} SignInMethodsState
 * @property {{ provider: string, action: string } | null} busy - Action that runs, if any.
 * @property {string} error - Why the last action failed, empty otherwise.
 * @property {boolean} needsFreshSignIn - Whether disconnecting failed as the session is too old,
 *   so that the member must sign in again first.
 * @property {string} message - What the last action did, read out.
 * @property {(provider: string) => Promise<void>} connect - Leaves for the provider to link its
 *   account.
 * @property {(method: { id: string, providerId: string }) => Promise<void>} disconnect - Unlinks
 *   an account.
 */

/**
 * Links and unlinks the GitHub and Google accounts of the member, one action at a time. Linking
 * leaves the site for the provider, which sends the member back to the settings.
 *
 * @param {Object} params
 * @param {Object[]} params.methods - Their accounts, as the API lists them.
 * @param {(methods: Object[]) => void} [params.onMethodsChange] - Called with the accounts left
 *   once one is unlinked.
 * @param {string} [params.initialError] - Why the last link failed, from the address of the page.
 * @param {boolean} [params.initialNeedsFreshSignIn] - Whether signing in again failed on the way
 *   back, so that its button shows again.
 * @returns {SignInMethodsState} The state of the actions, and the actions.
 */
const useSignInMethods = ({
  methods, onMethodsChange, initialError = '', initialNeedsFreshSignIn = false
}) => {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(initialError);
  const [needsFreshSignIn, setNeedsFreshSignIn] = useState(initialNeedsFreshSignIn);
  const [message, setMessage] = useState('');
  const isBusyRef = useRef(false);

  /**
   * Runs an action, unless another one runs.
   *
   * @param {Object} params
   * @param {string} params.provider - Provider of the row.
   * @param {string} params.action - One of ACTIONS.
   * @param {() => Promise<void>} params.run - The action, which throws the message of its failure,
   *   marked `isStaleSession` when the member must sign in again first.
   */
  const runAction = useCallback(async ({ provider, action, run }) => {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setBusy({ provider, action });
    setError('');
    setNeedsFreshSignIn(false);
    setMessage('');
    try {
      await run();
    } catch (failure) {
      setError(failure.message);
      setNeedsFreshSignIn(failure.isStaleSession === true);
    } finally {
      isBusyRef.current = false;
      setBusy(null);
    }
  }, []);

  const connect = useCallback(provider => runAction({
    provider,
    action: ACTIONS.CONNECT,
    run: async () => {
      let answer;
      try {
        answer = await AccountService.linkSignInMethod({
          provider, callbackURL: ACCOUNT_SETTINGS_PATHNAME, errorCallbackURL: ACCOUNT_SETTINGS_PATHNAME
        });
      } catch {
        answer = null;
      }
      if (!isProviderUrl(answer?.url)) throw new Error(`${toProviderLabel(provider)} ${MESSAGES.CONNECT_FAILED_END}`);
      leaveForProvider(answer.url);
    }
  }), [runAction]);

  const disconnect = useCallback(method => runAction({
    provider: method?.providerId,
    action: ACTIONS.DISCONNECT,
    run: async () => {
      try {
        await AccountService.unlinkSignInMethod(method?.id);
      } catch (failure) {
        throw Object.assign(new Error(toDisconnectErrorMessage(failure)), { isStaleSession: isStaleSessionError(failure) });
      }
      const others = Array.isArray(methods) ? methods.filter(item => item?.id !== method?.id) : [];
      if (typeof onMethodsChange === 'function') onMethodsChange(others);
      setMessage(`${toProviderLabel(method?.providerId)} ${DISCONNECTED_TEXT_END}`);
    }
  }), [methods, onMethodsChange, runAction]);

  return {
    busy, error, needsFreshSignIn, message, connect, disconnect
  };
};

export default useSignInMethods;
