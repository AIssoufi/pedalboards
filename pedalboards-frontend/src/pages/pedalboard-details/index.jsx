// Dependencies
import {
  lazy, Suspense, useState, useEffect
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';

// Components
import {
  ErrorBoundary,
  PedalboardDetailsLoading
} from '../../components';
import NotFound from '../not-found';

// Hooks
import useLiveRegionText from '../../hooks/useLiveRegionText';
import useRelatedPlugins from './hooks/useRelatedPlugins';

// Services
import {
  PedalboardService
} from '../../services';
import { selectBoardPedalIds, toggleBoardPedal } from '../../redux/board/slice';
import { selectComparedIds, toggleCompare } from '../../redux/compare/slice';
import { selectFavouriteIds, toggleFavourite } from '../../redux/favourites/slice';

// Constants
import { LOADING_STATUS_TEXT } from './constants';

// Utils
import { buildCanonicalUrl } from '../../utils/canonical-url';
import { buildPageTitle } from '../../utils/page-title';
import { toPluginCategories } from '../../utils/plugin-categories';
import { isPluginLabelShown } from '../../utils/plugin-label';
import { buildPluginPathname } from '../../utils/plugin-pathname';
import { getPluginTitle } from '../../utils/plugin-title';
import { isPluginNotFound } from './utils';

// Style
import './style.scss';

// The details, their helpers and their style load in their own chunk, which the plugins page
// never downloads. The page itself stays in the main chunk, so that it fetches the plugin while
// that chunk loads, and shows the loader meanwhile in the same place as while the plugin is fetched
const PedalboardDetails = lazy(() => import('../../components/pedalboard-details'));

// Names the page whenever the label of a plugin does not: while it loads, when it fails or is
// unknown, when there is no plugin or when the plugin has no label
const PAGE_NAME = 'Plugin';

// Titles the page for screen readers in those cases
const PAGE_TITLE = <h1 className="visually-hidden" tabIndex={-1}>{PAGE_NAME}</h1>;

// Shown when the plugin or the chunk of its details fails to load, unless the id is unknown
const LOAD_ERROR_CONTENT = (
  <div className="details-state">
    {PAGE_TITLE}
    <p role="alert">Could not load this plugin, try again later.</p>
  </div>
);

// Shown while the chunk of the details loads: the same title and the same place of the loader as
// while the plugin is fetched, so nothing moves from one wait to the other. The status region of
// the page reads the waiting, so the loader is no second status
const LOADING_CONTENT = (
  <>
    {PAGE_TITLE}
    <PedalboardDetailsLoading />
  </>
);

// Shown when the answer holds no plugin, or the route names none
const EMPTY_STATE_TEXT = 'No data available';

const EMPTY_CONTENT = (
  <div className="details-state">
    {PAGE_TITLE}
    <p>{EMPTY_STATE_TEXT}</p>
  </div>
);

/**
 * Page of one plugin, the one of the `id` parameter of its route: shows the loader while the
 * plugin is fetched, then its details, an empty state when the answer holds no plugin, the
 * missing page when the API knows no plugin of that id, where retrying cannot help, or an error
 * message when the request or the chunk of the details fails otherwise. The label of the plugin
 * titles the page; a visually hidden "Plugin" title replaces it in every other case. A visually
 * hidden status region, kept in the page whatever it shows, reads the waiting while the plugin is
 * fetched and nothing otherwise, so the loaders are no status of their own. The details keep the
 * plugin among the favourites and in the compare selection of the store, and show the plugins of
 * its first category that pair well with it, fetched once it has loaded.
 */
const PedalboardDetailsPage = () => {
  const { id: pluginId } = useParams();
  // The plugin of the last answer, with the id it answered, so the page fetches while the id of
  // its route has no answer yet, without setting a state when the fetch starts
  const [fetched, setFetched] = useState({});
  const hasAnswer = fetched.pluginId === pluginId;
  // A route without an id fetches nothing, so it never waits for an answer
  const isFetching = Boolean(pluginId) && !hasAnswer;
  const plugin = hasAnswer ? fetched.plugin : undefined;
  const hasFailed = hasAnswer && fetched.hasFailed === true;
  const isNotFound = hasFailed && fetched.isNotFound === true;
  const hasContent = isFetching || Boolean(plugin);
  // The details render the label as the title of the page once the plugin is loaded: no plugin
  // is known while it is fetched
  const isLabelShown = isPluginLabelShown(plugin?.label);
  const dispatch = useDispatch();
  const favouriteIds = useSelector(selectFavouriteIds);
  const comparedIds = useSelector(selectComparedIds);
  const boardIds = useSelector(selectBoardPedalIds);
  const [firstCategory] = toPluginCategories(plugin?.categories);
  const relatedPlugins = useRelatedPlugins({ pluginId: plugin ? pluginId : undefined, category: firstCategory });
  // Reads the waiting while the plugin is fetched, then nothing: after a change of route the
  // heading of the details takes the focus, and a failure has its own alert
  const statusText = useLiveRegionText({ text: isFetching ? LOADING_STATUS_TEXT : '' });

  useEffect(() => {
    // A route without an id names no plugin, so the page shows its empty state at once
    if (!pluginId) return undefined;

    // False once the id changes, so a late answer for the previous id is ignored
    let isCurrentId = true;

    PedalboardService.getPlugin(pluginId)
      .then((response) => {
        if (isCurrentId) setFetched({ pluginId, plugin: response?.data });
      })
      .catch((error) => {
        if (isCurrentId) setFetched({ pluginId, hasFailed: true, isNotFound: isPluginNotFound(error) });
      });

    return () => {
      isCurrentId = false;
    };
  }, [pluginId]);

  // The error message, the loader or the details, or the empty state when there is no plugin
  const renderContent = () => {
    if (hasFailed) return LOAD_ERROR_CONTENT;
    if (hasContent) {
      // A chunk that fails to load, on a lost connection or after a deploy that removed it, shows
      // the error message rather than unmounting the app
      return (
        <ErrorBoundary fallback={LOAD_ERROR_CONTENT}>
          <Suspense fallback={LOADING_CONTENT}>
            {!isLabelShown && PAGE_TITLE}
            <PedalboardDetails
              isLoading={isFetching}
              {...plugin}
              relatedPlugins={relatedPlugins}
              isOnBoard={boardIds.includes(pluginId)}
              onBoardToggle={() => dispatch(toggleBoardPedal(pluginId))}
              isFavourite={favouriteIds.includes(pluginId)}
              onFavouriteToggle={() => dispatch(toggleFavourite(pluginId))}
              isCompared={comparedIds.includes(pluginId)}
              onCompareToggle={() => dispatch(toggleCompare({ id: pluginId, label: getPluginTitle(plugin) }))}
            />
          </Suspense>
        </ErrorBoundary>
      );
    }
    return EMPTY_CONTENT;
  };

  // The region stays in the page beside the missing page too, so that the next plugin of the
  // route changes the text of a region already there rather than one born with its text
  return (
    <>
      <p className="visually-hidden" role="status">{statusText}</p>
      {/* The missing page titles the tab and the page itself */}
      {isNotFound ? <NotFound /> : (
        <div className="pedalboard-details-wrapper">
          <title>{buildPageTitle(isLabelShown ? plugin.label : PAGE_NAME)}</title>
          <link rel="canonical" href={buildCanonicalUrl(buildPluginPathname(pluginId))} />
          <div className="details-container">
            {renderContent()}
          </div>
        </div>
      )}
    </>
  );
};

export default PedalboardDetailsPage;
