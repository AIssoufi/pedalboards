import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { DatabaseError } from '../errors.js';
import { purgeExpiredSignInData } from './purge.js';

const { DB: db } = env;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 11, 6, 3);
const USER_ID = 'purge-user';

// Better Auth stores its dates as ISO text
const toIso = time => new Date(time).toISOString();

/**
 * Adds a session of the test member that ends at a time.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the session, also its token.
 * @param {number} params.expiresAt - End of the session, in milliseconds.
 */
const addSession = ({ id, expiresAt }) => db.prepare(`INSERT INTO sessions
	(id, expiresAt, token, createdAt, updatedAt, ipAddress, userAgent, userId)
	VALUES (?, ?, ?, ?, ?, '192.0.2.1', 'Test browser', ?)`)
	.bind(id, toIso(expiresAt), id, toIso(NOW - 30 * DAY), toIso(NOW - 30 * DAY), USER_ID).run();

/**
 * Adds a sign-in link that ends at a time.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the link.
 * @param {number} params.expiresAt - End of the link, in milliseconds.
 */
const addVerification = ({ id, expiresAt }) => db.prepare(`INSERT INTO verifications
	(id, identifier, value, expiresAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)`)
	.bind(id, `hash-${id}`, '{"email":"lea@accounts.test"}', toIso(expiresAt), toIso(NOW), toIso(NOW)).run();

/**
 * Adds a rate limit record of an IP address.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the record.
 * @param {number} params.lastRequest - Time of its last request, in milliseconds.
 */
const addRateLimit = ({ id, lastRequest }) => db.prepare(`INSERT INTO rate_limits
	(id, key, count, lastRequest) VALUES (?, ?, 1, ?)`).bind(id, `192.0.2.${id}|/sign-in/magic-link`, lastRequest).run();

/**
 * Adds a sign-in email sent at a time.
 *
 * @param {number} sentAt - Time of the send, in milliseconds.
 */
const addSignInEmail = sentAt => db.prepare('INSERT INTO sign_in_emails (emailHash, sentAt) VALUES (?, ?)')
	.bind(`hash-${sentAt}`, sentAt).run();

// Ids of the rows that stay in a table
const readIds = async ({ table, column = 'id' }) => {
	const { results } = await db.prepare(`SELECT ${column} AS id FROM ${table} ORDER BY ${column}`).all();
	return results.map(row => row.id);
};

const cleanTables = () => db.batch([
	db.prepare('DELETE FROM users WHERE id = ?').bind(USER_ID),
	db.prepare('DELETE FROM verifications'),
	db.prepare('DELETE FROM rate_limits'),
	db.prepare('DELETE FROM sign_in_emails')
]);

beforeEach(async () => {
	await cleanTables();
	await db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
		VALUES (?, 'Léa', 'purge@accounts.test', 1, ?, ?)`).bind(USER_ID, toIso(NOW), toIso(NOW)).run();
});

afterEach(cleanTables);

describe('purgeExpiredSignInData', () => {
	it('deletes the ended sessions and keeps the live ones', async () => {
		await addSession({ id: 'ended', expiresAt: NOW - DAY });
		await addSession({ id: 'ending-now', expiresAt: NOW });
		await addSession({ id: 'live', expiresAt: NOW + 1 });

		const counts = await purgeExpiredSignInData({ db, now: NOW });

		expect(counts.sessions).toBe(2);
		expect(await readIds({ table: 'sessions' })).toEqual(['live']);
	});

	it('deletes the expired sign-in links and keeps those still usable', async () => {
		await addVerification({ id: 'unused', expiresAt: NOW - 10 * MINUTE });
		await addVerification({ id: 'usable', expiresAt: NOW + 10 * MINUTE });

		const counts = await purgeExpiredSignInData({ db, now: NOW });

		expect(counts.verifications).toBe(1);
		expect(await readIds({ table: 'verifications' })).toEqual(['usable']);
	});

	it('deletes the rate limit records older than an hour', async () => {
		await addRateLimit({ id: '1', lastRequest: NOW - DAY });
		await addRateLimit({ id: '2', lastRequest: NOW - HOUR });
		await addRateLimit({ id: '3', lastRequest: NOW - HOUR + 1 });

		const counts = await purgeExpiredSignInData({ db, now: NOW });

		expect(counts.rateLimits).toBe(2);
		expect(await readIds({ table: 'rate_limits' })).toEqual(['3']);
	});

	it('deletes the sign-in emails older than an hour', async () => {
		await addSignInEmail(NOW - 2 * HOUR);
		await addSignInEmail(NOW - HOUR);
		await addSignInEmail(NOW - MINUTE);

		const counts = await purgeExpiredSignInData({ db, now: NOW });

		expect(counts.signInEmails).toBe(2);
		expect(await readIds({ table: 'sign_in_emails', column: 'sentAt' })).toEqual([NOW - MINUTE]);
	});

	it('counts nothing on empty tables', async () => {
		expect(await purgeExpiredSignInData({ db, now: NOW })).toEqual({
			sessions: 0, verifications: 0, rateLimits: 0, signInEmails: 0
		});
	});

	it('purges at the present time by default', async () => {
		await addVerification({ id: 'long-gone', expiresAt: Date.now() - DAY });
		await addVerification({ id: 'far-ahead', expiresAt: Date.now() + DAY });

		await purgeExpiredSignInData({ db });

		expect(await readIds({ table: 'verifications' })).toEqual(['far-ahead']);
	});

	it('raises a DatabaseError when D1 fails', async () => {
		const failingDb = {
			prepare: () => ({ bind: () => ({}) }),
			batch: () => Promise.reject(new Error('D1 is down'))
		};

		await expect(purgeExpiredSignInData({ db: failingDb, now: NOW })).rejects.toBeInstanceOf(DatabaseError);
	});
});
