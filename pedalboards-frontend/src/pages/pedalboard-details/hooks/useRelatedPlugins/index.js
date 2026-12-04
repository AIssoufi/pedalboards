// Dependencies
import { useEffect, useState } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Constants
import { NO_RELATED_PLUGINS, RELATED_PAGE_SIZE } from '../../constants';

// Utils
import { isFacetValue } from '../../../../utils/catalogue-query';
import { isNonBlankText } from '../../../../utils/text';
import { pickRelatedPlugins } from '../../utils';

/**
 * Fetches the plugins that pair well with a plugin: the others of its category, up to four. Gives
 * none while they load, when the request fails, since the section is only a suggestion, and
 * without a plugin id or a category. A late answer for a previous plugin is ignored.
 *
 * @param {Object} params
 * @param {string} [params.pluginId] - Id of the plugin of the page, left out of the list.
 * @param {string} [params.category] - Category whose plugins pair well, the first of the plugin.
 * @returns {Array<Object>} The plugins of the API that pair well.
 * @example
 * const relatedPlugins = useRelatedPlugins({ pluginId: 'c-autofilter', category: 'Filter' });
 */
const useRelatedPlugins = ({ pluginId, category }) => {
  // The plugins of the last answer, with the request they answer, so that a new plugin shows none
  // until its own answer, without setting a state when the fetch starts
  const [fetched, setFetched] = useState({});
  const canFetch = isNonBlankText(pluginId) && isFacetValue(category);
  const requestKey = canFetch ? JSON.stringify([pluginId, category]) : null;

  useEffect(() => {
    if (!canFetch) return undefined;

    // False once the request changes, so a late answer for the previous plugin is ignored
    let isCurrentRequest = true;

    PedalboardService.findPlugins({ query: { category }, pageSize: RELATED_PAGE_SIZE })
      .then((response) => {
        if (isCurrentRequest) setFetched({ requestKey, plugins: pickRelatedPlugins({ plugins: response?.data, pluginId }) });
      })
      .catch(() => {
        if (isCurrentRequest) setFetched({ requestKey, plugins: NO_RELATED_PLUGINS });
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [canFetch, category, pluginId, requestKey]);

  return canFetch && fetched.requestKey === requestKey ? fetched.plugins : NO_RELATED_PLUGINS;
};

export default useRelatedPlugins;
