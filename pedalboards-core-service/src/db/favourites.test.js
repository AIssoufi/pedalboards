import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { MAX_FAVOURITES } from '../constants.js';
import { DatabaseError, LimitReachedError } from '../errors.js';
import { addFavourite, importFavourites, listFavourites, removeFavourite } from './favourites.js';

const { DB: db } = env;

const USER_ID = 'favourites-member';
const OTHER_USER_ID = 'favourites-other-member';
const CREATED_AT = '2026-12-01T10:00:00.000Z';

/** A database whose queries all fail */
const failingDb = {
	prepare: () => ({
		bind: () => {
			const fail = async () => { throw new Error('D1 down'); };
			return { all: fail, first: fail, run: fail };
		}
	}),
	batch: async () => { throw new Error('D1 down'); }
};

/**
 * Gives distinct ids of plugins.
 *
 * @param {number} count - Number of ids.
 * @returns {string[]} The ids.
 */
const buildIds = count => Array.from({ length: count }, (_, index) => `plugin-${index}`);

/**
 * Gives a date of the tests, some minutes after the creation of the accounts.
 *
 * @param {number} minutes - Minutes after CREATED_AT.
 * @returns {Date} The date.
 */
const minutesLater = minutes => new Date(Date.parse(CREATED_AT) + minutes * 60 * 1000);

beforeEach(async () => {
	await db.batch([USER_ID, OTHER_USER_ID].map(id => db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
		VALUES (?, 'Léa', ?, 1, ?, ?)`).bind(id, `${id}@db-favourites.test`, CREATED_AT, CREATED_AT)));
});

afterEach(async () => {
	await db.prepare('DELETE FROM users WHERE id IN (?, ?)').bind(USER_ID, OTHER_USER_ID).run();
});

describe('addFavourite and listFavourites', () => {
	it('keeps the favourites of the member alone, the oldest first, each once', async () => {
		await addFavourite({ db, userId: USER_ID, pluginId: 'mda-ambience', now: minutesLater(1) });
		await addFavourite({ db, userId: USER_ID, pluginId: 'abgate', now: minutesLater(2) });
		await addFavourite({ db, userId: USER_ID, pluginId: 'mda-ambience', now: minutesLater(3) });
		await addFavourite({ db, userId: OTHER_USER_ID, pluginId: 'c-autofilter' });

		expect(await listFavourites({ db, userId: USER_ID })).toEqual(['mda-ambience', 'abgate']);
	});

	it(`refuses a favourite past ${MAX_FAVOURITES}, and keeps one already there`, async () => {
		await importFavourites({ db, userId: USER_ID, ids: buildIds(MAX_FAVOURITES) });

		await expect(addFavourite({ db, userId: USER_ID, pluginId: 'abgate' })).rejects.toThrow(LimitReachedError);
		await expect(addFavourite({ db, userId: USER_ID, pluginId: 'plugin-0' })).resolves.toBeUndefined();
		expect(await listFavourites({ db, userId: USER_ID })).toHaveLength(MAX_FAVOURITES);
	});

	it('wraps a failure of D1', async () => {
		await expect(addFavourite({ db: failingDb, userId: USER_ID, pluginId: 'abgate' })).rejects.toThrow(DatabaseError);
		await expect(listFavourites({ db: failingDb, userId: USER_ID })).rejects.toThrow(DatabaseError);
	});
});

describe('removeFavourite', () => {
	it('removes a favourite of the member alone', async () => {
		await importFavourites({ db, userId: USER_ID, ids: ['abgate', 'mda-ambience'] });
		await importFavourites({ db, userId: OTHER_USER_ID, ids: ['abgate'] });

		await removeFavourite({ db, userId: USER_ID, pluginId: 'abgate' });
		await removeFavourite({ db, userId: USER_ID, pluginId: 'not-a-favourite' });

		expect(await listFavourites({ db, userId: USER_ID })).toEqual(['mda-ambience']);
		expect(await listFavourites({ db, userId: OTHER_USER_ID })).toEqual(['abgate']);
	});

	it('wraps a failure of D1', async () => {
		await expect(removeFavourite({ db: failingDb, userId: USER_ID, pluginId: 'abgate' })).rejects.toThrow(DatabaseError);
	});
});

describe('importFavourites', () => {
	it('adds the favourites of the browser in their order, and nothing twice', async () => {
		await addFavourite({ db, userId: USER_ID, pluginId: 'abgate', now: minutesLater(1) });

		expect(await importFavourites({ db, userId: USER_ID, ids: ['mda-ambience', 'abgate', 'c-autofilter'], now: minutesLater(2) }))
			.toBe(2);
		expect(await importFavourites({ db, userId: USER_ID, ids: ['mda-ambience', 'abgate'], now: minutesLater(3) })).toBe(0);
		expect(await listFavourites({ db, userId: USER_ID })).toEqual(['abgate', 'mda-ambience', 'c-autofilter']);
	});

	it(`stops at ${MAX_FAVOURITES} favourites`, async () => {
		await importFavourites({ db, userId: USER_ID, ids: buildIds(MAX_FAVOURITES - 1) });

		expect(await importFavourites({ db, userId: USER_ID, ids: ['abgate', 'mda-ambience'] })).toBe(1);
		expect(await listFavourites({ db, userId: USER_ID })).toHaveLength(MAX_FAVOURITES);
	});

	it('adds nothing for an empty list', async () => {
		expect(await importFavourites({ db: failingDb, userId: USER_ID, ids: [] })).toBe(0);
	});

	it('goes with the account', async () => {
		await importFavourites({ db, userId: USER_ID, ids: ['abgate'] });

		await db.prepare('DELETE FROM users WHERE id = ?').bind(USER_ID).run();

		expect(await listFavourites({ db, userId: USER_ID })).toEqual([]);
	});

	it('wraps a failure of D1', async () => {
		await expect(importFavourites({ db: failingDb, userId: USER_ID, ids: ['abgate'] })).rejects.toThrow(DatabaseError);
	});
});
