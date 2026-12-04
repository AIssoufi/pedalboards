/**
 * Gives the local storage of the browser. Reading it throws when the browser blocks the storage,
 * as some private modes do.
 *
 * @returns {Storage} The local storage.
 */
const getLocalStorage = () => window.localStorage;

/**
 * Reads a list that the browser keeps between visits, such as the favourites. A missing value, a
 * value that is not JSON or not a list, a list longer than allowed, or a list holding an item that
 * is not valid all read as an empty list: a list written by hand or by an older version of the
 * site never breaks the page.
 *
 * @template T
 * @param {Object} params
 * @param {string} params.key - Key of the list in the storage.
 * @param {(item: unknown) => boolean} params.isItem - Tells whether an item of the list is valid.
 * @param {number} params.maxCount - Most items of a valid list.
 * @param {() => Storage} [params.getStorage] - Gives the storage, which may throw.
 *   @default () => window.localStorage
 * @returns {T[]} The items of the list, or an empty list.
 * @example
 * readStoredList({ key: 'pb-favourites', isItem: isPluginId, maxCount: 100 }); // ['abgate']
 */
const readStoredList = ({
  key, isItem, maxCount, getStorage = getLocalStorage
}) => {
  try {
    const items = JSON.parse(getStorage().getItem(key));
    const isValidList = Array.isArray(items) && items.length <= maxCount && items.every(isItem);

    return isValidList ? items : [];
  } catch {
    // A blocked storage or a value that is not JSON keeps no list
    return [];
  }
};

/**
 * Keeps a list in the browser for the next visits.
 *
 * @param {Object} params
 * @param {string} params.key - Key of the list in the storage.
 * @param {unknown[]} params.items - Items of the list, written as JSON.
 * @param {() => Storage} [params.getStorage] - Gives the storage, which may throw.
 *   @default () => window.localStorage
 * @returns {boolean} Whether the list was kept: false when the storage is blocked or full, which
 *   keeps the list for this page only.
 */
const writeStoredList = ({ key, items, getStorage = getLocalStorage }) => {
  try {
    getStorage().setItem(key, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
};

export { readStoredList, writeStoredList };
