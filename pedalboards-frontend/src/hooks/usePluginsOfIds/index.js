// Dependencies
import { useEffect, useState } from 'react';

// Services
import { PedalboardService } from '../../services';

// Utils
import {
  findIdsToFetch, pickKnownPlugins, pickMissingIds, toKnownPlugins
} from './utils';

// Ids awaited once the answer came or failed
const NO_IDS = Object.freeze([]);

/**
 * State of the plugins that a page loads by their ids.
 *
 * @typedef {Object} PluginsOfIds
 * @property {Array<Object>} plugins - Plugins of the ids, in their order, without the ids that
 *   the API does not know.
 * @property {boolean} isLoading - Whether some ids wait for the answer of the API.
 * @property {Array<string>} loadingIds - Ids that wait for that answer, in their order: none once
 *   it came or failed.
 * @property {boolean} hasFailed - Whether the last request failed: false again from the moment
 *   another one starts.
 * @property {Array<string>} missingIds - Ids that the API does not know, in their order, which a
 *   page may tell apart from those still loading.
 * @property {() => void} retry - Asks again for the ids of a failed request, and does nothing
 *   without a failure.
 */

/**
 * Request of the hook to the API.
 *
 * @typedef {Object} PluginsRequest
 * @property {string} key - Ids it asks for, as a JSON text, so that two lists compare as values.
 * @property {number} number - Number of the request, which tells it from an earlier one for the
 *   same ids.
 * @property {boolean} hasFailed - Whether it failed.
 */

/**
 * Builds the request that follows another one, without its failure.
 *
 * @param {Object} params
 * @param {PluginsRequest} params.previous - Last request.
 * @param {string} params.key - Ids to ask for, as a JSON text.
 * @returns {PluginsRequest} The next request.
 */
const buildNextRequest = ({ previous, key }) => ({ key, number: previous.number + 1, hasFailed: false });

/**
 * Loads the plugins of some ids, such as the columns of the compare page or the pedals of the
 * builder. It keeps those it got, so that removing one shows the others at once, and asks the API
 * only for the ids it has not asked for: an id that the API does not know shows nothing and is
 * not asked for again. A failure belongs to the last request: it is forgotten as soon as the ids to
 * ask for change, even when they come back to those that failed, or when the page asks again.
 *
 * @param {Array<string>} ids - Ids of the plugins, in their order, each once, up to 100.
 * @returns {PluginsOfIds} The plugins, whether they load or failed to load, and how to ask again.
 */
const usePluginsOfIds = (ids) => {
  const [known, setKnown] = useState({});
  const idsToFetch = findIdsToFetch({ ids, known });
  // A text, so that the effect runs once per new list of ids rather than once per render
  const fetchKey = JSON.stringify(idsToFetch);
  const [request, setRequest] = useState({ key: fetchKey, number: 0, hasFailed: false });
  const { key: requestKey, number: requestNumber, hasFailed } = request;
  const isLoading = idsToFetch.length > 0 && !hasFailed;
  const isNewRequest = requestKey !== fetchKey;

  // During the render rather than in an effect, so that the page never shows the failure of the
  // previous request beside the new ids: React renders again before it touches the page
  if (isNewRequest) setRequest(buildNextRequest({ previous: request, key: fetchKey }));

  useEffect(() => {
    const requestedIds = JSON.parse(requestKey);
    if (requestedIds.length === 0) return undefined;

    // False once another request starts, so that a late answer to this one is ignored
    let isCurrentRequest = true;

    PedalboardService.findPluginsByIds(requestedIds)
      .then((answer) => {
        if (!isCurrentRequest) return;
        const answered = toKnownPlugins({ ids: requestedIds, plugins: answer?.data });
        setKnown(previous => ({ ...previous, ...answered }));
      })
      .catch(() => {
        if (!isCurrentRequest) return;
        // The next request may be ready before this effect is cleaned up: the failure is not its own
        setRequest(last => (last.number === requestNumber ? { ...last, hasFailed: true } : last));
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [requestKey, requestNumber]);

  const retry = () => {
    setRequest(last => (last.hasFailed ? buildNextRequest({ previous: last, key: last.key }) : last));
  };

  return {
    plugins: pickKnownPlugins({ ids, known }),
    isLoading,
    loadingIds: isLoading ? idsToFetch : NO_IDS,
    hasFailed,
    missingIds: pickMissingIds({ ids, known }),
    retry
  };
};

export default usePluginsOfIds;
