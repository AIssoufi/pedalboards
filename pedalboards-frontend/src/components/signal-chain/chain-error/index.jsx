// Constants
import { LOAD_ERROR_TEXT, RETRY_TEXT } from '../constants';

// Style
import './style.scss';

/**
 * Props of {@link ChainError}.
 *
 * @typedef {Object} ChainErrorProps
 * @property {() => void} [onRetry] - Called by the button. The parent takes the message away while
 *   it asks again, and moves the focus, which leaves with the button.
 */

/**
 * Failure of the pedals of a chain, under it: an alert that says so, and a button to ask for them
 * again. Only the sentence is the alert, so that a screen reader does not read the button with it.
 *
 * @param {ChainErrorProps} props
 */
const ChainError = ({ onRetry }) => {
  const handleRetry = () => {
    if (typeof onRetry === 'function') onRetry();
  };

  return (
    <div className="chain-error">
      <p className="chain-error-text" role="alert">{LOAD_ERROR_TEXT}</p>
      <button type="button" className="chain-error-retry" onClick={handleRetry}>{RETRY_TEXT}</button>
    </div>
  );
};

export default ChainError;
