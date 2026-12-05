// Helpers
import { RequestHelper } from '../helpers';

// Constants
import { MEMBER_API_PATH } from './constants';

/**
 * Pedalboard kept in the account of a member, as the API gives it.
 *
 * @typedef {Object} AccountBoard
 * @property {string} id - Id of the pedalboard.
 * @property {string} name - Its name, 1 to 60 characters.
 * @property {Array<{ id: string, isOn: boolean }>} pedals - Its chain, from the guitar to the amp.
 * @property {string} description - Its description, perhaps empty.
 * @property {boolean} isPublic - Whether its page is public.
 * @property {string} slug - Random slug of its public page.
 * @property {string} createdAt - ISO date of its creation.
 * @property {string} updatedAt - ISO date of its last change.
 */

/**
 * Client of the routes of the signed-in member (decision 0017): their pedalboards and their
 * favourites, on the origin of the site, which sends the session cookie. Each function resolves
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

export {
  addFavourite,
  createBoard,
  deleteBoard,
  importBoards,
  importFavourites,
  listBoards,
  listFavourites,
  removeFavourite,
  updateBoard
};
