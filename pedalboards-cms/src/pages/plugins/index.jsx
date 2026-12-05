// Dependencies
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

// Components
import {
  DeletePluginDialog, LineIcon, RequestError, Toast
} from '../../components';
import EmptyList from './empty-list';
import PluginTable from './plugin-table';
import SearchField from './search-field';
import StatTiles from './stat-tiles';
import TablePagination from './table-pagination';

// Hooks
import useSavedMessage from '../../hooks/useSavedMessage';
import useCatalogueStats from './hooks/useCatalogueStats';
import useListQuery from './hooks/useListQuery';
import usePluginList from './hooks/usePluginList';

// Constants
import { LINE_ICONS } from '../../components/line-icon/constants';
import { NEW_PLUGIN_PATH } from '../../utils/admin-paths/constants';
import {
  ADD_PLUGIN_TEXT, LIST_LABEL, PAGE_EYEBROW, PAGE_TITLE, SEARCH_INPUT_SELECTOR
} from './constants';

// Utils
import { toDeletedMessage } from '../../components/delete-plugin-dialog/utils';
import { Env } from '../../utils';
import { toCountText } from './utils';

// Style
import './style.scss';

/**
 * Page that lists the plugins of the catalogue: the tiles of its counts and of the state of the
 * API, then a card with the search, the table of a page of plugins and the pagination. The search
 * and the page live in the address, so that a reload, a link or Back shows the same list, and a
 * page past the last one gives way to the last one. The delete button of a row asks first; once
 * the plugin is deleted, the list and the counts load again, a toast says so and the search takes
 * the focus, since the row leaves. A delete made from the form shows its toast here too.
 *
 * @returns {import('react').ReactElement} The page.
 */
const Plugins = () => {
  const siteUrl = Env.get('frontend');
  const listRef = useRef(null);
  const [pluginToDelete, setPluginToDelete] = useState(null);
  const [deleteCount, setDeleteCount] = useState(0);
  const [toastMessage, setToastMessage] = useSavedMessage();
  const {
    text, query, page, search, clearSearch, goToPage, replacePage
  } = useListQuery();
  const {
    plugins, count, pageCount, currentPage, isLoading, hasLoaded, errorMessage, version, reload
  } = usePluginList({ query, page, onPastLastPage: replacePage });
  const catalogueStats = useCatalogueStats({ version });
  const hasError = errorMessage !== '';
  const isEmpty = hasLoaded && !isLoading && !hasError && plugins.length === 0;
  // The count waits for a first answer, rather than telling an empty list
  const countText = hasLoaded ? toCountText({ count, query }) : '';

  // Runs after the dialog gave the focus back to the delete button of the row that leaves
  useEffect(() => {
    if (deleteCount === 0) return;

    listRef.current?.querySelector(SEARCH_INPUT_SELECTOR)?.focus();
  }, [deleteCount]);

  const handleDeleted = plugin => {
    setPluginToDelete(null);
    setToastMessage(toDeletedMessage(plugin));
    setDeleteCount(currentCount => currentCount + 1);
    reload();
  };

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
      <section
        ref={listRef}
        className="plugin-list"
        aria-label={LIST_LABEL}
        aria-busy={isLoading}
      >
        <div className="plugin-list-toolbar">
          <SearchField value={text} onSearch={search} />
          <p className="plugin-list-count" role="status">{countText}</p>
        </div>
        <PluginTable plugins={plugins} siteUrl={siteUrl} onDelete={setPluginToDelete} />
        {isEmpty && <EmptyList query={query} onClearSearch={clearSearch} />}
        <TablePagination page={currentPage} pageCount={pageCount} onPageChange={goToPage} />
      </section>
      <DeletePluginDialog
        plugin={pluginToDelete}
        onKeep={() => setPluginToDelete(null)}
        onDeleted={handleDeleted}
      />
      <Toast message={toastMessage} onDismiss={() => setToastMessage('')} />
    </div>
  );
};

export default Plugins;
