// Queries of the favourite plugins of the members (migrations/0005_create_boards_and_favourites.sql).
import { MAX_FAVOURITES } from '../constants.js';
import { DatabaseError, LimitReachedError } from '../errors.js';

/**
 * Builds the statement that adds a favourite, unless the member has it already or holds
 * MAX_FAVOURITES.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.pluginId - Id of the plugin.
 * @param {string} params.date - ISO date of the addition.
 * @returns {D1PreparedStatement} The statement.
 */
const prepareAddition = ({ db, userId, pluginId, date }) => db.prepare(`INSERT OR IGNORE INTO favourites (userId, pluginId, createdAt)
	SELECT ?, ?, ?
	WHERE (SELECT COUNT(*) FROM favourites WHERE userId = ?) < ?`)
	.bind(userId, pluginId, date, userId, MAX_FAVOURITES);

/**
 * Lists the favourites of a member, the oldest first, as the site keeps them.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @returns {Promise<string[]>} The ids of the plugins.
 * @throws {DatabaseError} When D1 fails.
 */
export const listFavourites = async ({ db, userId }) => {
	try {
		const { results } = await db.prepare('SELECT pluginId FROM favourites WHERE userId = ? ORDER BY createdAt, rowid')
			.bind(userId)
			.all();
		return results.map(row => row.pluginId);
	} catch (error) {
		throw new DatabaseError('The favourites could not be read', { cause: error });
	}
};

/**
 * Adds a plugin to the favourites of a member; a favourite already there stays as it is.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.pluginId - Id of the plugin, already checked.
 * @param {Date} [params.now] - Time of the addition; now by default.
 * @returns {Promise<void>} Settles once the plugin is a favourite.
 * @throws {LimitReachedError} When the member holds MAX_FAVOURITES other favourites.
 * @throws {DatabaseError} When D1 fails.
 */
export const addFavourite = async ({ db, userId, pluginId, now = new Date() }) => {
	let isFavourite;
	try {
		const { meta } = await prepareAddition({ db, userId, pluginId, date: now.toISOString() }).run();
		isFavourite = meta.changes > 0 || await db.prepare('SELECT 1 FROM favourites WHERE userId = ? AND pluginId = ?')
			.bind(userId, pluginId)
			.first() !== null;
	} catch (error) {
		throw new DatabaseError('The favourite could not be added', { cause: error });
	}
	if (!isFavourite) {
		throw new LimitReachedError(`An account holds ${MAX_FAVOURITES} favourites at most`);
	}
};

/**
 * Removes a plugin from the favourites of a member, if it is one.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.pluginId - Id of the plugin.
 * @returns {Promise<void>} Settles once the plugin is not a favourite.
 * @throws {DatabaseError} When D1 fails.
 */
export const removeFavourite = async ({ db, userId, pluginId }) => {
	try {
		await db.prepare('DELETE FROM favourites WHERE userId = ? AND pluginId = ?').bind(userId, pluginId).run();
	} catch (error) {
		throw new DatabaseError('The favourite could not be removed', { cause: error });
	}
};

/**
 * Adds the favourites that the browser kept to those of a member, in their order, each once, until
 * the account holds MAX_FAVOURITES: importing twice adds nothing twice.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string[]} params.ids - Ids of the plugins, already checked.
 * @param {Date} [params.now] - Time of the import; now by default.
 * @returns {Promise<number>} The number of favourites added.
 * @throws {DatabaseError} When D1 fails.
 */
export const importFavourites = async ({ db, userId, ids, now = new Date() }) => {
	if (ids.length === 0) return 0;
	const date = now.toISOString();
	try {
		const results = await db.batch(ids.map(pluginId => prepareAddition({ db, userId, pluginId, date })));
		return results.reduce((added, { meta }) => added + meta.changes, 0);
	} catch (error) {
		throw new DatabaseError('The favourites could not be imported', { cause: error });
	}
};
