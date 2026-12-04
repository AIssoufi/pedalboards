// Dependencies
import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router';

// Components
import {
  Search, Pagination, PluginGrid
} from '../../components';

// Redux
import { loadPlugins, selectPluginsPage } from '../../redux/plugins/slice';

// Constants
import { PLUGINS_PATHNAME } from '../../constants/routes';
import {
  HERO_EYEBROW,
  HERO_INTRO,
  HERO_TITLE_LINES,
  LIST_LABEL,
  LOAD_ERROR_TEXT,
  PAGE_NAME,
  PAGE_SIZE
} from './constants';

// Utils
import { buildCanonicalUrl } from '../../utils/canonical-url';
import {
  buildLastPageSearch,
  buildPluginsSearch,
  createPluginFilters,
  getSearchFilter,
  isValidPage,
  parsePluginsSearch
} from '../../utils/plugin-filter';
import { buildPageTitle } from '../../utils/page-title';
import { buildResultsStatus } from './utils';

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
 * Catalogue of the plugins: a hero with the search bar, the grid of plugin cards and the numbered
 * pages below it. Its URL holds the filter and the page (`?brand=MDA&page=2`): a search or a page
 * change changes the URL, and the page fetches the plugins of each new URL. A page past the last
 * one, such as `?page=999`, is replaced in the history by the last page of the results. It renders
 * inside a router, since it reads and writes its query string with useSearchParams, and inside the
 * Redux store, which loads the plugins. Placeholder cards fill the grid while a page loads, and a
 * failed request shows an error message in its place. Coming back to the URL of the list in the
 * store shows it at once, and reloads it behind the scenes, so that the browser restores the
 * scroll position. A page change moves the focus to the top of the list. A visually hidden status
 * region reads the waiting, then the results, to a screen reader, which skips the placeholder
 * cards: it stays in the page, since a region added with its text may never be announced, while
 * the placeholders or the error message replace the grid.
 */
const PluginsPage = () => {
  const dispatch = useDispatch();
  const listRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.toString();
  const {
    plugins, pageCount, pluginCount, isLoading, hasFailed
  } = useSelector(rootState => selectPluginsPage({ rootState, search }));
  const { filters, page: currentPage } = parsePluginsSearch(search);
  const searchFilter = getSearchFilter(filters);

  // filters and currentPage are derived from search, so search alone tells when they change
  useEffect(() => {
    let isCurrentSearch = true;
    const request = dispatch(loadPlugins({
      filters, page: currentPage, pageSize: PAGE_SIZE, search
    }));

    // The count of this answer, not the one of the store, which a new search leaves stale
    request.unwrap().then(({ pageCount: answerPageCount }) => {
      const lastPageSearch = buildLastPageSearch({
        filters, page: currentPage, pageCount: answerPageCount
      });
      const shouldGoToLastPage = isCurrentSearch && lastPageSearch !== null;

      // Replaced, so that going back skips the page that does not exist
      if (shouldGoToLastPage) setSearchParams(lastPageSearch, { replace: true });
    }, ignoreFailure);

    // A new search, or leaving the page, drops the answer of this one
    return () => {
      isCurrentSearch = false;
      request.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- search tells when filters change
  }, [search, dispatch]);

  const showSearch = (nextSearch) => {
    const isNewSearch = new URLSearchParams(nextSearch).toString() !== search;

    if (isNewSearch) setSearchParams(nextSearch);
  };

  const handleSearchSubmit = (formData) => {
    const searchFilters = createPluginFilters({
      field: formData.get('label'),
      value: formData.get('value')
    });

    showSearch(buildPluginsSearch({ filters: searchFilters }));
  };

  // The pagination sits below the list, so a page change moves the focus to the top of the list,
  // which stays in the page while the placeholder cards replace its grid
  const setCurrentPageHandler = (pageNumber) => {
    if (!isValidPage({ page: pageNumber, pageCount })) return;

    showSearch(buildPluginsSearch({ filters, page: pageNumber }));
    listRef.current?.focus();
  };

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
          value={searchFilter.value}
          field={searchFilter.field}
          onSubmit={handleSearchSubmit}
        />
      </section>
      <p className="visually-hidden" role="status">
        {buildResultsStatus({ pluginCount, isLoading, hasFailed })}
      </p>
      <section
        ref={listRef}
        className="plugins-list"
        aria-label={LIST_LABEL}
        tabIndex={-1}
      >
        {hasFailed
          ? <p className="plugins-list-message" role="alert">{LOAD_ERROR_TEXT}</p>
          : <PluginGrid isLoading={isLoading} plugins={plugins} placeholderCount={PAGE_SIZE} />}
      </section>
      <Pagination
        currentPage={currentPage}
        elementCount={pageCount}
        onCurrentPageChange={setCurrentPageHandler}
      />
    </div>
  );
};

export default PluginsPage;
