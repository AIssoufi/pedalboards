import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { DatabaseError } from '../errors.js';
import { findAccountStatus, updateDisplayName } from './accounts.js';

const { DB: db } = env;

const USER_ID = 'account-of-the-tests';
const CREATED_AT = '2026-12-01T10:00:00.000Z';

/** A database whose queries all fail */
const failingDb = {
	prepare: () => ({
		bind: () => ({
			first: async () => { throw new Error('D1 down'); },
			run: async () => { throw new Error('D1 down'); }
		})
	})
};

beforeEach(async () => {
	await db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
		VALUES (?, 'Léa', 'lea@db-accounts.test', 1, ?, ?)`).bind(USER_ID, CREATED_AT, CREATED_AT).run();
});

afterEach(async () => {
	await db.prepare('DELETE FROM users WHERE id = ?').bind(USER_ID).run();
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
