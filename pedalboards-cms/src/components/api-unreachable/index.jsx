// Components
import LineIcon from '../line-icon';

// Constants
import { LINE_ICONS } from '../line-icon/constants';
import {
  DEFAULT_DESCRIPTION, RETRY_TEXT, RETRYING_TEXT, UNREACHABLE_TITLE, WARNING_ICON_SIZE
} from './constants';

// Utils
import { isNonEmptyText } from '../../utils/text';

// Style
import './style.scss';

/**
 * @typedef {object} ApiUnreachableProps
 * @property {string} [description] - What could not happen, such as "The list could not load and
 *   changes cannot be saved.".
 * @property {string} [detail=''] - The failed request, such as "GET /api/plugins failed, status
 *   503", shown in mono after the description.
 * @property {boolean} [isRetrying=false] - Whether the request runs again: the button keeps the
 *   focus and ignores clicks until it ends.
 * @property {() => void} [onRetry] - Called by "Try again".
 */

/**
 * Red banner, read at once by screen readers, that says the API gave no answer: what could not
 * happen, the request that failed and a button that sends it again.
 *
 * @param {ApiUnreachableProps} props
 * @returns {import('react').ReactElement} The banner.
 */
const ApiUnreachable = ({
  description = DEFAULT_DESCRIPTION, detail = '', isRetrying = false, onRetry
}) => {
  const handleRetry = () => {
    if (isRetrying === true) return;
    if (typeof onRetry === 'function') onRetry();
  };

  return (
    <div className="api-unreachable" role="alert">
      <LineIcon path={LINE_ICONS.warning} size={WARNING_ICON_SIZE} />
      <div className="api-unreachable-text">
        <p className="api-unreachable-title">{UNREACHABLE_TITLE}</p>
        <p className="api-unreachable-description">
          {description}
          {isNonEmptyText(detail) && (
            <>
              {' '}
              <code className="api-unreachable-detail">{detail}</code>
            </>
          )}
        </p>
      </div>
      <button
        type="button"
        className="btn bg-primary api-unreachable-retry"
        aria-disabled={isRetrying === true}
        onClick={handleRetry}
      >
        {isRetrying === true ? RETRYING_TEXT : RETRY_TEXT}
      </button>
    </div>
  );
};

export default ApiUnreachable;
