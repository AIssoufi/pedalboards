import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { DatabaseError } from '../errors.js';
import {
	deleteAccount, exportAccount, findAccountStatus, updateDisplayName
} from './accounts.js';
import { hashEmail } from './sign-in-emails.js';

const { DB: db } = env;

const USER_ID = 'account-of-the-tests';
const EMAIL = 'lea@db-accounts.test';
const OTHER_ID = 'other-account-of-the-tests';
const OTHER_EMAIL = 'max@db-accounts.test';
const CREATED_AT = '2026-12-01T10:00:00.000Z';
const LATER = '2026-12-02T10:00:00.000Z';
const EXPIRES_AT = '2026-12-31T10:00:00.000Z';

/** A database whose queries all fail */
const failingDb = {
	prepare: () => ({
		bind: () => ({
			first: async () => { throw new Error('D1 down'); },
			run: async () => { throw new Error('D1 down'); }
		})
	}),
	batch: async () => { throw new Error('D1 down'); }
};

/**
 * Gives a member everything that an account holds: a GitHub account, a session, a pedalboard, a
 * favourite, a sign-in link, a linking sign-in in progress and a count of sign-in emails.
 *
 * @param {Object} params
 * @param {string} params.userId - Id of the member.
 * @param {string} params.email - Their address.
 */
const fillAccount = async ({ userId, email }) => {
	await db.batch([
		db.prepare(`INSERT INTO accounts (id, accountId, providerId, userId, accessToken, refreshToken, idToken, providerLogin,
			createdAt, updatedAt) VALUES (?, ?, 'github', ?, 'access-secret', 'refresh-secret', 'id-secret', ?, ?, ?)`)
			.bind(`method-of-${userId}`, userId === USER_ID ? '4242' : '4343', userId, userId === USER_ID ? 'leamartin' : 'max',
				CREATED_AT, CREATED_AT),
		db.prepare(`INSERT INTO sessions (id, expiresAt, token, createdAt, updatedAt, ipAddress, userAgent, userId)
			VALUES (?, ?, ?, ?, ?, '192.0.2.10', 'Firefox', ?)`)
			.bind(`session-of-${userId}`, EXPIRES_AT, `token-of-${userId}`, LATER, LATER, userId),
		db.prepare(`INSERT INTO boards (id, userId, name, pedals, description, isPublic, slug, createdAt, updatedAt)
			VALUES (?, ?, 'Funky wah rig', '[{"id":"abgate","isOn":true}]', 'A gate.', 1, ?, ?, ?)`)
			.bind(`board-of-${userId}`, userId, `slug${userId.length}${userId.at(0)}`.padEnd(12, 'x'), CREATED_AT, LATER),
		db.prepare('INSERT INTO favourites (userId, pluginId, createdAt) VALUES (?, \'abgate\', ?)').bind(userId, CREATED_AT),
		db.prepare(`INSERT INTO verifications (id, identifier, value, expiresAt, createdAt, updatedAt)
			VALUES (?, ?, ?, ?, ?, ?)`)
			.bind(`link-of-${userId}`, `link-token-of-${userId}`, JSON.stringify({ type: 'magic-link', email: email.toUpperCase() }), EXPIRES_AT, CREATED_AT, CREATED_AT),
		db.prepare(`INSERT INTO verifications (id, identifier, value, expiresAt, createdAt, updatedAt)
			VALUES (?, ?, ?, ?, ?, ?)`)
			.bind(`state-of-${userId}`, `state-token-of-${userId}`, JSON.stringify({ link: { email: 'other@example.com', userId } }), EXPIRES_AT, CREATED_AT, CREATED_AT),
		db.prepare('INSERT INTO sign_in_emails (emailHash, sentAt) VALUES (?, 1)').bind(await hashEmail(email)),
		db.prepare(`INSERT INTO submissions (id, authorId, kind, pluginId, fields, imageKey, status, note, createdAt, updatedAt, decidedAt)
			VALUES (?, ?, 'new', ?, '{"name":"Ring"}', ?, 'rejected', 'Already in the library.', ?, ?, ?)`)
			.bind(`proposal-of-${userId}`, userId, `ring-of-${userId}`, `submissions/proposal-of-${userId}`, CREATED_AT, CREATED_AT, LATER),
		db.prepare(`INSERT INTO plugins (id, name, author, categories, controlPorts, memberId)
			VALUES (?, 'Bitcrusher', '{}', '[]', '[]', ?)`).bind(`plugin-of-${userId}`, userId)
	]);
};

