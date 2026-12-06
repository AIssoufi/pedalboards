// Dependencies
import { Link } from 'react-router';

// Components
import ApiUnreachable from '../api-unreachable';
import RequestError from '../request-error';

// Constants
import { MY_PLUGINS_PATH } from '../../utils/admin-paths/constants';
import { BACK_TEXT, LOADING_TEXT, UNREACHABLE_DESCRIPTION } from './constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';

// Style
import './style.scss';

/**
 * Props of AuthorPageStatus.
 *
 * @typedef {Object} AuthorPageStatusProps
 * @property {string} [title=''] - Heading of the page.
 * @property {boolean} [hasLoaded=false] - Whether the API answered.
 * @property {boolean} [isLoading=false] - Whether a load runs, such as a new try.
 * @property {{ message?: string, isUnreachable?: boolean, detail?: string } | null} [failure] -
 *   Why the load failed, or null.
 * @property {() => void} [onRetry] - Loads again, from the banner of an API out of reach.
 * @property {string} [missingText=''] - Why the form cannot open once the API answered, such as a
 *   plugin that is not one of the member.
 */

/**
 * Page of the author space while its form cannot show: the plugins of the member load, the API
 * failed, or what the address names is not there, with a link back to the author space.
 *
 * @param {AuthorPageStatusProps} props
 * @returns {import('react').ReactElement} The page.
 */
const AuthorPageStatus = ({
  title = '', hasLoaded = false, isLoading = false, failure = null, onRetry, missingText = ''
}) => {
  const hasFailed = failure !== null && typeof failure === 'object';
  const isMissing = hasLoaded && !hasFailed && isNonBlankText(missingText);

  return (
    <div className="author-page-status">
      <h1>{title}</h1>
      {!hasLoaded && <p className="author-page-status-loading" role="status">{LOADING_TEXT}</p>}
      {failure?.isUnreachable === true ? (
        <ApiUnreachable
          description={UNREACHABLE_DESCRIPTION}
          detail={failure.detail}
          isRetrying={isLoading}
          onRetry={onRetry}
        />
      ) : (
        <RequestError message={failure?.message ?? ''} />
      )}
      {isMissing && (
        <p className="author-page-status-missing">
          {missingText}
          {' '}
          <Link to={MY_PLUGINS_PATH}>{BACK_TEXT}</Link>
        </p>
      )}
    </div>
  );
};

export default AuthorPageStatus;
