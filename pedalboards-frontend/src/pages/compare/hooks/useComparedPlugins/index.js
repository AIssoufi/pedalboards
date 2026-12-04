// Dependencies
import { useEffect, useState } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Utils
import { findIdsToFetch, pickKnownPlugins, toKnownPlugins } from '../../utils';

/**
 * State of the plugins of the compare page.
 *
 * @typedef {Object} ComparedPlugins
 * @property {Array<Object>} plugins - Plugins of the columns, in the order of their ids, without
 *   the ids that the API does not know.
 * @property {boolean} isLoading - Whether some ids wait for the answer of the API.
 * @property {boolean} hasFailed - Whether the request for those ids failed.
 */

/**
 * Loads the plugins of the columns of the compare page. It keeps those it got, so that removing a
 * column shows the others at once, and asks the API only for the ids it has not asked for: an id
 * that the API does not know shows no column and is not asked for again.
 *
 * @param {Array<string>} ids - Ids of the columns, in their order, each once.
 * @returns {ComparedPlugins} The plugins, and whether they load or failed to load.
 */
const useComparedPlugins = (ids) => {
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
    hasFailed
  };
};

export default useComparedPlugins;
