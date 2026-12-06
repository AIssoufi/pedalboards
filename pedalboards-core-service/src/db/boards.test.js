import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
	BOARD_SLUG_ALPHABET, BOARD_SLUG_LENGTH, MAX_BOARDS_PER_MEMBER, MAX_OTHER_PUBLIC_BOARDS
} from '../constants.js';
import { DatabaseError, LimitReachedError } from '../errors.js';
import {
	createBoard, createBoardSlug, deleteBoard, findPublicBoard, importBoards, listBoards, updateBoard
} from './boards.js';

const { DB: db } = env;

const USER_ID = 'boards-member';
const OTHER_USER_ID = 'boards-other-member';
const CREATED_AT = '2026-12-01T10:00:00.000Z';
const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: false }];
const NEW_BOARD = { name: 'Funky wah rig', pedals: CHAIN, description: '', isPublic: false };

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
 * Gives a date of the tests, some minutes after the creation of the accounts.
 *
 * @param {number} minutes - Minutes after CREATED_AT.
 * @returns {Date} The date.
 */
const minutesLater = minutes => new Date(Date.parse(CREATED_AT) + minutes * 60 * 1000);

beforeEach(async () => {
	await db.batch([USER_ID, OTHER_USER_ID].map(id => db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
		VALUES (?, 'Léa', ?, 1, ?, ?)`).bind(id, `${id}@db-boards.test`, CREATED_AT, CREATED_AT)));
});

afterEach(async () => {
	await db.prepare('DELETE FROM users WHERE id IN (?, ?)').bind(USER_ID, OTHER_USER_ID).run();
});

describe('createBoardSlug', () => {
	it(`draws ${BOARD_SLUG_LENGTH} letters that do not read alike, a new slug each time`, () => {
		const slugs = Array.from({ length: 50 }, createBoardSlug);

		expect(slugs.every(slug => slug.length === BOARD_SLUG_LENGTH && [...slug].every(letter => BOARD_SLUG_ALPHABET.includes(letter))))
			.toBe(true);
		expect(new Set(slugs).size).toBe(slugs.length);
	});
});

describe('createBoard', () => {
	it('saves a pedalboard with a random id and slug', async () => {
		const board = await createBoard({ db, userId: USER_ID, board: NEW_BOARD, now: minutesLater(1) });

		expect(board).toEqual({
			...NEW_BOARD,
			id: expect.stringMatching(/^[0-9a-f-]{36}$/),
			slug: expect.stringMatching(new RegExp(`^[${BOARD_SLUG_ALPHABET}]{${BOARD_SLUG_LENGTH}}$`)),
			createdAt: minutesLater(1).toISOString(),
			updatedAt: minutesLater(1).toISOString()
		});
		expect(await listBoards({ db, userId: USER_ID })).toEqual([board]);
	});

	it(`refuses a pedalboard past ${MAX_BOARDS_PER_MEMBER}`, async () => {
		await db.batch(Array.from({ length: MAX_BOARDS_PER_MEMBER }, (_, index) => db.prepare(`INSERT INTO boards
			(id, userId, name, pedals, slug, createdAt, updatedAt) VALUES (?, ?, 'Rig', '[]', ?, ?, ?)`)
			.bind(`board-${index}`, USER_ID, `slug-${index}`, CREATED_AT, CREATED_AT)));

		await expect(createBoard({ db, userId: USER_ID, board: NEW_BOARD })).rejects.toThrow(LimitReachedError);
		expect(await createBoard({ db, userId: OTHER_USER_ID, board: NEW_BOARD })).toMatchObject({ name: NEW_BOARD.name });
	});

	it('wraps a failure of D1', async () => {
		await expect(createBoard({ db: failingDb, userId: USER_ID, board: NEW_BOARD })).rejects.toThrow(DatabaseError);
	});
});

describe('listBoards', () => {
	it('lists the pedalboards of the member alone, the last changed first', async () => {
		const first = await createBoard({ db, userId: USER_ID, board: NEW_BOARD, now: minutesLater(1) });
		const second = await createBoard({ db, userId: USER_ID, board: { ...NEW_BOARD, name: 'Crunch' }, now: minutesLater(2) });
		await createBoard({ db, userId: OTHER_USER_ID, board: NEW_BOARD });

		expect((await listBoards({ db, userId: USER_ID })).map(board => board.id)).toEqual([second.id, first.id]);
	});

	it('gives no pedalboard to a member who has none', async () => {
		expect(await listBoards({ db, userId: USER_ID })).toEqual([]);
	});

	it('wraps a failure of D1', async () => {
		await expect(listBoards({ db: failingDb, userId: USER_ID })).rejects.toThrow(DatabaseError);
	});
});

describe('updateBoard', () => {
	it('changes the fields given, and the date of the change', async () => {
		const board = await createBoard({ db, userId: USER_ID, board: NEW_BOARD, now: minutesLater(1) });
		const pedals = [{ id: 'mda-ambience', isOn: true }];

		const changed = await updateBoard({
			db, userId: USER_ID, id: board.id, changes: { name: 'Ambient pad', pedals, isPublic: true }, now: minutesLater(5)
		});

		expect(changed).toEqual({
			...board, name: 'Ambient pad', pedals, isPublic: true, updatedAt: minutesLater(5).toISOString()
		});
		expect(await listBoards({ db, userId: USER_ID })).toEqual([changed]);
	});

	it('keeps the slug when the page goes private and public again', async () => {
		const board = await createBoard({ db, userId: USER_ID, board: { ...NEW_BOARD, isPublic: true } });

		await updateBoard({ db, userId: USER_ID, id: board.id, changes: { isPublic: false } });
		const publicAgain = await updateBoard({ db, userId: USER_ID, id: board.id, changes: { isPublic: true } });

		expect(publicAgain.slug).toBe(board.slug);
	});

	it.each([['of another member', OTHER_USER_ID, null], ['that does not exist', USER_ID, 'no-such-board']])(
		'changes no pedalboard %s',
		async (label, userId, id) => {
			const board = await createBoard({ db, userId: USER_ID, board: NEW_BOARD });

			expect(await updateBoard({ db, userId, id: id ?? board.id, changes: { name: 'Taken' } })).toBeNull();
			expect((await listBoards({ db, userId: USER_ID }))[0].name).toBe(NEW_BOARD.name);
		}
	);

	it('wraps a failure of D1', async () => {
		await expect(updateBoard({ db: failingDb, userId: USER_ID, id: 'x', changes: { name: 'Rig' } })).rejects.toThrow(DatabaseError);
	});
});

describe('deleteBoard', () => {
	it('deletes a pedalboard of the member', async () => {
		const board = await createBoard({ db, userId: USER_ID, board: NEW_BOARD });

		expect(await deleteBoard({ db, userId: USER_ID, id: board.id })).toBe(true);
		expect(await listBoards({ db, userId: USER_ID })).toEqual([]);
	});

	it('deletes no pedalboard of another member', async () => {
		const board = await createBoard({ db, userId: USER_ID, board: NEW_BOARD });

		expect(await deleteBoard({ db, userId: OTHER_USER_ID, id: board.id })).toBe(false);
		expect(await listBoards({ db, userId: USER_ID })).toHaveLength(1);
	});

	it('goes with the account', async () => {
		await createBoard({ db, userId: USER_ID, board: NEW_BOARD });

		await db.prepare('DELETE FROM users WHERE id = ?').bind(USER_ID).run();

		expect(await listBoards({ db, userId: USER_ID })).toEqual([]);
	});

	it('wraps a failure of D1', async () => {
		await expect(deleteBoard({ db: failingDb, userId: USER_ID, id: 'x' })).rejects.toThrow(DatabaseError);
	});
});

describe('importBoards', () => {
	const IMPORTED = [{ name: 'Rig', pedals: CHAIN }, { name: 'Crunch', pedals: [] }];

	it('adds the pedalboards of the browser, private, without a description', async () => {
		expect(await importBoards({ db, userId: USER_ID, boards: IMPORTED })).toBe(2);

		const boards = await listBoards({ db, userId: USER_ID });
		expect(boards.map(({ name, pedals, isPublic, description }) => ({ name, pedals, isPublic, description })))
			.toEqual(expect.arrayContaining(IMPORTED.map(board => ({ ...board, isPublic: false, description: '' }))));
		expect(new Set(boards.map(board => board.slug)).size).toBe(2);
	});

	it('adds nothing twice, even within one import', async () => {
		await importBoards({ db, userId: USER_ID, boards: IMPORTED });

		expect(await importBoards({ db, userId: USER_ID, boards: [...IMPORTED, IMPORTED[0]] })).toBe(0);
		expect(await importBoards({ db, userId: USER_ID, boards: [{ name: 'New', pedals: [] }, { name: 'New', pedals: [] }] })).toBe(1);
		expect(await listBoards({ db, userId: USER_ID })).toHaveLength(3);
	});

	it('adds a pedalboard of the same name with another chain', async () => {
		await importBoards({ db, userId: USER_ID, boards: IMPORTED });

		expect(await importBoards({ db, userId: USER_ID, boards: [{ name: 'Rig', pedals: [{ id: 'abgate', isOn: false }] }] })).toBe(1);
	});

	it('looks at the pedalboards of the member alone', async () => {
		await importBoards({ db, userId: OTHER_USER_ID, boards: IMPORTED });

		expect(await importBoards({ db, userId: USER_ID, boards: IMPORTED })).toBe(2);
	});

	it(`adds none when the account would hold more than ${MAX_BOARDS_PER_MEMBER}`, async () => {
		await db.batch(Array.from({ length: MAX_BOARDS_PER_MEMBER - 1 }, (_, index) => db.prepare(`INSERT INTO boards
			(id, userId, name, pedals, slug, createdAt, updatedAt) VALUES (?, ?, ?, '[]', ?, ?, ?)`)
			.bind(`board-${index}`, USER_ID, `Rig ${index}`, `slug-${index}`, CREATED_AT, CREATED_AT)));

		await expect(importBoards({ db, userId: USER_ID, boards: IMPORTED })).rejects.toThrow(LimitReachedError);
		expect(await listBoards({ db, userId: USER_ID })).toHaveLength(MAX_BOARDS_PER_MEMBER - 1);
		expect(await importBoards({ db, userId: USER_ID, boards: [{ name: 'Rig 0', pedals: [] }, IMPORTED[0]] })).toBe(1);
	});

	it('wraps a failure of D1', async () => {
		await expect(importBoards({ db: failingDb, userId: USER_ID, boards: IMPORTED })).rejects.toThrow(DatabaseError);
	});
});

describe('findPublicBoard', () => {
	/**
	 * Stores a pedalboard as the migration keeps it.
	 *
	 * @param {Object} params
	 * @param {string} params.id - Id of the board.
	 * @param {string} [params.userId] - Id of its member, the first one by default.
	 * @param {string} params.slug - Slug of its page.
	 * @param {boolean} [params.isPublic] - Whether its page is public; true by default.
	 * @param {number} [params.minutes] - Minutes after CREATED_AT of its last change; 1 by default.
	 * @param {Array<{ id: string, isOn: boolean }>} [params.pedals] - Its chain; CHAIN by default.
	 */
	const storeBoard = ({ id, userId = USER_ID, slug, isPublic = true, minutes = 1, pedals = CHAIN }) => db
		.prepare(`INSERT INTO boards (id, userId, name, pedals, description, isPublic, slug, createdAt, updatedAt)
			VALUES (?, ?, ?, ?, 'A gate, then a filter.', ?, ?, ?, ?)`)
		.bind(id, userId, `Rig ${id}`, JSON.stringify(pedals), isPublic ? 1 : 0, slug, CREATED_AT, minutesLater(minutes).toISOString())
		.run();

	it('gives the board, the display name of its author and their other public boards, the last changed first', async () => {
		await storeBoard({ id: 'shown', slug: 'shownshownsh', minutes: 2 });
		await storeBoard({ id: 'older', slug: 'olderolderol', minutes: 1, pedals: [CHAIN[0]] });
		await storeBoard({ id: 'newer', slug: 'newernewerne', minutes: 3, pedals: [] });
		await storeBoard({ id: 'hidden', slug: 'hiddenhidden', isPublic: false });
		await storeBoard({ id: 'stranger', userId: OTHER_USER_ID, slug: 'strangerstra' });

		expect(await findPublicBoard({ db, slug: 'shownshownsh' })).toEqual({
			slug: 'shownshownsh',
			name: 'Rig shown',
			description: 'A gate, then a filter.',
			pedals: CHAIN,
			updatedAt: minutesLater(2).toISOString(),
			author: { name: 'Léa' },
			otherBoards: [
				{ slug: 'newernewerne', name: 'Rig newer', pedalCount: 0 },
				{ slug: 'olderolderol', name: 'Rig older', pedalCount: 1 }
			]
		});
	});

	it(`lists ${MAX_OTHER_PUBLIC_BOARDS} other boards at most`, async () => {
		await storeBoard({ id: 'shown', slug: 'shownshownsh' });
		await Promise.all(Array.from({ length: MAX_OTHER_PUBLIC_BOARDS + 2 }, (_, index) => storeBoard({
			id: `other-${index}`, slug: `otherboard${String(index).padStart(2, '2')}`, minutes: index + 2
		})));

		const { otherBoards } = await findPublicBoard({ db, slug: 'shownshownsh' });

		expect(otherBoards).toHaveLength(MAX_OTHER_PUBLIC_BOARDS);
		expect(otherBoards[0].name).toBe(`Rig other-${MAX_OTHER_PUBLIC_BOARDS + 1}`);
	});

	it('gives an empty display name when the author set none', async () => {
		await db.prepare("UPDATE users SET name = '' WHERE id = ?").bind(USER_ID).run();
		await storeBoard({ id: 'shown', slug: 'shownshownsh' });

		expect((await findPublicBoard({ db, slug: 'shownshownsh' })).author).toEqual({ name: '' });
	});

	it('reads a private board, an unknown slug and a board of a suspended member as none', async () => {
		await storeBoard({ id: 'private', slug: 'privateprivt', isPublic: false });
		await storeBoard({ id: 'suspended', userId: OTHER_USER_ID, slug: 'suspendedsus' });
		await db.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").bind(OTHER_USER_ID).run();

		expect(await findPublicBoard({ db, slug: 'privateprivt' })).toBeNull();
		expect(await findPublicBoard({ db, slug: 'suspendedsus' })).toBeNull();
		expect(await findPublicBoard({ db, slug: 'unknownunkno' })).toBeNull();
	});

	it('throws a DatabaseError when D1 fails', async () => {
		await expect(findPublicBoard({ db: failingDb, slug: 'shownshownsh' })).rejects.toThrow(DatabaseError);
	});
});
