// Tests of the public pedalboards of src/routes/read.js, through the entry of the deployed Worker.
import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { MESSAGES } from '../constants.js';

const { DB: db } = env;

const API_URL = 'https://pedalboards.issoufi.fr/api';
const USER_ID = 'read-boards-member';
const DATE = '2026-12-03T10:00:00.000Z';
const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: false }];
const PUBLIC_SLUG = 'k7mq2x9pa4re';
const PRIVATE_SLUG = 'p4re9xk7mq2a';

/**
 * Reads a public pedalboard through the Worker, as the site does.
 *
 * @param {string} slug - Slug of the page, sent as it is in the path.
 * @returns {Promise<{ status: number, headers: Headers, body: Object }>} The status, the headers and the JSON body.
 */
const readBoard = async slug => {
	const response = await exports.default.fetch(`${API_URL}/boards/${slug}`);
	return { status: response.status, headers: response.headers, body: await response.json() };
};

beforeEach(async () => {
	await db.batch([
		db.prepare(`INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt)
			VALUES (?, 'Léa Martin', 'lea@read-boards.test', 1, ?, ?)`).bind(USER_ID, DATE, DATE),
		...[['public', PUBLIC_SLUG, 1], ['private', PRIVATE_SLUG, 0]].map(([id, slug, isPublic]) => db
			.prepare(`INSERT INTO boards (id, userId, name, pedals, description, isPublic, slug, createdAt, updatedAt)
				VALUES (?, ?, ?, ?, '', ?, ?, ?, ?)`)
			.bind(`read-boards-${id}`, USER_ID, `Rig ${id}`, JSON.stringify(CHAIN), isPublic, slug, DATE, DATE))
	]);
});

afterEach(async () => {
	await db.prepare('DELETE FROM users WHERE id = ?').bind(USER_ID).run();
});

describe('GET /api/boards/:slug', () => {
	it('gives a public pedalboard to anyone, and no cache keeps it', async () => {
		const { status, headers, body } = await readBoard(PUBLIC_SLUG);

		expect(status).toBe(200);
		expect(headers.get('Cache-Control')).toBe('no-store');
		expect(body).toEqual({
			msg: MESSAGES.boardFound,
			data: {
				slug: PUBLIC_SLUG,
				name: 'Rig public',
				description: '',
				pedals: CHAIN,
				updatedAt: DATE,
				author: { name: 'Léa Martin' },
				otherBoards: []
			}
		});
	});

	it('answers a private board as a board that does not exist', async () => {
		const privateBoard = await readBoard(PRIVATE_SLUG);
		const unknownBoard = await readBoard('unknownunkno');

		expect(privateBoard.status).toBe(404);
		expect(privateBoard.body).toEqual({ msg: MESSAGES.boardNotFound });
		expect(unknownBoard).toEqual(privateBoard);
	});

	it('lists the public board among the other boards of a board made public', async () => {
		await db.prepare('UPDATE boards SET isPublic = 1 WHERE slug = ?').bind(PRIVATE_SLUG).run();

		const { body } = await readBoard(PRIVATE_SLUG);

		expect(body.data.otherBoards).toEqual([{ slug: PUBLIC_SLUG, name: 'Rig public', pedalCount: 2 }]);
	});

	it.each([
		['in capitals', PUBLIC_SLUG.toUpperCase()],
		['followed by a letter', `${PUBLIC_SLUG}a`],
		['cut short', PUBLIC_SLUG.slice(1)],
		['with an encoded quote', `${PUBLIC_SLUG.slice(1)}%27`]
	])('answers 404 to the slug %s, without reading the database', async (label, slug) => {
		const { status, body } = await readBoard(slug);

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.boardNotFound });
	});
});
