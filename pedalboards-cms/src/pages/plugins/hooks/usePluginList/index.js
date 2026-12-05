// Dependencies
import { useEffect, useEffectEvent, useState } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

// Constants
import { EMPTY_LIST_PAGE, FIRST_PAGE, PAGE_SIZE } from '../../constants';

// Utils
import { toFilterParams } from '../../utils';
import { readListAnswer } from './utils';

/**
 * @typedef {object} PluginListParams
 * @property {string} [query=''] - Searched text, trimmed: without one, every plugin is listed.
 * @property {number} [page=1] - Page to load.
 * @property {(lastPage: number) => void} [onPastLastPage] - Called with the last page when the
 *   page asked for comes after it, as after the delete of the last plugin of the last page.
 */

/**
 * @typedef {object} PluginList
 * @property {Object[]} plugins - Plugins of the page.
 * @property {number} count - Number of plugins of the whole list.
 * @property {number} pageCount - Number of pages of the list.
 * @property {number} currentPage - Page shown.
 * @property {boolean} isLoading - Whether the page of the current search and page is loading.
 * @property {boolean} hasLoaded - Whether a first answer came, so that the count it gives can show.
 * @property {string} errorMessage - Message of the last failed request, empty after a success.
 * @property {import('../../../../helpers/request.helper').RequestFailure|null} failure - What the
 *   last failed request means, such as an unreachable API, or null after a success.
 * @property {number} version - Number of the changes made to the catalogue, which the counts
 *   of the page reload on.
 * @property {() => void} reload - Loads the page and the counts again, after a change of the
 *   catalogue such as a delete.
 */

/**
 * Loads one page of the plugins, searched in their title, name, brand and id when the search has
 * a text. A new search or page loads again, and the answer of an older one is ignored, as is any
 * answer once the page is left.
 *
 * @param {PluginListParams} [params]
 * @returns {PluginList} The page and the function that loads it again.
 */
const usePluginList = ({ query = '', page = FIRST_PAGE, onPastLastPage } = {}) => {
  const [listPage, setListPage] = useState(EMPTY_LIST_PAGE);
  const [requestError, setRequestError] = useState(null);
  const [version, setVersion] = useState(0);
  // Key of the last request that answered: the list loads while it differs from the current one
  const [answeredKey, setAnsweredKey] = useState(null);
  const requestKey = JSON.stringify({ query, page, version });

  const notifyPastLastPage = useEffectEvent(lastPage => {
    if (typeof onPastLastPage === 'function') onPastLastPage(lastPage);
  });

  useEffect(() => {
    // False once a newer search or page is asked for, or the page is left
    let isCurrentRequest = true;
    const searchParams = toFilterParams(query);
    const hasSearch = searchParams.size > 0;
    const request = hasSearch
      ? PedalboardService.findPlugins({ searchParams, page, pageSize: PAGE_SIZE })
      : PedalboardService.getPlugins({ page, pageSize: PAGE_SIZE });

    request.then(response => {
      if (!isCurrentRequest) return;

      const { isPastLastPage, ...answer } = readListAnswer({ response, page });
      if (isPastLastPage) {
        notifyPastLastPage(answer.pageCount);
        return;
      }

      setListPage(answer);
      setRequestError(null);
      setAnsweredKey(requestKey);
    }, error => {
      if (!isCurrentRequest) return;

      setRequestError(error);
      setAnsweredKey(requestKey);
    });

    return () => {
      isCurrentRequest = false;
    };
  }, [query, page, version, requestKey]);

  const reload = () => setVersion(currentVersion => currentVersion + 1);
  const failure = requestError === null ? null : RequestHelper.readRequestFailure(requestError);

  return {
    ...listPage,
    isLoading: answeredKey !== requestKey,
    hasLoaded: answeredKey !== null,
    errorMessage: failure?.message ?? '',
    failure,
    version,
    reload
  };
};

export default usePluginList;
