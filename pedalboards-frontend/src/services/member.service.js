// Helpers
import { RequestHelper } from '../helpers';

// Constants
import { DELETE_CONFIRMATION, MEMBER_API_PATH } from './constants';

/**
 * Pedalboard kept in the account of a member, as the API gives it.
 *
 * @typedef {Object} AccountBoard
 * @property {string} id - Id of the pedalboard.
 * @property {string} name - Its name, 1 to 60 characters.
 * @property {Array<{ id: string, isOn: boolean }>} pedals - Its chain, from the guitar to the amp.
 * @property {string} description - Its description, perhaps empty.
 * @property {boolean} isPublic - Whether its page is public.
 * @property {boolean} isHidden - Whether the owner hid its public page from everyone else.
 * @property {string} hiddenReason - Why the owner hid it, blank when it is not hidden.
 * @property {string} slug - Random slug of its public page.
 * @property {string} createdAt - ISO date of its creation.
 * @property {string} updatedAt - ISO date of its last change.
 */

/**
 * Profile of the signed-in member, as the API gives it.
 *
 * @typedef {Object} MemberProfile
 * @property {string} id - Id of their account.
 * @property {string} email - Their address, never shown to others.
 * @property {string} name - Their display name, empty until they choose one.
 * @property {string | null} image - Picture of the account they signed up with, if any.
 * @property {string} role - `member`, `author` or `owner`.
 * @property {string | null} [signInMethod] - How their session was opened: `github`, `google`,
 *   `email`, or null when the API does not know it.
 * @property {number} [pluginCount] - Count of the plugins of the library credited to them.
 */

/**
 * Client of the routes of the signed-in member (decision 0017): their profile, their account,
 * their pedalboards and their favourites, on the origin of the site, which sends the session
 * cookie. Each function resolves
 * the `data` of the answer, and rejects with a `RequestError` when the request gets no usable
 * answer: 401 when signed out, 404 for a pedalboard that is gone, 409 when the account holds as
 * many pedalboards or favourites as it may (see `helpers/request.helper.js`).
 */

// Routes of the pedalboards and of the favourites
const BOARDS_URL = `${MEMBER_API_PATH}/boards`;
const FAVOURITES_URL = `${MEMBER_API_PATH}/favourites`;

/**
 * Reads the data of an answer of the API.
 *
 * @param {Promise<{ data: * }>} answer - Answer of a request.
 * @returns {Promise<*>} Its data.
 */
const readData = answer => answer.then(body => body?.data);

/**
 * Builds the route of one pedalboard.
 *
 * @param {string} id - Id of the pedalboard.
 * @returns {string} The route, such as `/api/me/boards/42`.
 */
const toBoardUrl = id => `${BOARDS_URL}/${encodeURIComponent(id)}`;

/**
 * Builds the route of one favourite.
 *
 * @param {string} pluginId - Id of the plugin.
 * @returns {string} The route, such as `/api/me/favourites/abgate`.
 */
const toFavouriteUrl = pluginId => `${FAVOURITES_URL}/${encodeURIComponent(pluginId)}`;

/**
 * Lists the pedalboards of the member, the last changed first.
 *
 * @returns {Promise<AccountBoard[]>} The pedalboards.
 */
const listBoards = () => readData(RequestHelper.get(BOARDS_URL));

/**
 * Saves a new pedalboard in the account, private.
 *
 * @param {{ name: string, pedals: Array<{ id: string, isOn: boolean }> }} board - Its name and
 *   its chain.
 * @returns {Promise<AccountBoard>} The pedalboard, with its id.
 */
const createBoard = ({ name, pedals }) => readData(RequestHelper.post({ url: BOARDS_URL, body: { name, pedals } }));

/**
 * Changes a pedalboard of the account.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the pedalboard.
 * @param {Partial<Pick<AccountBoard, 'name' | 'pedals' | 'description' | 'isPublic'>>} params.changes
 *   Fields to change.
 * @returns {Promise<AccountBoard>} The pedalboard once changed.
 */
const updateBoard = ({ id, changes }) => readData(RequestHelper.send({ url: toBoardUrl(id), method: 'PATCH', body: changes }));

/**
 * Deletes a pedalboard of the account, and its public page with it.
 *
 * @param {string} id - Id of the pedalboard.
 * @returns {Promise<void>} Settles once it is gone.
 */
const deleteBoard = id => RequestHelper.send({ url: toBoardUrl(id), method: 'DELETE' }).then(() => undefined);

/**
 * Adds pedalboards kept in the browser to the account, apart from those it holds with the same
 * name and chain.
 *
 * @param {Array<{ name: string, pedals: Array<{ id: string, isOn: boolean }> }>} boards - The
 *   pedalboards, 1 to 20.
 * @returns {Promise<{ added: number, boards: AccountBoard[] }>} How many it added, and the
 *   pedalboards of the account.
 */
const importBoards = boards => readData(RequestHelper.post({ url: `${BOARDS_URL}/import`, body: { boards } }));

/**
 * Lists the favourites of the member, the oldest first.
 *
 * @returns {Promise<string[]>} The ids of the plugins.
 */
const listFavourites = () => readData(RequestHelper.get(FAVOURITES_URL));

/**
 * Adds a plugin to the favourites of the member.
 *
 * @param {string} pluginId - Id of the plugin.
 * @returns {Promise<string[]>} The ids of the favourites once added.
 */
const addFavourite = pluginId => readData(RequestHelper.send({ url: toFavouriteUrl(pluginId), method: 'PUT' }));

/**
 * Removes a plugin from the favourites of the member.
 *
 * @param {string} pluginId - Id of the plugin.
 * @returns {Promise<string[]>} The ids of the favourites once removed.
 */
const removeFavourite = pluginId => readData(RequestHelper.send({ url: toFavouriteUrl(pluginId), method: 'DELETE' }));

/**
 * Adds the favourites kept in the browser to those of the member, each once.
 *
 * @param {string[]} ids - Ids of the plugins, up to 100.
 * @returns {Promise<{ added: number, ids: string[] }>} How many it added, and the favourites of
 *   the account.
 */
const importFavourites = ids => readData(RequestHelper.post({ url: `${FAVOURITES_URL}/import`, body: { ids } }));

/**
 * Reads the profile of the member.
 *
 * @returns {Promise<MemberProfile>} Their profile.
 */
const getProfile = () => readData(RequestHelper.get(MEMBER_API_PATH));

/**
 * Changes the display name of the member.
 *
 * @param {string} name - Their new name, 1 to 50 characters.
 * @returns {Promise<MemberProfile>} Their profile once changed, rejected with a 400 for a name
 *   that the API refuses.
 */
const updateDisplayName = name => readData(RequestHelper.send({ url: MEMBER_API_PATH, method: 'PATCH', body: { name } }));

/**
 * Deletes the account of the member at once, with their pedalboards and their favourites, and
 * ends their session.
 *
 * @returns {Promise<void>} Resolved once deleted, rejected with a 403 for the owner.
 */
const deleteAccount = () => RequestHelper.send({
  url: MEMBER_API_PATH, method: 'DELETE', body: { confirmation: DELETE_CONFIRMATION }
}).then(() => undefined);

export {
  addFavourite,
  createBoard,
  deleteAccount,
  deleteBoard,
  getProfile,
  importBoards,
  importFavourites,
  listBoards,
  listFavourites,
  removeFavourite,
  updateBoard,
  updateDisplayName
};
