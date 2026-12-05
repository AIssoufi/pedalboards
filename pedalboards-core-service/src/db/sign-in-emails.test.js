import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it } from 'vitest';

import { DatabaseError } from '../errors.js';
import { hashEmail, isUnderSignInEmailLimits, recordSignInEmail } from './sign-in-emails.js';

const { DB: db } = env;

const EMAIL = 'lea@accounts.test';
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const NOW = Date.UTC(2026, 11, 5, 12);

afterEach(async () => {
	await db.prepare('DELETE FROM sign_in_emails').run();
});

describe('hashEmail', () => {
	it('gives 64 hexadecimal characters', async () => {
		expect(await hashEmail(EMAIL)).toMatch(/^[0-9a-f]{64}$/);
	});

	it('ignores the case and the surrounding spaces', async () => {
		expect(await hashEmail('  Lea@Accounts.TEST ')).toBe(await hashEmail(EMAIL));
	});

	it('tells two addresses apart', async () => {
		expect(await hashEmail('leo@accounts.test')).not.toBe(await hashEmail(EMAIL));
	});

	it.each([undefined, null, 42])('turns %s into text rather than failing', async value => {
		expect(await hashEmail(value)).toMatch(/^[0-9a-f]{64}$/);
	});
});

describe('isUnderSignInEmailLimits', () => {
	it('allows a first email', () => {
		expect(isUnderSignInEmailLimits({ sentAt: [], now: NOW })).toBe(true);
	});

	it('refuses a second email within a minute', () => {
		expect(isUnderSignInEmailLimits({ sentAt: [NOW - MINUTE + 1], now: NOW })).toBe(false);
	});

	it('allows a second email a minute later', () => {
		expect(isUnderSignInEmailLimits({ sentAt: [NOW - MINUTE], now: NOW })).toBe(true);
	});

	it('refuses a sixth email within an hour', () => {
		const sentAt = [5, 15, 25, 35, 45].map(minutes => NOW - minutes * MINUTE);

		expect(isUnderSignInEmailLimits({ sentAt, now: NOW })).toBe(false);
	});

	it('forgets the emails older than an hour', () => {
		const sentAt = [61, 62, 63, 64, 65].map(minutes => NOW - minutes * MINUTE);

		expect(isUnderSignInEmailLimits({ sentAt, now: NOW })).toBe(true);
	});
});

describe('recordSignInEmail', () => {
	it('allows a first email and records it', async () => {
		expect(await recordSignInEmail({ db, email: EMAIL, now: NOW })).toBe(true);

		const { results } = await db.prepare('SELECT emailHash, sentAt FROM sign_in_emails').all();

		expect(results).toEqual([{ emailHash: await hashEmail(EMAIL), sentAt: NOW }]);
	});

	it('refuses a second email within a minute, without recording it', async () => {
		await recordSignInEmail({ db, email: EMAIL, now: NOW });

		expect(await recordSignInEmail({ db, email: EMAIL.toUpperCase(), now: NOW + MINUTE - 1 })).toBe(false);
		expect((await db.prepare('SELECT COUNT(*) AS count FROM sign_in_emails').first()).count).toBe(1);
	});

	it('counts each address apart', async () => {
		await recordSignInEmail({ db, email: EMAIL, now: NOW });

		expect(await recordSignInEmail({ db, email: 'leo@accounts.test', now: NOW })).toBe(true);
	});

	it('refuses a sixth email within an hour', async () => {
		for (let index = 0; index < 5; index += 1) {
			await recordSignInEmail({ db, email: EMAIL, now: NOW + index * 10 * MINUTE });
		}

		expect(await recordSignInEmail({ db, email: EMAIL, now: NOW + 50 * MINUTE })).toBe(false);
	});

	it('deletes the emails older than an hour', async () => {
		await recordSignInEmail({ db, email: EMAIL, now: NOW });

		await recordSignInEmail({ db, email: 'leo@accounts.test', now: NOW + HOUR });
		const { results } = await db.prepare('SELECT sentAt FROM sign_in_emails').all();

		expect(results).toEqual([{ sentAt: NOW + HOUR }]);
	});

	it('raises a DatabaseError when D1 fails', async () => {
		const failingDb = { prepare: () => ({ bind: () => ({}) }), batch: async () => { throw new Error('D1 down'); } };

		await expect(recordSignInEmail({ db: failingDb, email: EMAIL })).rejects.toBeInstanceOf(DatabaseError);
	});
});
