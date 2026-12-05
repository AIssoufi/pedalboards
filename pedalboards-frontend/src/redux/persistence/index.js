// Constants
import { PERSISTED_SLICES } from './constants';

// Utils
import { writeStoredValue } from '../../utils/stored-value';

/**
 * Creates the middleware that keeps the favourites, the compare selection and the board in the
 * browser: after each action that changes one of their slices, it writes the value of that slice
 * to localStorage. A blocked or full storage keeps them for this page only.
 *
 * @param {Object} [params]
 * @param {typeof PERSISTED_SLICES} [params.slices] - Slices to keep. @default PERSISTED_SLICES
 * @param {() => Storage} [params.getStorage] - Gives the storage, which may throw.
 *   @default () => window.localStorage
 * @returns {import('@reduxjs/toolkit').Middleware} The middleware.
 */
const createPersistenceMiddleware = ({ slices = PERSISTED_SLICES, getStorage } = {}) => store => next => (action) => {
  const previousState = store.getState();
  const result = next(action);
  const currentState = store.getState();

  slices
    .filter(({ sliceName }) => currentState[sliceName] !== previousState[sliceName])
    .forEach(({ sliceName, storageKey, toStoredValue }) => {
      writeStoredValue({ key: storageKey, value: toStoredValue(currentState[sliceName]), getStorage });
    });

  return result;
};

export { createPersistenceMiddleware };
