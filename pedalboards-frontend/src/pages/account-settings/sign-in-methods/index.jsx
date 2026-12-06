// Components
import ProviderIcon from '../../../components/provider-icon';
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
import { findMethod, readLinkError, toButtonText } from './utils';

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
 * @property {string | null} [linkErrorCode] - Code of the failure of the last link, which the API
 *   gives in the address of the page.
 */

/**
 * Sign-in methods of the member: GitHub and Google, each connected or not, with the button that
 * changes it, and the sign-in link to their address, which is always on. Each button names its
 * provider for screen readers, and a failure is read out at once.
 *
 * @param {SignInMethodsProps} props
 */
const SignInMethods = ({
  email = '', methods = [], onMethodsChange, linkErrorCode
}) => {
  const {
    busy, error, message, connect, disconnect
  } = useSignInMethods({ methods, onMethodsChange, initialError: readLinkError(linkErrorCode) });

  return (
    <div className="sign-in-methods">
      <ul className="sign-in-methods-list">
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
      <p className="visually-hidden" role="status">{message}</p>
    </div>
  );
};

export default SignInMethods;
