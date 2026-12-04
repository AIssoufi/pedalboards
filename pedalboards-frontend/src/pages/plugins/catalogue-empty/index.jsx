// Components
import NoFavourites from './no-favourites';
import NoFilterResult from './no-filter-result';
import NoSearchResult from './no-search-result';

// Constants
import { EMPTY_KINDS } from './constants';

// Utils
import {
  buildActiveFilters, hasActiveFilter, pickEmptyKind, pickSuggestedCategories
} from './utils';

/**
 * Props of {@link CatalogueEmpty}.
 *
 * @typedef {Object} CatalogueEmptyProps
 * @property {Partial<import('../../../utils/catalogue-query').CatalogueQuery>} [query] - Query of
 *   the catalogue that lists no plugin.
 * @property {Array<import('../../../redux/facets/utils').Facet>} [categories=[]] - Categories of the
 *   library, among which the state of a search suggests a few.
 * @property {(changes: Object) => void} [onQueryChange] - Called with the changes of the query of
 *   an action of the state.
 */

/**
 * State of a catalogue that lists no plugin, from what narrows it: a search without a result,
 * filters that match nothing, or the favourites only while there is none. Each one leads out of
 * itself through changes of the query. Nothing renders when nothing narrows the catalogue.
 *
 * @param {CatalogueEmptyProps} props
 */
const CatalogueEmpty = ({ query, categories = [], onQueryChange }) => {
  const kind = pickEmptyKind(query);

  if (kind === EMPTY_KINDS.SEARCH) {
    return (
      <NoSearchResult
        search={query.search}
        hasFilter={hasActiveFilter(query)}
        suggestedCategories={pickSuggestedCategories(categories)}
        onQueryChange={onQueryChange}
      />
    );
  }
  if (kind === EMPTY_KINDS.FILTERS) {
    return <NoFilterResult filters={buildActiveFilters(query)} onQueryChange={onQueryChange} />;
  }
  if (kind === EMPTY_KINDS.FAVOURITES) return <NoFavourites onQueryChange={onQueryChange} />;
  return null;
};

export default CatalogueEmpty;
