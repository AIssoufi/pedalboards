// Dependencies
import { useSearchParams } from 'react-router';

// Constants
import { FIRST_PAGE } from '../../constants';

// Utils
import { readListQuery, toListSearchParams } from '../../utils';

/**
 * @typedef {object} ListQueryControls
 * @property {string} text - Searched text as typed, for the search field.
 * @property {string} query - Searched text, trimmed, for the API and the messages.
 * @property {number} page - Page of the list asked for by the address.
 * @property {(text: string) => void} search - Searches a new text from the first page, in place of
 *   the current address, so that Back does not replay each letter.
 * @property {() => void} clearSearch - Lists every plugin again, from the first page.
 * @property {(page: number) => void} goToPage - Shows another page of the same search, as a new
 *   entry of the history.
 * @property {(page: number) => void} replacePage - Shows another page in place of the current
 *   address, as when the page asked for is past the last one.
 */

/**
 * Keeps the search and the page of the plugin list in the address (`?q=gate&page=2`), so that a
 * reload, a shared link or Back shows the same list.
 *
 * @returns {ListQueryControls} The search and the page, and the functions that change them.
 */
const useListQuery = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { text, query, page } = readListQuery(searchParams);

  const search = nextText => {
    setSearchParams(toListSearchParams({ text: nextText, page: FIRST_PAGE }), { replace: true });
  };

  const clearSearch = () => {
    setSearchParams(toListSearchParams({ page: FIRST_PAGE }));
  };

  const goToPage = nextPage => {
    setSearchParams(toListSearchParams({ text, page: nextPage }));
  };

  const replacePage = nextPage => {
    setSearchParams(toListSearchParams({ text, page: nextPage }), { replace: true });
  };

  return {
    text, query, page, search, clearSearch, goToPage, replacePage
  };
};

export default useListQuery;
