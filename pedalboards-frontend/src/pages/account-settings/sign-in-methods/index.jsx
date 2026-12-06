// Dependencies
import { useEffect, useRef } from 'react';

// Components
import ProviderIcon from '../../../components/provider-icon';
import FreshSignIn from './fresh-sign-in';
import MethodRow from './method-row';

// Hooks
import useSignInMethods from './hooks/useSignInMethods';

// Constants
import {
  ALWAYS_ON_TEXT,
  CONNECTED_TEXT,
  EMAIL_LINK_LABEL,
  MAIL_ICON_PATH,
  MAIL_ICON_SIZE,
  MAIL_ICON_VIEW_BOX,
  NOT_CONNECTED_TEXT,
  PROVIDER_ROWS
} from './constants';

// Utils
import { findMethod, readReturnError, toButtonText } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link SignInMethods}.
 *
 * @typedef {Object} SignInMethodsProps
 * @property {string} [email=''] - Address of the member, where their sign-in links go.
 * @property {Object[]} [methods=[]] - Their GitHub and Google accounts, as the API lists them.
 * @property {(methods: Object[]) => void} [onMethodsChange] - Called with the accounts left once
 *   one is disconnected.
 * @property {string | null} [linkErrorCode] - Code of the failure of the last link, or of signing in
 *   again, which the API gives in the address of the page.
 * @property {boolean} [isSignInAgainReturn=false] - Whether the member comes back from signing in
 *   again, so that the code reads as a failure of the sign-in.
 * @property {string | null} [signInMethod=null] - How their session was opened, which signing in
 *   again starts once more.
 * @property {boolean} [hasInitialFocus=false] - Whether the list takes the focus once shown, on the
 *   way back from signing in again, so that the member can disconnect.
 */

/**
 * Sign-in methods of the member: GitHub and Google, each connected or not, with the button that
 * changes it, and the sign-in link to their address, which is always on. Each button names its
 * provider for screen readers, and a failure is read out at once. When disconnecting needs a
 * recent sign-in, "Sign in again" starts the method of the session once more.
 *
 * @param {SignInMethodsProps} props
 */
const SignInMethods = ({
  email = '', methods = [], onMethodsChange, linkErrorCode, isSignInAgainReturn = false, signInMethod = null,
  hasInitialFocus = false
}) => {
  const initialError = readReturnError({ code: linkErrorCode, isSignInAgain: isSignInAgainReturn });
  const {
    busy, error, needsFreshSignIn, message, connect, disconnect
  } = useSignInMethods({
    methods, onMethodsChange, initialError, initialNeedsFreshSignIn: isSignInAgainReturn && initialError !== ''
  });
  const listRef = useRef(null);
  // Read once: the list takes the focus when it first shows only
  const hasInitialFocusRef = useRef(hasInitialFocus);

  useEffect(() => {
    if (hasInitialFocusRef.current) listRef.current?.focus();
  }, []);

  return (
    <div className="sign-in-methods">
      <ul className="sign-in-methods-list" ref={listRef} tabIndex={-1}>
        {PROVIDER_ROWS.map(({ provider, label }) => {
          const method = findMethod({ methods, provider });
          const isLinked = method !== null;
          const buttonText = toButtonText({
            busy, provider, label, isLinked
          });
          // "Connect" alone is ambiguous in the list of buttons; "Opening GitHub…" is not
          const namesProvider = buttonText.includes(label);

          return (
            <MethodRow
              key={provider}
              icon={<ProviderIcon provider={provider} />}
              label={label}
              detail={isLinked ? CONNECTED_TEXT : NOT_CONNECTED_TEXT}
              action={(
                <button
                  type="button"
                  className="sign-in-methods-button"
                  aria-label={namesProvider ? undefined : `${buttonText} ${label}`}
                  aria-disabled={busy !== null || undefined}
                  onClick={() => (isLinked ? disconnect(method) : connect(provider))}
                >
                  {buttonText}
                </button>
              )}
            />
          );
        })}
        <MethodRow
          icon={(
            <svg
              className="sign-in-methods-mail"
              width={MAIL_ICON_SIZE}
              height={MAIL_ICON_SIZE}
              viewBox={MAIL_ICON_VIEW_BOX}
              focusable="false"
            >
              <path d={MAIL_ICON_PATH} />
            </svg>
          )}
          label={EMAIL_LINK_LABEL}
          detail={email}
          action={<span className="sign-in-methods-always">{ALWAYS_ON_TEXT}</span>}
        />
      </ul>
      <p className="sign-in-methods-error" role="alert">{error}</p>
      {needsFreshSignIn && <FreshSignIn email={email} signInMethod={signInMethod} />}
      <p className="visually-hidden" role="status">{message}</p>
    </div>
  );
};

export default SignInMethods;
