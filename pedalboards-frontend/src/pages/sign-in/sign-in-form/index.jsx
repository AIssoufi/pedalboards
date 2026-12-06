// Dependencies
import {
  Fragment, useEffect, useId, useRef, useState
} from 'react';
import { Link } from 'react-router';

// Components
import ProviderIcon from '../../../components/provider-icon';

// Constants
import { CONTACT_EMAIL_HREF } from '../../../constants/owner';
import { PRIVACY_PATHNAME, TERMS_PATHNAME } from '../../../constants/routes';
import { LINK_REQUEST, MESSAGES } from '../constants';
import {
  CONSENT_MIDDLE,
  CONSENT_START,
  DIVIDER_TEXT,
  EMAIL_LABEL,
  EMAIL_PLACEHOLDER,
  FORM_HEADING,
  FORM_INTRO,
  MAX_EMAIL_LENGTH,
  PRIVACY_LINK_TEXT,
  PROVIDER_BUTTONS,
  SUBMIT_BUSY_LABEL,
  SUBMIT_LABEL,
  TERMS_LINK_TEXT
} from './constants';

// Utils
import { isEmailAddress } from '../utils';
import { splitContactAddress } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link SignInForm}.
 *
 * @typedef {Object} SignInFormProps
 * @property {string} [defaultEmail=''] - Address in the field at first.
 * @property {boolean} [shouldFocusEmail=false] - Whether the field takes the focus at first, as
 *   when the visitor comes back to give another address.
 * @property {string|null} [error=null] - Message of a request that failed.
 * @property {boolean} [isBusy=false] - Whether a request is running.
 * @property {string|null} [pendingRequest=null] - The request that runs, whose button says that
 *   it waits: LINK_REQUEST, or a provider.
 * @property {(provider: string) => void} [onContinueWith] - Called with the provider chosen.
 * @property {(email: string) => void} [onRequestLink] - Called with a valid address, trimmed.
 */

/**
 * Card of the sign-in page before a link is sent: GitHub, Google, or a link by email, then the
 * terms that an account accepts. It checks the address before sending it, and says how to fix
 * it.
 *
 * @param {SignInFormProps} props
 */
const SignInForm = ({
  defaultEmail = '',
  shouldFocusEmail = false,
  error = null,
  isBusy = false,
  pendingRequest = null,
  onContinueWith,
  onRequestLink
}) => {
  const [email, setEmail] = useState(defaultEmail);
  const [isEmailInvalid, setIsEmailInvalid] = useState(false);
  const emailRef = useRef(null);
  const emailErrorId = useId();

  useEffect(() => {
    if (shouldFocusEmail) emailRef.current?.focus();
  }, [shouldFocusEmail]);

  const handleEmailChange = (event) => {
    setEmail(event.target.value);
    setIsEmailInvalid(false);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!isEmailAddress(email)) {
      setIsEmailInvalid(true);
      emailRef.current?.focus();
      return;
    }
    onRequestLink?.(email.trim());
  };

  return (
    <div className="sign-in-form">
      <div>
        <h2 className="sign-in-card-heading">{FORM_HEADING}</h2>
        <p className="sign-in-card-intro">{FORM_INTRO}</p>
      </div>
      {error && (
        <p className="sign-in-error" role="alert">
          {splitContactAddress(error).map(({ text, isContactAddress, start }) => (isContactAddress
            ? <a key={start} href={CONTACT_EMAIL_HREF}>{text}</a>
            : <Fragment key={start}>{text}</Fragment>))}
        </p>
      )}
      {PROVIDER_BUTTONS.map(({ provider, label, busyLabel }) => (
        <button
          key={provider}
          className="sign-in-provider"
          type="button"
          aria-disabled={isBusy || undefined}
          onClick={() => onContinueWith?.(provider)}
        >
          <ProviderIcon provider={provider} />
          {pendingRequest === provider ? busyLabel : label}
        </button>
      ))}
      <p className="sign-in-divider">{DIVIDER_TEXT}</p>
      <form className="sign-in-email-form" noValidate onSubmit={handleSubmit}>
        <label className="sign-in-email-field">
          {EMAIL_LABEL}
          <input
            ref={emailRef}
            className="sign-in-email-input"
            type="email"
            name="email"
            autoComplete="email"
            placeholder={EMAIL_PLACEHOLDER}
            maxLength={MAX_EMAIL_LENGTH}
            value={email}
            aria-invalid={isEmailInvalid || undefined}
            aria-describedby={isEmailInvalid ? emailErrorId : undefined}
            onChange={handleEmailChange}
          />
        </label>
        {isEmailInvalid && <p id={emailErrorId} className="sign-in-field-error">{MESSAGES.INVALID_EMAIL}</p>}
        <button className="sign-in-submit" type="submit" aria-disabled={isBusy || undefined}>
          {pendingRequest === LINK_REQUEST ? SUBMIT_BUSY_LABEL : SUBMIT_LABEL}
        </button>
      </form>
      <p className="sign-in-consent">
        {CONSENT_START}
        {' '}
        <Link to={TERMS_PATHNAME}>{TERMS_LINK_TEXT}</Link>
        {' '}
        {CONSENT_MIDDLE}
        {' '}
        <Link to={PRIVACY_PATHNAME}>{PRIVACY_LINK_TEXT}</Link>
        .
      </p>
    </div>
  );
};

export default SignInForm;
