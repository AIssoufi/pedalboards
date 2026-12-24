// Constants
import { RETRY_TEXT } from './constants';

// Style
import './style.scss';

/**
 * Props of {@link LoadError}.
 *
 * @typedef {Object} LoadErrorProps
 * @property {string} [text=''] - Sentence that says what failed to load, and what to do about it.
 * @property {() => void} [onRetry] - Called by the button. The parent takes the message away while
 *   it asks again, and moves the focus, which leaves with the button.
 */

/**
 * Failure of a part of a page: an alert that says so, and a button to ask for it again. Only the
 * sentence is the alert, so that a screen reader does not read the button with it. The margin, the
 * color and the size of the sentence are those of the element around it.
 *
 * @param {LoadErrorProps} props
 * @example
 * <LoadError text="Could not load the rack." onRetry={retry} />
 */
const LoadError = ({ text = '', onRetry }) => {
  const handleRetry = () => {
    if (typeof onRetry === 'function') onRetry();
  };

  return (
    <div className="load-error">
      <p className="load-error-text" role="alert">{text}</p>
      <button type="button" className="load-error-retry" onClick={handleRetry}>{RETRY_TEXT}</button>
    </div>
  );
};

export default LoadError;
