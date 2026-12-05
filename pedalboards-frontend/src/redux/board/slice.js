// Dependencies
import { createSelector, createSlice } from '@reduxjs/toolkit';

// Constants
import { BOARD_SLICE_NAME, BOARD_STORAGE_KEY, MAX_BOARD_PEDAL_COUNT } from './constants';

// Utils
import { isPluginId } from '../../utils/plugin-id';
import { readStoredValue } from '../../utils/stored-value';
import { toAccountId, toBoardName, toBoardState } from './utils';

/**
 * Reads the pedalboard that the browser keeps: a new one, empty and with the default name, when
 * the stored value is missing or corrupted, without its invalid pedals otherwise.
 *
 * @returns {import('./utils').BoardState} The state of a new store.
 */
const readStoredBoard = () => toBoardState(readStoredValue({ key: BOARD_STORAGE_KEY }));

/**
 * Finds the place of a pedal in the chain.
 *
 * @param {Object} params
 * @param {import('./utils').BoardState} params.state - State of the board.
 * @param {unknown} params.id - Id of the plugin of the pedal.
 * @returns {number} Its index, or -1 when the chain lacks it.
 */
const findPedalIndex = ({ state, id }) => state.pedals.findIndex(pedal => pedal.id === id);

const boardSlice = createSlice({
  name: BOARD_SLICE_NAME,
  // Read when the store is created, so that the badge of the header shows on the first render
  initialState: readStoredBoard,
  reducers: {
    /** Names the pedalboard, cut to MAX_BOARD_NAME_LENGTH. A value that is not a text changes nothing. */
    renameBoard: (state, action) => {
      const name = toBoardName(action.payload);
      if (name !== null) state.name = name;
    },
    /**
     * Adds a plugin at the end of the chain, on, or takes it out when the chain holds it: the
     * "Add to board" buttons. A full chain or a value that is not an id changes nothing.
     */
    toggleBoardPedal: (state, action) => {
      const id = action.payload;
      if (!isPluginId(id)) return;

      const index = findPedalIndex({ state, id });
      const isOnBoard = index !== -1;
      if (isOnBoard) {
        state.pedals.splice(index, 1);
        return;
      }

      const isFull = state.pedals.length >= MAX_BOARD_PEDAL_COUNT;
      if (!isFull) state.pedals.push({ id, isOn: true });
    },
    /** Takes a plugin out of the chain. An id that the chain lacks changes nothing. */
    removeBoardPedal: (state, action) => {
      state.pedals = state.pedals.filter(pedal => pedal.id !== action.payload);
    },
    /**
     * Moves a pedal of the chain by some places, -1 for one earlier and 1 for one later. A move
     * past an end, or of a pedal that the chain lacks, changes nothing.
     */
    moveBoardPedal: (state, action) => {
      const { id, offset } = action.payload ?? {};
      const index = findPedalIndex({ state, id });
      const target = index + offset;
      const canMove = index !== -1 && Number.isInteger(offset) && target >= 0 && target < state.pedals.length;
      if (!canMove) return;

      const [pedal] = state.pedals.splice(index, 1);
      state.pedals.splice(target, 0, pedal);
    },
    /** Bypasses a pedal that is on, or turns on a bypassed one. */
    togglePedalBypass: (state, action) => {
      const pedal = state.pedals.find(({ id }) => id === action.payload);
      if (pedal) pedal.isOn = !pedal.isOn;
    },
    /**
     * Replaces the pedalboard with another, without its invalid pedals: a shared one, which only
     * the browser keeps, a pedalboard of the account with its `accountId`, or a new one without a
     * payload.
     */
    replaceBoard: (_state, action) => toBoardState(action.payload),
    /**
     * Links the pedalboard to its copy in the account, once saved there, so that saving it again
     * changes that copy. A value that is not an id unlinks it.
     */
    linkBoardToAccount: (state, action) => {
      state.accountId = toAccountId(action.payload);
    }
  }
});

/**
 * Reads the pedalboard.
 *
 * @param {Object} rootState - State of the store.
 * @returns {import('./utils').BoardState} Its name, its chain and the id of its account copy.
 */
const selectBoard = rootState => rootState[BOARD_SLICE_NAME];

/**
 * Reads the ids of the pedals of the chain, the same list while the chain holds the same plugins.
 *
 * @param {Object} rootState - State of the store.
 * @returns {string[]} The ids, in the order of the chain.
 */
const selectBoardPedalIds = createSelector([rootState => selectBoard(rootState).pedals], pedals => pedals.map(({ id }) => id));

/**
 * Reads the number of pedals of the chain, which the badge of the header shows.
 *
 * @param {Object} rootState - State of the store.
 * @returns {number} The number of pedals.
 */
const selectBoardPedalCount = rootState => selectBoard(rootState).pedals.length;

export const {
  linkBoardToAccount,
  moveBoardPedal,
  removeBoardPedal,
  renameBoard,
  replaceBoard,
  toggleBoardPedal,
  togglePedalBypass
} = boardSlice.actions;
export {
  readStoredBoard, selectBoard, selectBoardPedalCount, selectBoardPedalIds
};
export default boardSlice.reducer;
