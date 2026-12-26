// Dependencies
import { Link } from 'react-router';

// Components
import LineIcon from '../line-icon';

// Constants
import { LINE_ICONS } from '../line-icon/constants';
import { DISMISS_LABEL, TOAST_ICON_SIZE } from './constants';

// Utils
import { isNonEmptyText } from '../../utils/text';

// Style
import './style.scss';

/**
 * @typedef {object} ToastProps
 * @property {string} [message=''] - What went well, such as "Changes to AutoFilter saved".
 * @property {string} [actionText=''] - Text of the link that follows up, such as "Back to the
 *   list".
 * @property {string} [actionTo=''] - Path of that link.
 * @property {boolean} [isAboveParent=false] - Whether the toast stands above the element that holds
 *   it, such as the save bar of a form, rather than at the bottom of the window. That element needs
 *   a CSS position.
 * @property {() => void} [onDismiss] - Called by the button that closes the toast.
 */

/**
 * Message at the bottom of the screen that confirms a success, with a link that follows up and
 * a button that closes it. Its live region stays in the page, empty without a message, so that
 * screen readers read each new message.
 *
 * @param {ToastProps} props - The message, its link and the callback that closes it.
 * @returns {import('react').ReactElement} The live region, with the toast when there is a message.
 */
const Toast = ({
  message = '', actionText = '', actionTo = '', isAboveParent = false, onDismiss
}) => {
  const hasMessage = isNonEmptyText(message);
  const hasAction = isNonEmptyText(actionText) && isNonEmptyText(actionTo);

  const handleDismiss = () => {
    if (typeof onDismiss === 'function') onDismiss();
  };

  return (
    <div
      className="toast-region"
      data-above-parent={isAboveParent === true || undefined}
      role="status"
    >
      {hasMessage && (
        <div className="toast">
          <span className="toast-tick">
            <LineIcon path={LINE_ICONS.check} size={TOAST_ICON_SIZE} />
          </span>
          <span className="toast-message">{message}</span>
          {hasAction && <Link to={actionTo} className="toast-action">{actionText}</Link>}
          <button
            type="button"
            className="toast-dismiss"
            aria-label={DISMISS_LABEL}
            onClick={handleDismiss}
          >
            <LineIcon path={LINE_ICONS.close} size={TOAST_ICON_SIZE} />
          </button>
        </div>
      )}
    </div>
  );
};

export default Toast;
