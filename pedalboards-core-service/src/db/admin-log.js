// The log of the owner (migrations/0007_create_admin_log.sql, and 0008_hide_boards.sql for the
// boards): its rows go in with the change they record, in the same batch, so that a change never
// happens without its row. Nothing here changes or deletes a row: the triggers of the table
// refuse it.
import { DatabaseError } from '../errors.js';

/** Columns of a row of the log, in the order of the inserts */
const LOG_COLUMNS = 'id, createdAt, actorId, action, memberId, submissionId, pluginId, boardId';

/**
 * A row of the log.
 *
 * @typedef {Object} LogEntry
 * @property {string} id - Random id, a UUID.
 * @property {string} createdAt - ISO date of the change.
 * @property {string | null} actorId - Id of the owner who made it, null once their account is gone.
 * @property {string} action - One of LOG_ACTIONS.
 * @property {string | null} memberId - Id of the member it concerns, null once their account is gone.
 * @property {string | null} submissionId - Id of the proposal decided, null once it is gone.
 * @property {string | null} pluginId - Id of the plugin of the proposal.
 * @property {string | null} boardId - Id of the pedalboard hidden or shown again, null once it is
 *   gone.
 */

/**
 * What a row of the log records, before its id and date.
 *
 * @typedef {Object} LogChange
 * @property {string} action - One of LOG_ACTIONS.
 * @property {string} actorId - Id of the owner.
 * @property {string} [memberId] - Id of the member it concerns.
 * @property {string | null} [submissionId] - Id of the proposal decided.
 * @property {string | null} [pluginId] - Id of the plugin of the proposal.
 * @property {string | null} [boardId] - Id of the pedalboard hidden or shown again.
 */

/**
 * Prepares the row of a decision, which goes in only when the statement just before it changed
 * exactly one row: otherwise its action is NULL, which the table refuses, and the whole batch
 * fails with it. A decision on a proposal that changed in between thus writes nothing.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {LogChange} params.change - What the row records.
 * @param {Date} params.now - Time of the change.
 * @returns {D1PreparedStatement} The insert, to run in the batch right after the change.
 */
export const prepareGuardedLogEntry = ({ db, change, now }) => db
	.prepare(`INSERT INTO admin_log (${LOG_COLUMNS}) VALUES (?, ?, ?, CASE WHEN changes() = 1 THEN ? END, ?, ?, ?, ?)`)
	.bind(
		crypto.randomUUID(),
		now.toISOString(),
		change.actorId,
		change.action,
		change.memberId,
		change.submissionId ?? null,
		change.pluginId ?? null,
		change.boardId ?? null
	);

/**
 * Prepares the row of a change of a member, which goes in only while the member still holds the
 * value it replaces: the batch then changes them in the next statement, under the same condition.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {LogChange} params.change - What the row records.
 * @param {string} params.condition - SQL condition on the row of the member in `users`, with `?`
 *   placeholders, such as `role = ?`.
 * @param {unknown[]} params.values - Values of those placeholders.
 * @param {Date} params.now - Time of the change.
 * @returns {D1PreparedStatement} The insert, to run in the batch just before the change.
 */
export const prepareMemberLogEntry = ({ db, change, condition, values, now }) => db
	.prepare(`INSERT INTO admin_log (${LOG_COLUMNS})
		SELECT ?, ?, ?, ?, id, ?, ?, NULL FROM users WHERE id = ? AND ${condition}`)
	.bind(
		crypto.randomUUID(),
		now.toISOString(),
		change.actorId,
		change.action,
		change.submissionId ?? null,
		change.pluginId ?? null,
		change.memberId,
		...values
	);

/**
 * Prepares the row of a pedalboard hidden or shown again, which names its author and goes in only
 * while the board still meets the condition: the batch then changes it in the next statement,
 * under the same condition.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {LogChange} params.change - What the row records, with the id of the board.
 * @param {string} params.condition - SQL condition on the row of the board in `boards`, with `?`
 *   placeholders, such as `hiddenAt IS NULL`.
 * @param {unknown[]} [params.values] - Values of those placeholders.
 * @param {Date} params.now - Time of the change.
 * @returns {D1PreparedStatement} The insert, to run in the batch just before the change.
 */
export const prepareBoardLogEntry = ({ db, change, condition, values = [], now }) => db
	.prepare(`INSERT INTO admin_log (${LOG_COLUMNS})
		SELECT ?, ?, ?, ?, userId, NULL, NULL, id FROM boards WHERE id = ? AND ${condition}`)
	.bind(
		crypto.randomUUID(),
		now.toISOString(),
		change.actorId,
		change.action,
		change.boardId,
		...values
	);

/**
 * Lists the rows of the log that concern a member, the oldest first.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.memberId - Id of the member.
 * @returns {Promise<LogEntry[]>} The rows.
 * @throws {DatabaseError} When D1 fails.
 */
export const listMemberLog = async ({ db, memberId }) => {
	try {
		const { results } = await db.prepare(`SELECT ${LOG_COLUMNS} FROM admin_log WHERE memberId = ? ORDER BY createdAt, rowid`)
			.bind(memberId)
			.all();
		return results;
	} catch (error) {
		throw new DatabaseError('The log could not be read', { cause: error });
	}
};