/**
 * Counts the rows of a member in each table that holds them.
 *
 * @param {Object} params
 * @param {string} params.userId - Id of the member.
 * @param {string} params.email - Their address.
 * @returns {Promise<Record<string, number>>} The counts, by table.
 */
const countRows = async ({ userId, email }) => {
	const counts = await db.batch([
		db.prepare('SELECT COUNT(*) AS count FROM users WHERE id = ?').bind(userId),
		db.prepare('SELECT COUNT(*) AS count FROM accounts WHERE userId = ?').bind(userId),
		db.prepare('SELECT COUNT(*) AS count FROM sessions WHERE userId = ?').bind(userId),
		db.prepare('SELECT COUNT(*) AS count FROM boards WHERE userId = ?').bind(userId),
		db.prepare('SELECT COUNT(*) AS count FROM favourites WHERE userId = ?').bind(userId),
		db.prepare('SELECT COUNT(*) AS count FROM verifications WHERE id IN (?, ?)').bind(`link-of-${userId}`, `state-of-${userId}`),
		db.prepare('SELECT COUNT(*) AS count FROM sign_in_emails WHERE emailHash = ?').bind(await hashEmail(email)),
		db.prepare('SELECT COUNT(*) AS count FROM submissions WHERE authorId = ?').bind(userId),
		db.prepare('SELECT COUNT(*) AS count FROM plugins WHERE memberId = ?').bind(userId)
	]);
	const tables = ['users', 'accounts', 'sessions', 'boards', 'favourites', 'verifications', 'signInEmails', 'submissions', 'plugins'];
	return Object.fromEntries(tables.map((table, index) => [table, counts[index].results[0].count]));
};

beforeEach(async () => {
	await db.batch([
		db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
			VALUES (?, 'Léa', ?, 1, ?, ?)`).bind(USER_ID, EMAIL, CREATED_AT, CREATED_AT),
		db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
			VALUES (?, 'Max', ?, 0, ?, ?)`).bind(OTHER_ID, OTHER_EMAIL, CREATED_AT, CREATED_AT)
	]);
});

afterEach(async () => {
	await db.batch([
		db.prepare('DELETE FROM users WHERE id IN (?, ?)').bind(USER_ID, OTHER_ID),
		db.prepare('DELETE FROM verifications'),
		db.prepare('DELETE FROM sign_in_emails'),
		db.prepare('DELETE FROM plugins WHERE id IN (?, ?)').bind(`plugin-of-${USER_ID}`, `plugin-of-${OTHER_ID}`)
	]);
});

describe('the users table', () => {
	it('gives a new account the member role and the active status', async () => {
		const row = await db.prepare('SELECT role, status FROM users WHERE id = ?').bind(USER_ID).first();

		expect(row).toEqual({ role: 'member', status: 'active' });
	});

	it.each([['role', 'admin'], ['status', 'banned']])('refuses an unknown %s', async (column, value) => {
		const update = db.prepare(`UPDATE users SET ${column} = ? WHERE id = ?`).bind(value, USER_ID).run();

		await expect(update).rejects.toThrow();
	});

	it('removes the sessions and the sign-in methods with the account', async () => {
		await db.batch([
			db.prepare(`INSERT INTO sessions (id, expiresAt, token, createdAt, updatedAt, userId)
				VALUES ('session-of-the-tests', ?, 'token-of-the-tests', ?, ?, ?)`).bind(CREATED_AT, CREATED_AT, CREATED_AT, USER_ID),
			db.prepare(`INSERT INTO accounts (id, accountId, providerId, userId, createdAt, updatedAt)
				VALUES ('method-of-the-tests', '4242', 'github', ?, ?, ?)`).bind(USER_ID, CREATED_AT, CREATED_AT)
		]);

		await db.prepare('DELETE FROM users WHERE id = ?').bind(USER_ID).run();
		const sessions = await db.prepare('SELECT COUNT(*) AS count FROM sessions WHERE userId = ?').bind(USER_ID).first();
		const methods = await db.prepare('SELECT COUNT(*) AS count FROM accounts WHERE userId = ?').bind(USER_ID).first();

		expect(sessions.count).toBe(0);
		expect(methods.count).toBe(0);
	});
});

