/**
 * Gives the local storage of the browser. Reading it throws when the browser blocks the storage,
 * as some private modes do.
 *
 * @returns {Storage} The local storage.
 */
const getLocalStorage = () => window.localStorage;

/**
 * Reads a value that the browser keeps between visits, as JSON. The caller checks its shape: a
 * value written by hand or by an older version of the site may be anything.
 *
 * @param {Object} params
 * @param {string} params.key - Key of the value in the storage.
 * @param {() => Storage} [params.getStorage] - Gives the storage, which may throw.
 *   @default () => window.localStorage
 * @returns {unknown} The value, or null when it is missing, is not JSON or the storage is blocked.
 * @example
 * readStoredValue({ key: 'pb-board' }); // { name: 'Funky wah rig', pedals: [] }
 */
const readStoredValue = ({ key, getStorage = getLocalStorage }) => {
  try {
    return JSON.parse(getStorage().getItem(key));
  } catch {
    // A blocked storage or a value that is not JSON keeps nothing
    return null;
  }
};

/**
 * Keeps a value in the browser for the next visits, as JSON.
 *
 * @param {Object} params
 * @param {string} params.key - Key of the value in the storage.
 * @param {unknown} params.value - Value to keep, which JSON can write.
 * @param {() => Storage} [params.getStorage] - Gives the storage, which may throw.
 *   @default () => window.localStorage
 * @returns {boolean} Whether the value was kept: false when the storage is blocked or full, which
 *   keeps the value for this page only.
 */
const writeStoredValue = ({ key, value, getStorage = getLocalStorage }) => {
  try {
    getStorage().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export { readStoredValue, writeStoredValue };
