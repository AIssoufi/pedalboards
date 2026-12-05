// Dependencies
import { createListenerMiddleware } from '@reduxjs/toolkit';

// Services
import { MemberService } from '../../services';

// Redux
import { loadAccount, selectAccount } from '../account/slice';
import { replaceFavourites, selectFavouriteIds, toggleFavourite } from '../favourites/slice';

// Constants
import { ACCOUNT_STATUS } from '../account/constants';

// Utils
import { isPluginId } from '../../utils/plugin-id';

/**
 * Brings the favourites of the browser into the account once the session of a member is read,
 * then shows those of the account: the union, each once, which the API caps at 100. Nothing
 * changes when the API cannot be reached, nor when the visitor changed a favourite meanwhile, whose
 * own request gives the list.
 *
 * @param {ReturnType<typeof loadAccount.fulfilled>} action - Session read, whose payload is the
 *   member or null.
 * @param {import('@reduxjs/toolkit').ListenerEffectAPI} listenerApi - Store of the action.
 * @returns {Promise<void>} Settles once the favourites are in step.
 */
const syncFavouritesOnSignIn = async (action, listenerApi) => {
  if (!action.payload) return;

  const localIds = selectFavouriteIds(listenerApi.getState());
  try {
    const hasLocalIds = localIds.length > 0;
    const ids = hasLocalIds ? (await MemberService.importFavourites(localIds))?.ids : await MemberService.listFavourites();
    const isUnchanged = selectFavouriteIds(listenerApi.getState()) === localIds;
    if (isUnchanged) listenerApi.dispatch(replaceFavourites(ids));
  } catch {
    // The browser keeps its favourites, which the next visit brings to the account
  }
};

/**
 * Adds or removes a favourite in the account of the signed-in member once the heart is clicked,
 * then shows the favourites that the account answers. When the API refuses it, such as past 100
 * favourites, or fails, the favourites of the account replace those of the browser, so that both
 * show the same. A later click makes the answer of an earlier one useless: only the last applies.
 *
 * @param {ReturnType<typeof toggleFavourite>} action - Click on a heart, whose payload is the id
 *   of the plugin.
 * @param {import('@reduxjs/toolkit').ListenerEffectAPI} listenerApi - Store of the action.
 * @returns {Promise<void>} Settles once the account answered.
 */
const syncToggledFavourite = async (action, listenerApi) => {
  const pluginId = action.payload;
  const isSignedIn = selectAccount(listenerApi.getState()).status === ACCOUNT_STATUS.SIGNED_IN;
  if (!isSignedIn || !isPluginId(pluginId)) return;

  listenerApi.cancelActiveListeners();
  const isFavourite = selectFavouriteIds(listenerApi.getState()).includes(pluginId);
  let ids;
  try {
    ids = isFavourite ? await MemberService.addFavourite(pluginId) : await MemberService.removeFavourite(pluginId);
  } catch {
    try {
      ids = await MemberService.listFavourites();
    } catch {
      return;
    }
  }
  if (!listenerApi.signal.aborted) listenerApi.dispatch(replaceFavourites(ids));
};

/**
 * Creates the middleware that keeps the favourites of a signed-in member in step with their
 * account (decision 0017): it imports those of the browser when the session is read, and sends
 * each click on a heart. A signed-out visitor keeps them in the browser only. Each store takes its
 * own middleware, so that the requests of one never cancel those of another.
 *
 * @returns {import('@reduxjs/toolkit').Middleware} The middleware.
 */
const createMemberSyncMiddleware = () => {
  const listener = createListenerMiddleware();
  listener.startListening({ actionCreator: loadAccount.fulfilled, effect: syncFavouritesOnSignIn });
  listener.startListening({ actionCreator: toggleFavourite, effect: syncToggledFavourite });
  return listener.middleware;
};

export { createMemberSyncMiddleware };
