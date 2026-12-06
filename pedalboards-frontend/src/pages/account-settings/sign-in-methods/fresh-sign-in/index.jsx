// Dependencies
import { useEffect, useRef } from 'react';

// Hooks
import useFreshSignIn from './hooks/useFreshSignIn';
import useTurnstile from '../../../../hooks/useTurnstile';

// Constants
import {
  FRESH_SIGN_IN_STATUSES, SENT_TEXT_END, SENT_TEXT_START, SENT_TITLE
} from './constants';

// Utils
import { Env } from '../../../../utils';
import { isProviderMethod, toFreshSignInMethod, toSignInAgainText } from './utils';
import { toProviderLabel } from '../utils';

// Style
import './style.scss';

// Public key of the Turnstile check of the email link; no check where the build gives none
const TURNSTILE_SITE_KEY = Env.get('turnstile_site_key') ?? '';

/**
 * Props of {@link FreshSignIn}.
 *
 * @typedef {Object} FreshSignInProps
 * @property {string} [email=''] - Address of the account, where the link goes.
 * @property {string | null} [signInMethod=null] - How the session was opened, as `GET /api/me`
 *   gives it.
 */

/**
 * "Sign in again" once disconnecting needs a recent sign-in (decision P6 of the accounts design):
 * it starts the method of the session again, GitHub, Google or the email link, which comes back
 * to the Sign-in methods section with a fresh session. Once the link is sent, "Check your inbox"
 * takes the place of the button, and the focus.
 *
 * @param {FreshSignInProps} props
 */
const FreshSignIn = ({ email = '', signInMethod = null }) => {
  const method = toFreshSignInMethod(signInMethod);
  const isProvider = isProviderMethod(method);
  const providerLabel = isProvider ? toProviderLabel(method) : '';
  // The check runs for the email link only, and loads with the button
  const { containerRef, getToken } = useTurnstile({ siteKey: isProvider ? '' : TURNSTILE_SITE_KEY });
  const { status, error, signInAgain } = useFreshSignIn({
    method, email, providerLabel, getToken
  });
  const sentRef = useRef(null);
  const isSent = status === FRESH_SIGN_IN_STATUSES.SENT;
  const isOpening = status === FRESH_SIGN_IN_STATUSES.OPENING;
  const isSending = status === FRESH_SIGN_IN_STATUSES.SENDING;

  // The button leaves the page once the link is sent: its text takes the focus
  useEffect(() => {
    if (isSent) sentRef.current?.focus();
  }, [isSent]);

  return (
    <div className="fresh-sign-in">
      {isSent ? (
        <p className="fresh-sign-in-sent" ref={sentRef} tabIndex={-1}>
          <strong className="fresh-sign-in-sent-title">{SENT_TITLE}</strong>
          {' '}
          {SENT_TEXT_START}
          {' '}
          <strong>{email}</strong>
          .
          {' '}
          {SENT_TEXT_END}
        </p>
      ) : (
        <button
          type="button"
          className="fresh-sign-in-button"
          aria-disabled={isOpening || isSending || undefined}
          onClick={signInAgain}
        >
          {toSignInAgainText({ isOpening, isSending, providerLabel })}
        </button>
      )}
      <div ref={containerRef} className="fresh-sign-in-check" />
      <p className="fresh-sign-in-error" role="alert">{error}</p>
    </div>
  );
};

export default FreshSignIn;
