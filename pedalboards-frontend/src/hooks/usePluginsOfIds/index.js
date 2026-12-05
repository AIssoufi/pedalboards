// Dependencies
import { useEffect, useState } from 'react';

// Services
import { PedalboardService } from '../../services';

// Utils
import {
  findIdsToFetch, pickKnownPlugins, pickMissingIds, toKnownPlugins
} from './utils';

/**
 * State of the plugins that a page loads by their ids.
 *
 * @typedef {Object} PluginsOfIds
 * @property {Array<Object>} plugins - Plugins of the ids, in their order, without the ids that
 *   the API does not know.
 * @property {boolean} isLoading - Whether some ids wait for the answer of the API.
 * @property {boolean} hasFailed - Whether the request for those ids failed.
 * @property {Array<string>} missingIds - Ids that the API does not know, in their order, which a
 *   page may tell apart from those still loading.
 */

/**
 * Loads the plugins of some ids, such as the columns of the compare page or the pedals of the
 * builder. It keeps those it got, so that removing one shows the others at once, and asks the API
 * only for the ids it has not asked for: an id that the API does not know shows nothing and is
 * not asked for again.
 *
 * @param {Array<string>} ids - Ids of the plugins, in their order, each once, up to 100.
 * @returns {PluginsOfIds} The plugins, and whether they load or failed to load.
 */
const usePluginsOfIds = (ids) => {
  const [known, setKnown] = useState({});
  const [failedKey, setFailedKey] = useState(null);
  const idsToFetch = findIdsToFetch({ ids, known });
  // A text, so that the effect runs once per new list of ids rather than once per render
  const fetchKey = JSON.stringify(idsToFetch);
  const hasIdsToFetch = idsToFetch.length > 0;
  const hasFailed = hasIdsToFetch && failedKey === fetchKey;

  useEffect(() => {
    const requestedIds = JSON.parse(fetchKey);
    if (requestedIds.length === 0) return undefined;

    // False once the ids change, so that a late answer for the previous ones is ignored
    let isCurrentRequest = true;

    PedalboardService.findPluginsByIds(requestedIds)
      .then((answer) => {
        if (!isCurrentRequest) return;
        const answered = toKnownPlugins({ ids: requestedIds, plugins: answer?.data });
        setKnown(previous => ({ ...previous, ...answered }));
      })
      .catch(() => {
        if (isCurrentRequest) setFailedKey(fetchKey);
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [fetchKey]);

  return {
    plugins: pickKnownPlugins({ ids, known }),
    isLoading: hasIdsToFetch && !hasFailed,
    hasFailed,
    missingIds: pickMissingIds({ ids, known })
  };
};

export default usePluginsOfIds;
