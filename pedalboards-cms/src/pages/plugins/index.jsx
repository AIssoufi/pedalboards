// Dependencies
import { Link } from 'react-router';

// Components
import { LineIcon, RequestError } from '../../components';
import EmptyList from './empty-list';
import PluginTable from './plugin-table';
import SearchField from './search-field';
import StatTiles from './stat-tiles';
import TablePagination from './table-pagination';

// Hooks
import useCatalogueStats from './hooks/useCatalogueStats';
import useListQuery from './hooks/useListQuery';
import usePluginList from './hooks/usePluginList';

// Constants
import { LINE_ICONS } from '../../components/line-icon/constants';
import { NEW_PLUGIN_PATH } from '../../utils/admin-paths/constants';
import {
  ADD_PLUGIN_TEXT, LIST_LABEL, PAGE_EYEBROW, PAGE_TITLE
} from './constants';

// Utils
import { Env } from '../../utils';
import { toCountText } from './utils';

// Style
import './style.scss';

/**
 * Page that lists the plugins of the catalogue: the tiles of its counts and of the state of the
 * API, then a card with the search, the table of a page of plugins and the pagination. The search
 * and the page live in the address, so that a reload, a link or Back shows the same list, and a
 * page past the last one gives way to the last one.
 *
 * @returns {import('react').ReactElement} The page.
 */
const Plugins = () => {
  const siteUrl = Env.get('frontend');
  const {
    text, query, page, search, clearSearch, goToPage, replacePage
  } = useListQuery();
  const {
    plugins, count, pageCount, currentPage, isLoading, hasLoaded, errorMessage, version,
    deletePlugin
  } = usePluginList({ query, page, onPastLastPage: replacePage });
  const catalogueStats = useCatalogueStats({ version });
  const hasError = errorMessage !== '';
  const isEmpty = hasLoaded && !isLoading && !hasError && plugins.length === 0;
  // The count waits for a first answer, rather than telling an empty list
  const countText = hasLoaded ? toCountText({ count, query }) : '';

  return (
    <div className="plugins-page">
      <header className="plugins-page-header">
        <div>
          <p className="plugins-page-eyebrow">{PAGE_EYEBROW}</p>
          <h1>{PAGE_TITLE}</h1>
        </div>
        <Link to={NEW_PLUGIN_PATH} className="btn bg-primary plugins-page-add">
          <LineIcon path={LINE_ICONS.plus} />
          {ADD_PLUGIN_TEXT}
        </Link>
      </header>
      <StatTiles {...catalogueStats} />
      <RequestError message={errorMessage} />
      <section className="plugin-list" aria-label={LIST_LABEL} aria-busy={isLoading}>
        <div className="plugin-list-toolbar">
          <SearchField value={text} onSearch={search} />
          <p className="plugin-list-count" role="status">{countText}</p>
        </div>
        <PluginTable plugins={plugins} siteUrl={siteUrl} onDelete={deletePlugin} />
        {isEmpty && <EmptyList query={query} onClearSearch={clearSearch} />}
        <TablePagination page={currentPage} pageCount={pageCount} onPageChange={goToPage} />
      </section>
    </div>
  );
};

export default Plugins;
