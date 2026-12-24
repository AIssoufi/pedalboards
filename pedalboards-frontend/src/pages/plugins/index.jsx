// Dependencies
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router';

// Components
import {
  CompareTray, Search, Pagination, PluginGrid
} from '../../components';
import CatalogueEmpty from './catalogue-empty';
import CatalogueError from './catalogue-error';
import CatalogueFilters from './catalogue-filters';
import CatalogueToolbar from './catalogue-toolbar';
import FiltersSheet from './filters-sheet';

// Hooks
import useLiveRegionText from '../../hooks/useLiveRegionText';
import useMediaQuery from '../../hooks/useMediaQuery';

// Redux
import {
  clearCompare, selectComparedIds, selectCompareItems, toggleCompare
} from '../../redux/compare/slice';
import { selectBoardPedalIds, toggleBoardPedal } from '../../redux/board/slice';
import { loadFacets, selectFacets } from '../../redux/facets/slice';
import { selectFavouriteIds, toggleFavourite } from '../../redux/favourites/slice';
import { loadPlugins, selectPluginsPage } from '../../redux/plugins/slice';

// Constants
import { SEARCH_FIELD_FIELD, SEARCH_VALUE_FIELD } from '../../components/search/constants';
import { EMPTY_CATALOGUE_TEXT } from '../../constants/catalogue';
import { PLUGINS_PATHNAME } from '../../constants/routes';
import { FIRST_PAGE } from '../../utils/page/constants';
import {
  FILTERS_REGION_LABEL,
  HERO_EYEBROW,
  HERO_INTRO,
  HERO_TITLE_LINES,
  LIST_LABEL,
  NARROW_LAYOUT_QUERY,
  PAGE_NAME,
  PAGE_SIZE,
  SHEET_FILTERS_HEADING_LEVEL,
  UNKNOWN_SYSTEMS_NOTE
} from './constants';

// Utils
import { buildCanonicalUrl } from '../../utils/canonical-url';
import {
  buildCatalogueSearch,
  buildLastPageSearch,
  createCatalogueSearch,
  isNarrowedQuery,
  isValidPage,
  parseCatalogueSearch
} from '../../utils/catalogue-query';
import { buildPageTitle } from '../../utils/page-title';
import { buildEmptyStatus, pickEmptyKind } from './catalogue-empty/utils';
import { buildShowResultsText } from './filters-sheet/utils';
import { buildListKey, buildResultsStatus, countActiveFilters } from './utils';

// Style
import './style.scss';

// Title of the tab
const PAGE_TITLE = buildPageTitle(PAGE_NAME);
// Address of the page for search engines, the same for every filter and page of the list
const CANONICAL_URL = buildCanonicalUrl(PLUGINS_PATHNAME);
const [HERO_TITLE_FIRST_LINE, HERO_TITLE_SECOND_LINE] = HERO_TITLE_LINES;

// A failed or dropped request already shows its state through the store
const ignoreFailure = () => {};

/**
 * Catalogue of the plugins: a hero with the search bar, the filters in a column, the count line
 * with the sort, the grid of plugin cards and the numbered pages below it. On a phone, a button
 * opens the filters in a sheet. Its URL holds the search, the filters, the sort and the page
 * (`?q=Gx&system=windows&category=Delay&brand=MDA&sort=brand&page=2`): each of them changes the URL,
 * a new search, filter or sort showing its first page, and the page fetches the plugins of each new
 * URL. While a system is picked, a note under the count says that the plugins whose systems are not
 * known are left out.
 * The "Favourites only" switch adds `favourites=only` to it: the favourites stay in the browser, so
 * the page fetches their list again whenever they change. Each card keeps its plugin among the
 * favourites and in the compare selection, which a tray below the list names, empties and opens
 * side by side. A page past the last one, such as `?page=999`, is replaced in the history by the
 * last page of the results. It renders inside a router, since it reads and writes its query string
 * with useSearchParams, and inside the Redux store, which loads the plugins and the brands and
 * categories of the filters. Placeholder cards fill the grid while a page loads. A search or
 * filters without a result, or the favourites only while there is none, show a panel in its place
 * whose actions change the query, and a catalogue without any plugin says so; a failed request
 * shows an alert, without the pagination, whose "Try again" repeats it. Coming back to the URL of
 * the list in the store shows it at once, and reloads it behind the scenes, so that the browser
 * restores the scroll position. A page change, or an action of a panel, moves the focus to the top
 * of the list. A visually hidden status region reads the waiting, then the results or the empty
 * state, to a screen reader, which skips the placeholder cards. Since a region added with its text
 * may never be announced, it enters the page empty, takes its first text once settled, and stays
 * while the placeholders or the panels replace the grid.
 */
