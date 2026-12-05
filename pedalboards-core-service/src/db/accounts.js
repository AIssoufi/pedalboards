// Queries of the accounts that the routes of the API need beyond Better Auth, which reads and
// writes the same tables (migrations/0004_create_accounts.sql).
import { DatabaseError } from '../errors.js';

/**
 * Reads the status of an account.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @returns {Promise<string | null>} Its status, such as `active`, or null when no account has this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const findAccountStatus = async ({ db, userId }) => {
	try {
		const row = await db.prepare('SELECT status FROM users WHERE id = ?').bind(userId).first();
		return row?.status ?? null;
	} catch (error) {
		throw new DatabaseError('The status of the account could not be read', { cause: error });
	}
};

/**
 * Changes the display name of a member.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.name - New display name, already checked.
 * @param {Date} [params.now] - Time of the change; now by default.
 * @returns {Promise<boolean>} Whether an account had this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const updateDisplayName = async ({ db, userId, name, now = new Date() }) => {
	try {
		const { meta } = await db.prepare('UPDATE users SET name = ?, updatedAt = ? WHERE id = ?')
			.bind(name, now.toISOString(), userId)
			.run();
		return meta.changes > 0;
	} catch (error) {
		throw new DatabaseError('The display name could not be changed', { cause: error });
	}
};