describe('findAccountStatus', () => {
	it('reads the status of an account', async () => {
		expect(await findAccountStatus({ db, userId: USER_ID })).toBe('active');
	});

	it('gives null for an unknown id', async () => {
		expect(await findAccountStatus({ db, userId: 'nobody' })).toBeNull();
	});

	it('raises a DatabaseError when D1 fails', async () => {
		await expect(findAccountStatus({ db: failingDb, userId: USER_ID })).rejects.toBeInstanceOf(DatabaseError);
	});
});

describe('updateDisplayName', () => {
	it('changes the name and the time of the change', async () => {
		const now = new Date('2026-12-05T12:00:00.000Z');

		expect(await updateDisplayName({ db, userId: USER_ID, name: 'Léa M.', now })).toBe(true);
		const row = await db.prepare('SELECT name, updatedAt FROM users WHERE id = ?').bind(USER_ID).first();

		expect(row).toEqual({ name: 'Léa M.', updatedAt: now.toISOString() });
	});

	it('tells when no account has the id', async () => {
		expect(await updateDisplayName({ db, userId: 'nobody', name: 'Léa' })).toBe(false);
	});

	it('raises a DatabaseError when D1 fails', async () => {
		await expect(updateDisplayName({ db: failingDb, userId: USER_ID, name: 'Léa' })).rejects.toBeInstanceOf(DatabaseError);
	});
});

describe('exportAccount', () => {
	it('gives the profile, the sign-in methods, the sessions, the pedalboards and the favourites', async () => {
		await fillAccount({ userId: USER_ID, email: EMAIL });

		const data = await exportAccount({ db, userId: USER_ID });

		expect(data.profile).toEqual({
			name: 'Léa', email: EMAIL, emailVerified: true, image: null, role: 'member', createdAt: CREATED_AT, updatedAt: CREATED_AT
		});
		expect(data.signInMethods).toEqual([{
			provider: 'github', providerAccountId: '4242', providerLogin: 'leamartin', createdAt: CREATED_AT
		}]);
		expect(data.sessions).toEqual([{ createdAt: LATER, expiresAt: EXPIRES_AT, ipAddress: '192.0.2.10', userAgent: 'Firefox' }]);
		expect(data.boards).toEqual([expect.objectContaining({
			id: `board-of-${USER_ID}`, name: 'Funky wah rig', pedals: [{ id: 'abgate', isOn: true }], isPublic: true
		})]);
		expect(data.favourites).toEqual([{ pluginId: 'abgate', createdAt: CREATED_AT }]);
		expect(data.plugins).toEqual([{ id: `plugin-of-${USER_ID}`, name: 'Bitcrusher' }]);
		expect(data.submissions).toEqual([{
			kind: 'new',
			pluginId: `ring-of-${USER_ID}`,
			fields: { name: 'Ring' },
			hasImage: true,
			status: 'rejected',
			note: 'Already in the library.',
			createdAt: CREATED_AT,
			updatedAt: CREATED_AT,
			decidedAt: LATER
		}]);
	});

	it('gives no login for an account linked before it was kept', async () => {
		await fillAccount({ userId: USER_ID, email: EMAIL });
		await db.prepare('UPDATE accounts SET providerLogin = NULL WHERE userId = ?').bind(USER_ID).run();

		const data = await exportAccount({ db, userId: USER_ID });

		expect(data.signInMethods).toEqual([expect.objectContaining({ provider: 'github', providerLogin: null })]);
	});

	it('leaves out the tokens of the sign-in', async () => {
		await fillAccount({ userId: USER_ID, email: EMAIL });

		const text = JSON.stringify(await exportAccount({ db, userId: USER_ID }));

		['access-secret', 'refresh-secret', 'id-secret', `token-of-${USER_ID}`].forEach(secret => expect(text).not.toContain(secret));
	});

	it('gives empty lists to a new member, and nothing of the others', async () => {
		await fillAccount({ userId: OTHER_ID, email: OTHER_EMAIL });

		const data = await exportAccount({ db, userId: USER_ID });

		expect(data).toMatchObject({ signInMethods: [], sessions: [], boards: [], favourites: [], plugins: [], submissions: [] });
	});

	it('gives null for an unknown id', async () => {
		expect(await exportAccount({ db, userId: 'nobody' })).toBeNull();
	});

	it('raises a DatabaseError when D1 fails', async () => {
		await expect(exportAccount({ db: failingDb, userId: USER_ID })).rejects.toBeInstanceOf(DatabaseError);
	});
});

