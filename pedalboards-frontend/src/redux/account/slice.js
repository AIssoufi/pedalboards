// Dependencies
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

// Services
import { AccountService } from '../../services';

// Constants
import { ACCOUNT_SLICE_NAME, ACCOUNT_STATUS } from './constants';

// Utils
import { toMember } from './utils';

/**
 * State of the session of the visitor: where its reading stands, and the member signed in.
 *
 * @typedef {Object} AccountState
 * @property {string} status - One of ACCOUNT_STATUS.
 * @property {import('./utils').Member | null} member - Member signed in, null otherwise.
 */

/** @type {AccountState} */
const initialState = {
  status: ACCOUNT_STATUS.UNKNOWN,
  member: null
};

/**
 * Reads the session of the visitor once: a second call while the first runs does nothing.
 *
 * @returns The thunk, whose fulfilled action holds the member, or null when signed out.
 */
const loadAccount = createAsyncThunk(
  `${ACCOUNT_SLICE_NAME}/load`,
  async () => {
    const session = await AccountService.getSession();

    return toMember(session?.user);
  },
  { condition: (_, { getState }) => getState()[ACCOUNT_SLICE_NAME]?.status !== ACCOUNT_STATUS.LOADING }
);

/**
 * Ends the session of the member.
 *
 * @returns The thunk, fulfilled once the API ended the session, rejected when it could not.
 */
const signOutAccount = createAsyncThunk(`${ACCOUNT_SLICE_NAME}/signOut`, async () => {
  await AccountService.signOut();
});

const accountSlice = createSlice({
  name: ACCOUNT_SLICE_NAME,
  initialState,
  reducers: {
    /**
     * Shows the new display name of the member, once the API changed it. A blank name changes
     * nothing, as the API refuses one.
     *
     * @param {AccountState} state - State of the session.
     * @param {{ payload: string }} action - The new name.
     */
    memberRenamed: (state, action) => {
      const name = typeof action.payload === 'string' ? action.payload.trim() : '';
      const canRename = state.member !== null && name !== '';
      if (!canRename) return;
      state.member.name = name;
      state.member.hasDisplayName = true;
    },
    /**
     * Forgets the member once the API deleted their account, which also ended their session.
     *
     * @param {AccountState} state - State of the session.
     */
    accountDeleted: (state) => {
      state.member = null;
      state.status = ACCOUNT_STATUS.SIGNED_OUT;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadAccount.pending, (state) => {
        state.status = ACCOUNT_STATUS.LOADING;
      })
      .addCase(loadAccount.fulfilled, (state, action) => {
        state.member = action.payload;
        state.status = action.payload ? ACCOUNT_STATUS.SIGNED_IN : ACCOUNT_STATUS.SIGNED_OUT;
      })
      // Without an answer, nobody can be signed in: the site offers to sign in
      .addCase(loadAccount.rejected, (state) => {
        state.member = null;
        state.status = ACCOUNT_STATUS.SIGNED_OUT;
      })
      .addCase(signOutAccount.fulfilled, (state) => {
        state.member = null;
        state.status = ACCOUNT_STATUS.SIGNED_OUT;
      });
  }
});

/**
 * Reads the session of the visitor from the store.
 *
 * @param {Object} rootState - State of the store.
 * @returns {AccountState} Where its reading stands, and the member signed in.
 */
const selectAccount = rootState => rootState[ACCOUNT_SLICE_NAME];

const { accountDeleted, memberRenamed } = accountSlice.actions;

export {
  accountDeleted, initialState, loadAccount, memberRenamed, selectAccount, signOutAccount
};
export default accountSlice.reducer;
