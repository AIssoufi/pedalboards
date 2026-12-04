// Dependencies
import { createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';

// Services
import { PedalboardService } from '../../services';

// Constants
import { LOAD_STATUS } from '../plugins/constants';
import { FACETS_SLICE_NAME } from './constants';

// Utils
import { toFacets } from './utils';

/** State of the facets: nothing loaded yet. */
const initialState = {
  brands: [],
  categories: [],
  status: LOAD_STATUS.IDLE
};

/**
 * Loads the brands and the categories of the plugins, which the filters of the catalogue list.
 * They change only with the data of the API, so a load that ran or runs is not started again.
 *
 * @returns The thunk, whose fulfilled action holds the facets read by `toFacets`.
 */
const loadFacets = createAsyncThunk(
  `${FACETS_SLICE_NAME}/load`,
  async () => toFacets(await PedalboardService.getFacets()),
  {
    condition: (_, { getState }) => {
      const { status } = getState()[FACETS_SLICE_NAME];
      return status === LOAD_STATUS.IDLE || status === LOAD_STATUS.FAILED;
    }
  }
);

const facetsSlice = createSlice({
  name: FACETS_SLICE_NAME,
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadFacets.pending, (state) => {
        state.status = LOAD_STATUS.LOADING;
      })
      .addCase(loadFacets.fulfilled, (state, action) => {
        state.brands = action.payload.brands;
        state.categories = action.payload.categories;
        state.status = LOAD_STATUS.SUCCEEDED;
      })
      .addCase(loadFacets.rejected, (state) => {
        state.status = LOAD_STATUS.FAILED;
      });
  }
});

/**
 * Selects the facets of the store for the filters, the same object while they do not change.
 *
 * @param {Object} rootState - State of the store.
 * @returns {{ brands: Array<import('./utils').Facet>, categories: Array<import('./utils').Facet>,
 *   isLoading: boolean, hasFailed: boolean }} The facets, and whether they load or failed to.
 */
const selectFacets = createSelector(
  [rootState => rootState[FACETS_SLICE_NAME]],
  ({ brands, categories, status }) => ({
    brands,
    categories,
    isLoading: status === LOAD_STATUS.IDLE || status === LOAD_STATUS.LOADING,
    hasFailed: status === LOAD_STATUS.FAILED
  })
);

export { initialState, loadFacets, selectFacets };
export default facetsSlice.reducer;
