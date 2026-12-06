// Queries of the accounts that the routes of the API need beyond Better Auth, which reads and
// writes the same tables (migrations/0004_create_accounts.sql).
import { DatabaseError } from '../errors.js';
import { listBoards } from './boards.js';
import { hashEmail } from './sign-in-emails.js';

/**
 * Clause that finds the records of Better Auth tied to a member: a sign-in link sent to their
 * address, or a GitHub or Google sign-in that they started to link to their account. Their value
 * is JSON; another value is never matched, rather than failing the query.
 */
const MEMBER_VERIFICATIONS = `CASE WHEN json_valid(value)
	THEN lower(json_extract(value, '$.email')) = lower(?) OR json_extract(value, '$.link.userId') = ?
	ELSE 0 END`;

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

/**
 * Copy of the data that Pedalboards keeps about a member, without the secrets of their sign-in.
 *
 * @typedef {Object} AccountExport
 * @property {{ name: string, email: string, emailVerified: boolean, image: string | null, role: string, createdAt: string, updatedAt: string }} profile
 *   Their account.
 * @property {Array<{ provider: string, providerAccountId: string, providerLogin: string | null, createdAt: string }>} signInMethods
 *   Their GitHub and Google accounts, with their login or address there (null when linked before it
 *   was kept); the sign-in link to their address needs none.
 * @property {Array<{ createdAt: string, expiresAt: string, ipAddress: string | null, userAgent: string | null }>} sessions
 *   Their sessions, on each device.
 * @property {Array<Object>} boards - Their pedalboards, as the boards routes give them.
 * @property {Array<{ pluginId: string, createdAt: string }>} favourites - Their favourite plugins.
 * @property {Array<{ id: string, name: string }>} plugins - The plugins credited to them.
 * @property {Array<Object>} submissions - Every plugin they proposed, approved or not, with the
 *   proposed fields and the answer of the owner; the pictures stay out of the file.
 */

/**
 * Reads everything that Pedalboards keeps about a member, for the copy that they download. The
 * tokens of the sessions and of the GitHub and Google accounts are left out: they are secrets of
 * the sign-in, not data about the member.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @returns {Promise<AccountExport | null>} The data, or null when no account has this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const exportAccount = async ({ db, userId }) => {
	try {
		const [
			{ results: users }, { results: methods }, { results: sessions }, { results: favourites }, { results: plugins },
			{ results: submissions }
		] = await db.batch([
			db.prepare('SELECT name, email, emailVerified, image, role, createdAt, updatedAt FROM users WHERE id = ?').bind(userId),
			db.prepare(`SELECT providerId, accountId, providerLogin, createdAt FROM accounts
				WHERE userId = ? ORDER BY createdAt, id`).bind(userId),
			db.prepare(`SELECT createdAt, expiresAt, ipAddress, userAgent FROM sessions
				WHERE userId = ? ORDER BY createdAt, id`).bind(userId),
			db.prepare('SELECT pluginId, createdAt FROM favourites WHERE userId = ? ORDER BY createdAt, pluginId').bind(userId),
			db.prepare('SELECT id, name FROM plugins WHERE memberId = ? ORDER BY name COLLATE NOCASE, id').bind(userId),
			db.prepare(`SELECT kind, pluginId, fields, imageKey, status, note, createdAt, updatedAt, decidedAt FROM submissions
				WHERE authorId = ? ORDER BY createdAt, id`).bind(userId)
		]);
		const [user] = users;
		if (!user) {
			return null;
		}
		return {
			profile: { ...user, emailVerified: Boolean(user.emailVerified), image: user.image ?? null },
			signInMethods: methods.map(({ providerId, accountId, providerLogin, createdAt }) => ({
				provider: providerId, providerAccountId: accountId, providerLogin: providerLogin ?? null, createdAt
			})),
			sessions: sessions.map(session => ({
				...session, ipAddress: session.ipAddress ?? null, userAgent: session.userAgent ?? null
			})),
			boards: await listBoards({ db, userId }),
			favourites,
			plugins,
			submissions: submissions.map(({ fields, imageKey, note, decidedAt, ...submission }) => ({
				...submission, fields: JSON.parse(fields), hasImage: imageKey !== null, note: note ?? null, decidedAt: decidedAt ?? null
			}))
		};
	} catch (error) {
		if (error instanceof DatabaseError) {
			throw error;
		}
		throw new DatabaseError('The data of the member could not be read', { cause: error });
	}
};

/**
 * Deletes the account of a member at once: its sessions, its GitHub and Google accounts, its
 * pedalboards, its favourites and its proposals go with it (the foreign keys of migrations 0004 to
 * 0006), and so do the sign-in links and the linking sign-ins in progress, and the count of the
 * sign-in emails sent to their address. All of it goes in one transaction, or nothing does. Their
 * approved plugins stay, credited to a former member; the route deletes the proposed pictures.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.userId - Id of the member.
 * @param {string} params.email - Their address.
 * @returns {Promise<boolean>} Whether an account had this id.
 * @throws {DatabaseError} When D1 fails.
 */
export const deleteAccount = async ({ db, userId, email }) => {
	const emailHash = await hashEmail(email);
	try {
		const results = await db.batch([
			db.prepare(`DELETE FROM verifications WHERE ${MEMBER_VERIFICATIONS}`).bind(email, userId),
			db.prepare('DELETE FROM sign_in_emails WHERE emailHash = ?').bind(emailHash),
			db.prepare('DELETE FROM users WHERE id = ?').bind(userId)
		]);
		return results.at(-1).meta.changes > 0;
	} catch (error) {
		throw new DatabaseError('The account could not be deleted', { cause: error });
	}
};
