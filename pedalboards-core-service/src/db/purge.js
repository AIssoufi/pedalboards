// Daily purge of the sign-in data that no longer serves (decision 0017, issue #304). Better Auth
// deletes an expired row only when it reads it again, which a quiet site may never do: an ended
// session keeps its IP address and browser, an unused sign-in link the address it was sent to, and
// a rate limit record its IP address. The privacy page promises that they go within a day.
import { RATE_LIMIT_RETENTION_MS, SIGN_IN_EMAIL_RETENTION_MS } from '../constants.js';
import { DatabaseError } from '../errors.js';

/**
 * Counts of the rows that a purge deleted, by table.
 *
 * @typedef {Object} PurgeCounts
 * @property {number} sessions - Expired sessions.
 * @property {number} verifications - Expired sign-in links and OAuth states.
 * @property {number} rateLimits - Rate limit records older than the longest window.
 * @property {number} signInEmails - Sign-in emails older than the longest window of their limits.
 */

/**
 * Deletes the expired sessions and verifications, and the rate limit records and sign-in emails
 * that no window counts any more. Better Auth stores its dates as ISO text, which sorts as time
 * does, and the times of the two other tables in milliseconds.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {number} [params.now] - Time of the purge, in milliseconds; now by default.
 * @returns {Promise<PurgeCounts>} The rows deleted from each table.
 * @throws {DatabaseError} When D1 fails; then no table is purged, since D1 runs a batch as one
 *   transaction.
 * @example
 * await purgeExpiredSignInData({ db: env.DB });
 * // { sessions: 2, verifications: 5, rateLimits: 12, signInEmails: 0 }
 */
export const purgeExpiredSignInData = async ({ db, now = Date.now() }) => {
	const nowText = new Date(now).toISOString();
	try {
		const [sessions, verifications, rateLimits, signInEmails] = await db.batch([
			db.prepare('DELETE FROM sessions WHERE expiresAt <= ?').bind(nowText),
			db.prepare('DELETE FROM verifications WHERE expiresAt <= ?').bind(nowText),
			db.prepare('DELETE FROM rate_limits WHERE lastRequest <= ?').bind(now - RATE_LIMIT_RETENTION_MS),
			db.prepare('DELETE FROM sign_in_emails WHERE sentAt <= ?').bind(now - SIGN_IN_EMAIL_RETENTION_MS)
		]);
		return {
			sessions: sessions.meta.changes,
			verifications: verifications.meta.changes,
			rateLimits: rateLimits.meta.changes,
			signInEmails: signInEmails.meta.changes
		};
	} catch (error) {
		throw new DatabaseError('The expired sign-in data could not be purged', { cause: error });
	}
};