const PluginsPage = () => {
  const dispatch = useDispatch();
  const listRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.toString();
  const query = parseCatalogueSearch(search);
  const favouriteIds = useSelector(selectFavouriteIds);
  const comparedIds = useSelector(selectComparedIds);
  const boardIds = useSelector(selectBoardPedalIds);
  const compareItems = useSelector(selectCompareItems);
  // The list of the favourites only changes with them, under the same URL
  const listKey = buildListKey({ search, query, favouriteIds });
  const {
    plugins, pageCount, pluginCount, isLoading, hasFailed, errorStatus
  } = useSelector(rootState => selectPluginsPage({ rootState, search: listKey }));
  const facets = useSelector(selectFacets);
  const isNarrowLayout = useMediaQuery(NARROW_LAYOUT_QUERY);
  const isNarrowed = isNarrowedQuery(query);
  const isCountKnown = !isLoading && !hasFailed;
  const hasSystemNote = query.system !== null && !hasFailed;
  // Each "Try again" asks for the same list once more
  const [attempt, setAttempt] = useState(0);
  // A list without a result shows the panel of what narrows it. When nothing does, the catalogue
  // itself is empty, unlike on a page past the last one, whose count is not 0
  const emptyKind = pickEmptyKind(query);
  const hasNoResult = isCountKnown && pluginCount === 0;
  const hasEmptyState = hasNoResult && emptyKind !== null;
  const isCatalogueEmpty = hasNoResult && emptyKind === null;
  // The pages of the last answer do not belong to a failed request
  const shownPageCount = hasFailed ? 0 : pageCount;
  // The region enters the page empty, then reads the waiting of the first list or its results
  const statusText = useLiveRegionText({
    text: buildResultsStatus({
      pluginCount, isLoading, hasFailed, emptyText: buildEmptyStatus(query)
    })
  });

  // The brands and the categories change only with the data of the API: the store loads them once
  useEffect(() => {
    dispatch(loadFacets());
  }, [dispatch]);

  // query is derived from search, and the key from both and the favourites, so the key alone tells
  // when the list changes; a new attempt asks for the same list again
  useEffect(() => {
    let isCurrentSearch = true;
    const request = dispatch(loadPlugins({ query: { ...query, favouriteIds }, pageSize: PAGE_SIZE, search: listKey }));

    // The count of this answer, not the one of the store, which a new search leaves stale
    request.unwrap().then(({ pageCount: answerPageCount }) => {
      const lastPageSearch = buildLastPageSearch({ query, pageCount: answerPageCount });
      const shouldGoToLastPage = isCurrentSearch && lastPageSearch !== null;

      // Replaced, so that going back skips the page that does not exist
      if (shouldGoToLastPage) setSearchParams(lastPageSearch, { replace: true });
    }, ignoreFailure);

    // A new search, or leaving the page, drops the answer of this one
    return () => {
      isCurrentSearch = false;
      request.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key tells when the list changes
  }, [listKey, attempt, dispatch]);

  const showSearch = (nextSearch) => {
    const isNewSearch = new URLSearchParams(nextSearch).toString() !== search;

    if (isNewSearch) setSearchParams(nextSearch);
  };

  // A new search, filter or sort shows the first page of its plugins
  const showQuery = (changes) => {
    showSearch(buildCatalogueSearch({ ...query, ...changes, page: FIRST_PAGE }));
  };

  const handleSearchSubmit = (formData) => {
    showQuery({
      search: createCatalogueSearch({
        field: formData.get(SEARCH_FIELD_FIELD),
        text: formData.get(SEARCH_VALUE_FIELD)
      })
    });
  };

  // The pagination sits below the list, so a page change moves the focus to the top of the list,
  // which stays in the page while the placeholder cards replace its grid
  const setCurrentPageHandler = (pageNumber) => {
    if (!isValidPage({ page: pageNumber, pageCount })) return;

    showSearch(buildCatalogueSearch({ ...query, page: pageNumber }));
    listRef.current?.focus();
  };

  // The placeholder cards replace the panel whose button was pressed, so the focus moves to the
  // top of the list, as after a page change
  const changeQueryFromPanel = (changes) => {
    showQuery(changes);
    listRef.current?.focus();
  };

  const retryLoading = () => {
    setAttempt(count => count + 1);
    listRef.current?.focus();
  };

  const renderList = () => {
    if (hasFailed) return <CatalogueError page={query.page} status={errorStatus} onRetry={retryLoading} />;
    if (hasEmptyState) {
      return <CatalogueEmpty query={query} categories={facets.categories} onQueryChange={changeQueryFromPanel} />;
    }

    return (
      <PluginGrid
        isLoading={isLoading}
        plugins={plugins}
        placeholderCount={PAGE_SIZE}
        emptyText={isCatalogueEmpty ? EMPTY_CATALOGUE_TEXT : undefined}
        favouriteIds={favouriteIds}
        onFavouriteToggle={id => dispatch(toggleFavourite(id))}
        comparedIds={comparedIds}
        onCompareToggle={item => dispatch(toggleCompare(item))}
        boardIds={boardIds}
        onBoardToggle={id => dispatch(toggleBoardPedal(id))}
      />
    );
  };

  const filters = (
    <CatalogueFilters
      categories={facets.categories}
      brands={facets.brands}
      hasFailed={facets.hasFailed}
      onRetry={() => dispatch(loadFacets())}
      selectedSystem={query.system}
      selectedCategory={query.category}
      selectedBrands={query.brands}
      onSystemChange={system => showQuery({ system })}
      onCategoryChange={category => showQuery({ category })}
      onBrandsChange={brands => showQuery({ brands })}
      isFavouritesOnly={query.favouritesOnly}
      onFavouritesOnlyChange={favouritesOnly => showQuery({ favouritesOnly })}
      headingLevel={isNarrowLayout ? SHEET_FILTERS_HEADING_LEVEL : undefined}
    />
  );

  return (
    <div className="plugins-page">
      <title>{PAGE_TITLE}</title>
      <link rel="canonical" href={CANONICAL_URL} />
      <section className="plugins-hero">
        <div className="plugins-hero-text">
          <p className="plugins-hero-eyebrow">{HERO_EYEBROW}</p>
          {/* The space keeps the two lines apart for screen readers, which skip the line break */}
          <h1 tabIndex={-1}>
            {HERO_TITLE_FIRST_LINE}
            {' '}
            <br />
            {HERO_TITLE_SECOND_LINE}
          </h1>
          <p className="plugins-hero-intro">{HERO_INTRO}</p>
        </div>
        <Search
          value={query.search?.text}
          field={query.search?.field}
          onSubmit={handleSearchSubmit}
        />
      </section>
      <p className="visually-hidden" role="status">{statusText}</p>
      <div className="catalogue">
        {!isNarrowLayout && (
          <aside className="catalogue-filters-column" aria-label={FILTERS_REGION_LABEL}>{filters}</aside>
        )}
        <div className="catalogue-results">
          <CatalogueToolbar
            pluginCount={pluginCount}
            page={query.page}
            pageCount={pageCount}
            isNarrowed={isNarrowed}
            isCountShown={isCountKnown}
            note={hasSystemNote ? UNKNOWN_SYSTEMS_NOTE : null}
            order={query.order}
            onOrderChange={order => showQuery({ order })}
          >
            {isNarrowLayout && (
              <FiltersSheet
                activeCount={countActiveFilters(query)}
                showResultsText={buildShowResultsText({ pluginCount, isNarrowed, isCountKnown })}
              >
                {filters}
              </FiltersSheet>
            )}
          </CatalogueToolbar>
          <section
            ref={listRef}
            className="plugins-list"
            aria-label={LIST_LABEL}
            tabIndex={-1}
          >
            {renderList()}
          </section>
          <Pagination
            currentPage={query.page}
            elementCount={shownPageCount}
            onCurrentPageChange={setCurrentPageHandler}
          />
          <CompareTray items={compareItems} onClear={() => dispatch(clearCompare())} />
        </div>
      </div>
    </div>
  );
};

export default PluginsPage;
