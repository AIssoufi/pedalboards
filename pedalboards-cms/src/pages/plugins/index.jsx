// Dependencies
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

// Components
import {
  ApiUnreachable, DeletePluginDialog, LineIcon, RequestError, SearchField, Toast
} from '../../components';
import EmptyList from './empty-list';
import PluginTable from './plugin-table';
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
  ADD_PLUGIN_TEXT, LIST_LABEL, PAGE_EYEBROW, PAGE_TITLE, SEARCH_INPUT_SELECTOR, SEARCH_LABEL, SEARCH_PLACEHOLDER
} from './constants';

// Utils
import { toDeletedMessage } from '../../components/delete-plugin-dialog/utils';
import { Env } from '../../utils';
import { toListStatus } from './utils';

// Style
import './style.scss';

/**
 * Gives the focus to the search of the list.
 *
 * @param {HTMLElement|null} list - Card of the list, which holds the search.
 */
const focusSearchIn = list => list?.querySelector(SEARCH_INPUT_SELECTOR)?.focus();

/**
 * Page that lists the plugins of the catalogue: the tiles of its counts and of the state of the
 * API, then a card with the search, the table of a page of plugins and the pagination. The search
 * and the page live in the address, so that a reload, a link or Back shows the same list, and a
 * page past the last one gives way to the last one. The delete button of a row asks first; once
 * the plugin is deleted, the list and the counts load again, a toast says so and the search takes
 * the focus, since the row leaves. A delete made from the form shows its toast here too. Skeleton
 * rows hold the place of the plugins while a page without rows loads. When the API gives no
 * answer, a banner says so with the failed request and "Try again", which loads the list and the
 * counts again; once they load, the search takes the focus from the banner that leaves.
 *
 * @returns {import('react').ReactElement} The page.
 */
const Plugins = () => {
  const siteUrl = Env.get('frontend');
  const listRef = useRef(null);
  // Whether the owner asked to try again, until the answer of that try comes
  const isRetryingRef = useRef(false);
  const [pluginToDelete, setPluginToDelete] = useState(null);
  const [deleteCount, setDeleteCount] = useState(0);
  const [toastMessage, setToastMessage] = useSavedMessage();
  const {
    text, query, page, search, clearSearch, goToPage, replacePage
  } = useListQuery();
  const {
    plugins, count, pageCount, currentPage, isLoading, hasLoaded, errorMessage, failure, version,
    reload
  } = usePluginList({ query, page, onPastLastPage: replacePage });
  const catalogueStats = useCatalogueStats({ version });
  const hasError = errorMessage !== '';
  const isEmpty = hasLoaded && !isLoading && !hasError && plugins.length === 0;
  const isUnreachable = failure?.isUnreachable === true;
  const listStatus = toListStatus({
    isLoading, hasLoaded, hasError, rowCount: plugins.length, count, query
  });

  // Runs after the dialog gave the focus back to the delete button of the row that leaves
  useEffect(() => {
    if (deleteCount === 0) return;

    focusSearchIn(listRef.current);
  }, [deleteCount]);

  // The answer of a try: the search takes the focus from the banner that leaves, or the focus
  // stays on "Try again" when the API still gives none
  useEffect(() => {
    const hasRetryAnswer = isRetryingRef.current && !isLoading;
    if (!hasRetryAnswer) return;

    isRetryingRef.current = false;
    if (!hasError) focusSearchIn(listRef.current);
  }, [isLoading, hasError]);

  const handleRetry = () => {
    isRetryingRef.current = true;
    reload();
  };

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
      {isUnreachable ? (
        <ApiUnreachable
          detail={failure.detail}
          isRetrying={isLoading}
          onRetry={handleRetry}
        />
      ) : (
        <RequestError message={errorMessage} />
      )}
      <section
        ref={listRef}
        className="plugin-list"
        aria-label={LIST_LABEL}
        aria-busy={isLoading}
      >
        <div className="plugin-list-toolbar">
          <SearchField label={SEARCH_LABEL} placeholder={SEARCH_PLACEHOLDER} value={text} onSearch={search} />
          <p className="plugin-list-count" role="status">{listStatus}</p>
        </div>
        <PluginTable
          plugins={plugins}
          siteUrl={siteUrl}
          isLoading={isLoading}
          onDelete={setPluginToDelete}
        />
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
