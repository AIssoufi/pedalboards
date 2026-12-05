// Dependencies
import { useEffect, useRef } from 'react';

// Constants
import {
  CHANGE_EMAIL_LABEL,
  MAIL_ICON_FLAP_PATH,
  MAIL_ICON_SIZE,
  MAIL_ICON_VIEW_BOX,
  RESEND_BUSY_LABEL,
  RESEND_LABEL,
  RESENT_LABEL,
  RESENT_STATUS,
  SENT_HEADING,
  SENT_TEXT_END,
  SENT_TEXT_START
} from './constants';

// Style
import './style.scss';

/**
 * Props of {@link LinkSent}.
 *
 * @typedef {Object} LinkSentProps
 * @property {string} [email=''] - Address that the link went to.
 * @property {boolean} [hasResent=false] - Whether the link went again: its button then rests.
 * @property {string|null} [error=null] - Message of a request that failed.
 * @property {boolean} [isBusy=false] - Whether a request is running.
 * @property {() => void} [onResend] - Sends the link again.
 * @property {() => void} [onChangeEmail] - Goes back to the form.
 */

/**
 * Gives the text of the button that sends the link again.
 *
 * @param {Object} params
 * @param {boolean} params.hasResent - Whether the link went again.
 * @param {boolean} params.isBusy - Whether a request is running.
 * @returns {string} The text: sent again, on its way, or the action.
 */
const pickResendLabel = ({ hasResent, isBusy }) => {
  if (hasResent) return RESENT_LABEL;
  return isBusy ? RESEND_BUSY_LABEL : RESEND_LABEL;
};

/**
 * Card of the sign-in page once a link is sent: where it went, how long it works, and the ways
 * to send it again, once, or to give another address. Its heading takes the focus, since it
 * replaces the form.
 *
 * @param {LinkSentProps} props
 */
const LinkSent = ({
  email = '', hasResent = false, error = null, isBusy = false, onResend, onChangeEmail
}) => {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const isResendResting = hasResent || isBusy;

  const handleResend = () => {
    if (!isResendResting) onResend?.();
  };

  return (
    <div className="link-sent">
      <span className="link-sent-icon">
        <svg
          width={MAIL_ICON_SIZE}
          height={MAIL_ICON_SIZE}
          viewBox={MAIL_ICON_VIEW_BOX}
          aria-hidden="true"
          focusable="false"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d={MAIL_ICON_FLAP_PATH} />
        </svg>
      </span>
      <h2 ref={headingRef} className="sign-in-card-heading" tabIndex={-1}>{SENT_HEADING}</h2>
      <p className="link-sent-text">
        {SENT_TEXT_START}
        {' '}
        <strong>{email}</strong>
        {'. '}
        {SENT_TEXT_END}
      </p>
      <button
        className="link-sent-resend"
        type="button"
        aria-disabled={isResendResting || undefined}
        onClick={handleResend}
      >
        {pickResendLabel({ hasResent, isBusy })}
      </button>
      <p className="visually-hidden" role="status">{hasResent ? RESENT_STATUS : ''}</p>
      {error && <p className="sign-in-error" role="alert">{error}</p>}
      <button className="link-sent-change" type="button" onClick={() => onChangeEmail?.()}>
        {CHANGE_EMAIL_LABEL}
      </button>
    </div>
  );
};

export default LinkSent;
