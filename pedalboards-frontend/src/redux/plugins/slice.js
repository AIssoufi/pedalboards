// Dependencies
import {
  createAsyncThunk, createSelector, createSlice, miniSerializeError
} from '@reduxjs/toolkit';

// Services
import { PedalboardService } from '../../services';

// Constants
import { LOAD_STATUS, PLUGINS_SLICE_NAME } from './constants';

// Utils
import { toPluginsPage } from './utils';

/**
 * State of the plugins page: the plugins of the page shown, the query string they answer, the
 * number of pages and of plugins of the results, where their loading stands, and the message and
 * the HTTP status of its last failure.
 *
 * @typedef {Object} PluginsState
 * @property {Object[]} plugins - Plugins of the page shown.
 * @property {string|null} heldSearch - Query string of the URL that `plugins` answer, null before
 *   the first answer, or when the request named no URL.
 * @property {number} pageCount - Number of pages of the results.
 * @property {number} pluginCount - Number of plugins of the results, on all their pages.
 * @property {string} status - One of LOAD_STATUS.
 * @property {string|null} error - Message of the failed request, null otherwise.
 * @property {number|null} errorStatus - HTTP status that the failed request got, null without an
 *   answer, such as when the network fails, or without a failure.
 * @property {string|null} requestId - Id of the request whose answer the state waits for.
 */

/** @type {PluginsState} */
const initialState = {
  plugins: [],
  heldSearch: null,
  pageCount: 0,
  pluginCount: 0,
  status: LOAD_STATUS.IDLE,
  error: null,
  errorStatus: null,
  requestId: null
};

/**
 * Serializes the error of a failed request as Redux Toolkit does, keeping its HTTP status, which
 * the error state of the catalogue shows.
 *
 * @param {unknown} error - Error thrown by the request, a `RequestError` of the service.
 * @returns {Object} The serialized error, with `status` set to a number or null.
 */
const serializeRequestError = error => ({
  ...miniSerializeError(error),
  status: Number.isInteger(error?.status) ? error.status : null
});

/**
 * Loads a page of the plugins that a query of the catalogue shows: all of them, or those of its
 * search and filters, in its sort.
 *
 * @param {Object} params
 * @param {Partial<import('../../utils/catalogue-query').CatalogueQuery>} [params.query] - Query of
 *   the catalogue, whose page is the page to load.
 * @param {number} params.pageSize - Number of plugins on each page.
 * @param {string} [params.search] - Query string of the URL asking for them, which the store keeps
 *   with the answer, so that `selectPluginsPage` can tell the list of that URL is held.
 * @returns The thunk, whose fulfilled action holds the page read by `toPluginsPage`, and whose
 *   rejected action holds the HTTP status of the failure in `error.status`.
 */
const loadPlugins = createAsyncThunk(
  `${PLUGINS_SLICE_NAME}/load`,
  async ({ query, pageSize }) => {
    const answer = await PedalboardService.findPlugins({ query, pageSize });

    return toPluginsPage(answer);
  },
  { serializeError: serializeRequestError }
);

// Only the answer of the last request changes the state: a late one for an older search is lost
const isCurrentRequest = ({ state, action }) => action.meta.requestId === state.requestId;

const pluginsSlice = createSlice({
  name: PLUGINS_SLICE_NAME,
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadPlugins.pending, (state, action) => {
        state.status = LOAD_STATUS.LOADING;
        state.error = null;
        state.errorStatus = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadPlugins.fulfilled, (state, action) => {
        if (!isCurrentRequest({ state, action })) return;

        state.plugins = action.payload.plugins;
        state.heldSearch = action.meta.arg.search ?? null;
        state.pageCount = action.payload.pageCount;
        state.pluginCount = action.payload.pluginCount;
        state.status = LOAD_STATUS.SUCCEEDED;
        state.requestId = null;
      })
      .addCase(loadPlugins.rejected, (state, action) => {
        if (!isCurrentRequest({ state, action })) return;

        // The page left or changed its search: no answer is awaited any more, and none failed
        const isAborted = action.meta.aborted;
        state.status = isAborted ? LOAD_STATUS.IDLE : LOAD_STATUS.FAILED;
        state.error = isAborted ? null : action.error.message ?? null;
        state.errorStatus = isAborted ? null : action.error.status ?? null;
        state.requestId = null;
      });
  }
});

/**
 * Reads what the plugins page shows from the store. The list of a URL the store still holds, as
 * when the visitor comes back from a plugin, stays on screen while it reloads, with no loader and
 * no failure: the page keeps its height, so the browser can restore the scroll position.
 *
 * @param {Object} params
 * @param {Object} params.rootState - State of the store.
 * @param {string} [params.search] - Query string of the URL shown.
 * @returns {{
 *   plugins: Object[], pageCount: number, pluginCount: number, isLoading: boolean,
 *   hasFailed: boolean, errorStatus: number | null
 * }} The plugins, the numbers of pages and of plugins, whether the page shows the loader (a list
 * that is not held is loading, or none was asked yet), whether it shows the failure of its last
 * request, and the HTTP status of that failure, null without an answer or a failure shown.
 */
const selectPluginsPage = createSelector(
  [({ rootState }) => rootState[PLUGINS_SLICE_NAME], ({ search }) => search],
  ({
    plugins, heldSearch, pageCount, pluginCount, status, errorStatus
  }, search) => {
    const isListHeld = heldSearch !== null && heldSearch === search;
    const isWaiting = status === LOAD_STATUS.IDLE || status === LOAD_STATUS.LOADING;
    const hasFailed = !isListHeld && status === LOAD_STATUS.FAILED;

    return {
      plugins,
      pageCount,
      pluginCount,
      isLoading: !isListHeld && isWaiting,
      hasFailed,
      errorStatus: hasFailed ? errorStatus ?? null : null
    };
  }
);

export { initialState, loadPlugins, selectPluginsPage };
export default pluginsSlice.reducer;
