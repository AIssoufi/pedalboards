// Dependencies
import { Link } from 'react-router';

// Constants
import {
  ADD_PLUGIN_TEXT, CLEAR_SEARCH_TEXT, EMPTY_CATALOGUE_TEXTS, NO_RESULT_TEXTS
} from './constants';
import { NEW_PLUGIN_PATH } from '../../../utils/admin-paths/constants';

// Utils
import { toNoResultTitle } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} EmptyListProps
 * @property {string} [query=''] - Searched text, trimmed: with one, the search found nothing;
 *   without, the catalogue holds no plugin.
 * @property {() => void} [onClearSearch] - Called by the button that empties the search.
 */

/**
 * State of a list without plugins: a search that finds none, with a button that empties it, or a
 * catalogue that holds none. Both offer to add a plugin.
 *
 * @param {EmptyListProps} props - The search and the callback that empties it.
 * @returns {import('react').ReactElement} The state.
 */
const EmptyList = ({ query = '', onClearSearch }) => {
  const isSearch = typeof query === 'string' && query.trim() !== '';
  const texts = isSearch
    ? { ...NO_RESULT_TEXTS, title: toNoResultTitle(query) }
    : EMPTY_CATALOGUE_TEXTS;

  const handleClearSearch = () => {
    if (typeof onClearSearch === 'function') onClearSearch();
  };

  return (
    <div className="empty-list">
      <p className="empty-list-badge">{texts.badge}</p>
      <h2 className="empty-list-title">{texts.title}</h2>
      <p className="empty-list-description">{texts.description}</p>
      <div className="empty-list-actions">
        {isSearch && (
          <button type="button" className="btn" onClick={handleClearSearch}>
            {CLEAR_SEARCH_TEXT}
          </button>
        )}
        <Link to={NEW_PLUGIN_PATH} className="btn bg-primary">{ADD_PLUGIN_TEXT}</Link>
      </div>
    </div>
  );
};

export default EmptyList;
