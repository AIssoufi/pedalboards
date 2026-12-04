// Components
import EmptySlotArt from '../empty-slot-art';
import StatePanel from '../../state-panel';

// Constants
import {
  BROWSE_TEXT, CLEAR_SEARCH_TEXT, NO_RESULT_BADGE, SEARCH_ICON_PATHS
} from '../constants';

// Utils
import { buildSearchHelpText, buildSearchTitle, listOtherSearchFields } from '../utils';

// Style
import './style.scss';

// Each change ignored without a handler
const ignoreChange = () => {};

/**
 * Props of {@link NoSearchResult}.
 *
 * @typedef {Object} NoSearchResultProps
 * @property {import('../../../../utils/catalogue-query').CatalogueSearch} [search] - Search that
 *   found nothing.
 * @property {boolean} [hasFilter=false] - Whether a filter narrows the search too, which the help
 *   then says.
 * @property {string[]} [suggestedCategories=[]] - Categories to browse instead.
 * @property {(changes: Object) => void} [onQueryChange] - Called with the changes of the query of
 *   an action: another field, no search, or a category instead.
 */

/**
 * State of a search that found no plugin: it names the text and its field, offers to search the
 * text in the two other fields or to clear the search, then suggests a few categories to browse.
 *
 * @param {NoSearchResultProps} props
 */
const NoSearchResult = ({
  search, hasFilter = false, suggestedCategories = [], onQueryChange = ignoreChange
}) => {
  const categories = Array.isArray(suggestedCategories) ? suggestedCategories : [];

  return (
    <StatePanel
      art={<EmptySlotArt iconPaths={SEARCH_ICON_PATHS} />}
      badge={NO_RESULT_BADGE}
      title={buildSearchTitle(search)}
      text={buildSearchHelpText({ hasFilter })}
    >
      <div className="no-search-result-actions">
        {listOtherSearchFields(search).map(({ field, text }) => (
          <button
            key={field}
            className="no-search-result-field"
            type="button"
            onClick={() => onQueryChange({ search: { ...search, field } })}
          >
            {text}
          </button>
        ))}
        <button className="no-search-result-clear" type="button" onClick={() => onQueryChange({ search: null })}>
          {CLEAR_SEARCH_TEXT}
        </button>
      </div>
      {categories.length > 0 && (
        <div className="no-search-result-browse">
          <span>{BROWSE_TEXT}</span>
          {categories.map(category => (
            <button
              key={category}
              className="no-search-result-category"
              type="button"
              onClick={() => onQueryChange({ search: null, category })}
            >
              {category}
            </button>
          ))}
        </div>
      )}
    </StatePanel>
  );
};

export default NoSearchResult;
