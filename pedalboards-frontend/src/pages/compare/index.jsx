// Dependencies
import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate, useSearchParams } from 'react-router';

// Components
import LoadError from '../../components/load-error';
import CompareEmpty from './compare-empty';
import CompareTable from './compare-table';

// Hooks
import useLiveRegionText from '../../hooks/useLiveRegionText';
import usePluginsOfIds from '../../hooks/usePluginsOfIds';

// Redux
import { selectBoardPedalIds, toggleBoardPedal } from '../../redux/board/slice';
import { removeCompared, selectComparedIds } from '../../redux/compare/slice';

// Constants
import { COMPARE_PATHNAME, PLUGINS_PATHNAME } from '../../constants/routes';
import { COMPARE_IDS_PARAM } from '../../utils/compare-link/constants';
import { REMOVE_BUTTON_CLASS } from './compare-table/plugin-heading/constants';
import {
  ADD_PLUGIN_TEXT,
  LOADING_TEXT,
  LOAD_ERROR_TEXT,
  PAGE_NAME,
  PLUS_ICON_PATH,
  PLUS_ICON_SIZE,
  PLUS_ICON_VIEW_BOX
} from './constants';

// Utils
import { buildCanonicalUrl } from '../../utils/canonical-url';
import { buildCompareSearch, parseCompareIds, toCompareIds } from '../../utils/compare-link';
import { buildPageTitle } from '../../utils/page-title';
import { pickFocusAfterRemoval } from '../../utils/removal-focus';
import { buildCompareSubtitle } from './utils';

// Style
import './style.scss';

// Title of the tab
const PAGE_TITLE = buildPageTitle(PAGE_NAME);
// Address of the page for search engines, the same whatever the plugins compared
const CANONICAL_URL = buildCanonicalUrl(COMPARE_PATHNAME);

/**
 * Compare page: up to 4 plugins side by side in a table, from the compare selection that the
 * cards of the catalogue fill, or from the plugins that its URL names, such as
 * `/compare?ids=abgate,rkr-distortion`, which the tray of the catalogue links to and a visitor can
 * share. A shared link degrades without a crash: repeated, blank or extra ids are dropped, and an
 * id that the API does not know shows no column. Removing a column takes the plugin out of the
 * selection and, for a URL that names the plugins, out of the URL, then moves the focus to the
 * next remove button, or to the main heading once the table is empty. When the plugins fail to
 * load, a button asks for them again. Without a plugin, the page says how to fill the table. It
 * renders inside a router and inside the Redux store.
 */
const ComparePage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const headingRef = useRef(null);
  const contentRef = useRef(null);
  // Id and index of the column just removed, whose neighbour takes the focus once it is gone
  const removedColumnRef = useRef(null);
  const selectionIds = useSelector(selectComparedIds);
  const boardIds = useSelector(selectBoardPedalIds);
  const hasLinkIds = searchParams.has(COMPARE_IDS_PARAM);
  const ids = hasLinkIds ? parseCompareIds(searchParams.get(COMPARE_IDS_PARAM)) : toCompareIds(selectionIds);
  const {
    plugins, isLoading, hasFailed, retry
  } = usePluginsOfIds(ids);
  const hasPlugins = plugins.length > 0;
  // The plugins load from the first render: the region enters the page empty, then reads the waiting
  const statusText = useLiveRegionText({ text: isLoading ? LOADING_TEXT : '' });

  // Runs after each render, since the store and the URL drop the column in two renders: it waits
  // for the one without the column, then finds the buttons left
  useEffect(() => {
    const removedColumn = removedColumnRef.current;
    const isColumnGone = removedColumn !== null && !plugins.some(plugin => plugin._id === removedColumn.id);
    if (!isColumnGone) return;

    removedColumnRef.current = null;
    const buttons = contentRef.current?.querySelectorAll(`.${REMOVE_BUTTON_CLASS}`);
    pickFocusAfterRemoval({ buttons, index: removedColumn.index, fallback: headingRef.current })?.focus();
  });

  const handleRemove = (id) => {
    removedColumnRef.current = { id, index: plugins.findIndex(plugin => plugin._id === id) };
    dispatch(removeCompared(id));

    // Replaced, so that going back does not bring the column back
    if (hasLinkIds) {
      const search = buildCompareSearch(ids.filter(otherId => otherId !== id));
      navigate({ search: `?${search}` }, { replace: true });
    }
  };

  // The button leaves the page with the failure, so the focus moves to the main heading
  const handleRetry = () => {
    retry();
    headingRef.current?.focus();
  };

  const renderContent = () => {
    if (hasFailed) {
      return (
        <div className="compare-page-message">
          <LoadError text={LOAD_ERROR_TEXT} onRetry={handleRetry} />
        </div>
      );
    }
    if (hasPlugins) {
      return (
        <CompareTable
          plugins={plugins}
          onRemove={handleRemove}
          boardIds={boardIds}
          onBoardToggle={id => dispatch(toggleBoardPedal(id))}
        />
      );
    }
    // The status region reads the waiting, while a box holds the place of the table
    if (isLoading) return <div className="compare-page-placeholder" aria-hidden="true" />;
    return <CompareEmpty />;
  };

  return (
    <div className="compare-page">
      <title>{PAGE_TITLE}</title>
      <link rel="canonical" href={CANONICAL_URL} />
      <div className="compare-page-head">
        <div className="compare-page-titles">
          <h1 ref={headingRef} tabIndex={-1}>{PAGE_NAME}</h1>
          {hasPlugins && <p className="compare-page-subtitle">{buildCompareSubtitle(plugins.length)}</p>}
        </div>
        {hasPlugins && (
          <Link className="compare-add-link" to={PLUGINS_PATHNAME}>
            <svg
              width={PLUS_ICON_SIZE}
              height={PLUS_ICON_SIZE}
              viewBox={PLUS_ICON_VIEW_BOX}
              aria-hidden="true"
              focusable="false"
            >
              <path d={PLUS_ICON_PATH} />
            </svg>
            {ADD_PLUGIN_TEXT}
          </Link>
        )}
      </div>
      <p className="visually-hidden" role="status">{statusText}</p>
      <div ref={contentRef}>{renderContent()}</div>
    </div>
  );
};

export default ComparePage;