describe('deleteAccount', () => {
	it('erases the account and everything tied to it, and only that', async () => {
		await fillAccount({ userId: USER_ID, email: EMAIL });
		await fillAccount({ userId: OTHER_ID, email: OTHER_EMAIL });

		expect(await deleteAccount({ db, userId: USER_ID, email: EMAIL })).toBe(true);

		expect(await countRows({ userId: USER_ID, email: EMAIL })).toEqual({
			users: 0, accounts: 0, sessions: 0, boards: 0, favourites: 0, verifications: 0, signInEmails: 0, submissions: 0, plugins: 0
		});
		expect(await countRows({ userId: OTHER_ID, email: OTHER_EMAIL })).toEqual({
			users: 1, accounts: 1, sessions: 1, boards: 1, favourites: 1, verifications: 2, signInEmails: 1, submissions: 1, plugins: 1
		});
	});

	it('erases the login of the member at their provider', async () => {
		await fillAccount({ userId: USER_ID, email: EMAIL });

		await deleteAccount({ db, userId: USER_ID, email: EMAIL });
		const { count } = await db.prepare(`SELECT COUNT(*) AS count FROM accounts WHERE providerLogin = 'leamartin'`).first();

		expect(count).toBe(0);
	});

	it('keeps the plugins of the member, credited to a former member', async () => {
		await fillAccount({ userId: USER_ID, email: EMAIL });

		await deleteAccount({ db, userId: USER_ID, email: EMAIL });

		const plugin = await db.prepare('SELECT name, memberId FROM plugins WHERE id = ?').bind(`plugin-of-${USER_ID}`).first();

		expect(plugin).toEqual({ name: 'Bitcrusher', memberId: null });
	});

	it('keeps the records of Better Auth whose value is not JSON', async () => {
		await db.prepare(`INSERT INTO verifications (id, identifier, value, expiresAt, createdAt, updatedAt)
			VALUES ('plain-of-the-tests', 'plain', 'not json', ?, ?, ?)`).bind(EXPIRES_AT, CREATED_AT, CREATED_AT).run();

		expect(await deleteAccount({ db, userId: USER_ID, email: EMAIL })).toBe(true);
		const row = await db.prepare(`SELECT COUNT(*) AS count FROM verifications WHERE id = 'plain-of-the-tests'`).first();

		expect(row.count).toBe(1);
	});

	it('tells when no account has the id', async () => {
		expect(await deleteAccount({ db, userId: 'nobody', email: 'nobody@db-accounts.test' })).toBe(false);
	});

	it('raises a DatabaseError when D1 fails', async () => {
		await expect(deleteAccount({ db: failingDb, userId: USER_ID, email: EMAIL })).rejects.toBeInstanceOf(DatabaseError);
	});
});
