// Utils
import { isNonEmptyText } from '../../utils/text';

// Style
import './style.scss';

/**
 * @typedef {object} RequestErrorProps
 * @property {string} [message=''] - Message of the failed request.
 */

/**
 * Alert that shows the message of a failed request, above a list or in a form. Renders nothing
 * without a message.
 *
 * @param {RequestErrorProps} props - The message.
 * @returns {import('react').ReactElement|null} The alert, or nothing.
 */
const RequestError = ({ message = '' }) => {
  if (!isNonEmptyText(message)) return null;

  return <p className="request-error" role="alert">{message}</p>;
};

export default RequestError;
