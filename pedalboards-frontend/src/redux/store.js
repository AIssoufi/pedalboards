// Dependencies
import { configureStore } from '@reduxjs/toolkit';

// Constants
import { ACCOUNT_SLICE_NAME } from './account/constants';
import { BOARD_SLICE_NAME } from './board/constants';
import { COMPARE_SLICE_NAME } from './compare/constants';
import { FACETS_SLICE_NAME } from './facets/constants';
import { FAVOURITES_SLICE_NAME } from './favourites/constants';
import { PLUGINS_SLICE_NAME } from './plugins/constants';

// Reducers
import accountReducer from './account/slice';
import boardReducer from './board/slice';
import compareReducer from './compare/slice';
import facetsReducer from './facets/slice';
import favouritesReducer from './favourites/slice';
import pluginsReducer from './plugins/slice';

// Middlewares
import { createMemberSyncMiddleware } from './member-sync';
import { createPersistenceMiddleware } from './persistence';

/**
 * Creates the store of the app. Redux Toolkit adds the thunk middleware, and in development
 * only the checks that the state is never mutated nor holds values that are not serializable. The
 * favourites, the compare selection and the pedalboard start from the browser, which keeps each
 * of their changes, and the favourites of a signed-in member follow their account.
 *
 * @param {Object} [params]
 * @param {Object} [params.preloadedState] - State to start from, for the tests.
 * @returns The store.
 */
const setupStore = ({ preloadedState } = {}) => configureStore({
  reducer: {
    [ACCOUNT_SLICE_NAME]: accountReducer,
    [BOARD_SLICE_NAME]: boardReducer,
    [COMPARE_SLICE_NAME]: compareReducer,
    [FACETS_SLICE_NAME]: facetsReducer,
    [FAVOURITES_SLICE_NAME]: favouritesReducer,
    [PLUGINS_SLICE_NAME]: pluginsReducer
  },
  middleware: getDefaultMiddleware => getDefaultMiddleware()
    .prepend(createMemberSyncMiddleware())
    .concat(createPersistenceMiddleware()),
  preloadedState,
  // The Redux DevTools extension sees the store in development only, never in production
  devTools: import.meta.env.DEV
});

export default setupStore;
