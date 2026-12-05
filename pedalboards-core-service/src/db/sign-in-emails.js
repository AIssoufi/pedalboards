// Rate limit of the sign-in emails by address (decision 0017): the rate limits of Better Auth count
// the requests of an IP address, so a script with many addresses of its own could still make the
// site email one person over and over. The table keeps the SHA-256 of each address, never the
// address itself, and only for the longest window.
import { SIGN_IN_EMAIL_LIMITS, SIGN_IN_EMAIL_RETENTION_MS } from '../constants.js';
import { DatabaseError } from '../errors.js';

/**
 * Gives the SHA-256 of an email address, in lower case and without its surrounding spaces, as
 * hexadecimal text.
 *
 * @param {string} email - Email address, such as `Someone@Example.com`.
 * @returns {Promise<string>} Its hash, 64 hexadecimal characters.
 */
export const hashEmail = async email => {
	const bytes = new TextEncoder().encode(String(email).trim().toLowerCase());
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * Tells whether the sends of an address stay under every limit, the new one included.
 *
 * @param {Object} params
 * @param {number[]} params.sentAt - Times of the earlier sends of the address, in milliseconds.
 * @param {number} params.now - Time of the new send, in milliseconds.
 * @param {ReadonlyArray<{ windowMs: number, max: number }>} [params.limits] - Most sends of each window.
 * @returns {boolean} Whether the new send is allowed.
 */
export const isUnderSignInEmailLimits = ({ sentAt, now, limits = SIGN_IN_EMAIL_LIMITS }) => limits.every(
	({ windowMs, max }) => sentAt.filter(time => now - time < windowMs).length < max
);

/**
 * Records a sign-in email to an address when its limits allow it: it deletes the sends older than
 * the longest window, reads those of the address, and adds the new one.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {string} params.email - Address that the link goes to.
 * @param {number} [params.now] - Time of the send, in milliseconds; now by default.
 * @returns {Promise<boolean>} Whether the email may go: false when a limit is reached.
 * @throws {DatabaseError} When D1 fails.
 */
export const recordSignInEmail = async ({ db, email, now = Date.now() }) => {
	const emailHash = await hashEmail(email);
	try {
		const [, { results }] = await db.batch([
			db.prepare('DELETE FROM sign_in_emails WHERE sentAt <= ?').bind(now - SIGN_IN_EMAIL_RETENTION_MS),
			db.prepare('SELECT sentAt FROM sign_in_emails WHERE emailHash = ?').bind(emailHash)
		]);
		const sentAt = results.map(row => row.sentAt);
		if (!isUnderSignInEmailLimits({ sentAt, now })) {
			return false;
		}
		await db.prepare('INSERT INTO sign_in_emails (emailHash, sentAt) VALUES (?, ?)').bind(emailHash, now).run();
		return true;
	} catch (error) {
		throw new DatabaseError('The sign-in emails could not be counted', { cause: error });
	}
};

