// Dependencies
import {
  lazy, Suspense, useEffect, useRef, useState
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';

// Components
import {
  ErrorBoundary,
  PedalboardDetailsLoading
} from '../../components';
import LoadError from '../../components/load-error';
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
import { LOAD_ERROR_TEXT, LOADING_STATUS_TEXT } from './constants';

// Utils
import { buildCanonicalUrl } from '../../utils/canonical-url';
import { followMainHeading } from '../../utils/main-heading';
import { reloadPage } from '../../utils/reload-page';
import { buildPageTitle } from '../../utils/page-title';
import { toPluginCategories } from '../../utils/plugin-categories';
import { buildPluginPathname } from '../../utils/plugin-pathname';
import { getPluginTitle } from '../../utils/plugin-title';
import { isPluginNotFound } from './utils';

// Style
import './style.scss';

// Whether the chunk of the details failed to load. React keeps that failure for the life of the page,
// whatever plugin it shows, so only a reload gets out of it. Nothing shows it: it is read when the
// visitor tries again
let hasChunkFailed = false;

// The details, their helpers and their style load in their own chunk, which the plugins page
// never downloads. The page itself stays in the main chunk, so that it fetches the plugin while
// that chunk loads, and shows the loader meanwhile in the same place as while the plugin is fetched
const PedalboardDetails = lazy(() => import('../../components/pedalboard-details').catch((error) => {
  hasChunkFailed = true;
  throw error;
}));

// Names the page whenever no plugin does: while it loads, when it fails or when there is none
const PAGE_NAME = 'Plugin';

// Titles the page for screen readers in those cases
const PAGE_TITLE = <h1 className="visually-hidden" tabIndex={-1}>{PAGE_NAME}</h1>;

/**
 * Renders the failure of the plugin or of the chunk of its details, unless the id is unknown.
 *
 * @param {() => void} onRetry - Called by the "Try again" button.
 * @returns {import('react').ReactElement} The box of the failure.
 */
const renderLoadError = onRetry => (
  <div className="details-state">
    {PAGE_TITLE}
    <div className="details-error">
      <LoadError text={LOAD_ERROR_TEXT} onRetry={onRetry} />
    </div>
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
 * message when the request or the chunk of the details fails otherwise. Its button asks for the
 * plugin again, the focus then following the heading of the page, or reloads the page when the
 * chunk has failed. The plugin titles the page once loaded, by its label or else its name; a
 * visually hidden "Plugin" title replaces it in every other case. A visually hidden status region,
 * kept in the page whatever it shows, reads the waiting while the plugin is
 * fetched and nothing otherwise, so the loaders are no status of their own. The details keep the
 * plugin among the favourites and in the compare selection of the store, and show the plugins of
 * its first category that pair well with it, fetched once it has loaded.
 */
const PedalboardDetailsPage = () => {
  const { id: pluginId } = useParams();
  // The plugin of the last answer, with the id it answered, so the page fetches while the id of
  // its route has no answer yet, without setting a state when the fetch starts
  const [fetched, setFetched] = useState({});
  // Number of retries, whose change fetches the plugin again
  const [attempt, setAttempt] = useState(0);
  const pageRef = useRef(null);
  const hasAnswer = fetched.pluginId === pluginId;
  // A route without an id fetches nothing, so it never waits for an answer
  const isFetching = Boolean(pluginId) && !hasAnswer;
  const plugin = hasAnswer ? fetched.plugin : undefined;
  const hasFailed = hasAnswer && fetched.hasFailed === true;
  const isNotFound = hasFailed && fetched.isNotFound === true;
  const hasContent = isFetching || Boolean(plugin);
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

    // False once the id changes or the visitor tries again, so a late answer is ignored
    let isCurrentRequest = true;

    PedalboardService.getPlugin(pluginId)
      .then((response) => {
        if (isCurrentRequest) setFetched({ pluginId, plugin: response?.data });
      })
      .catch((error) => {
        if (isCurrentRequest) setFetched({ pluginId, hasFailed: true, isNotFound: isPluginNotFound(error) });
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [pluginId, attempt]);

  // The button pressed leaves the page with the failure: the focus goes to the heading of the page,
  // then to each one that replaces it until the title of the plugin
  useEffect(() => {
    if (attempt === 0) return undefined;

    return followMainHeading({ container: pageRef.current, preventScroll: false });
  }, [attempt]);

  const retry = () => {
    // The plugin alone would not show without the chunk of its details
    if (hasChunkFailed) {
      reloadPage();
      return;
    }

    setFetched({});
    setAttempt(count => count + 1);
  };

  // The error message, the loader or the details, or the empty state when there is no plugin
  const renderContent = () => {
    if (hasFailed) return renderLoadError(retry);
    if (hasContent) {
      // A chunk that fails to load, on a lost connection or after a deploy that removed it, shows
      // the error message rather than unmounting the app
      return (
        <ErrorBoundary fallback={renderLoadError(reloadPage)}>
          <Suspense fallback={LOADING_CONTENT}>
            {/* The details render the title of the plugin themselves once it is loaded */}
            {!plugin && PAGE_TITLE}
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
    <div ref={pageRef}>
      <p className="visually-hidden" role="status">{statusText}</p>
      {/* The missing page titles the tab and the page itself */}
      {isNotFound ? <NotFound /> : (
        <div className="pedalboard-details-wrapper">
          <title>{buildPageTitle(plugin ? getPluginTitle(plugin) : PAGE_NAME)}</title>
          <link rel="canonical" href={buildCanonicalUrl(buildPluginPathname(pluginId))} />
          <div className="details-container">
            {renderContent()}
          </div>
        </div>
      )}
    </div>
  );
};

export default PedalboardDetailsPage;
