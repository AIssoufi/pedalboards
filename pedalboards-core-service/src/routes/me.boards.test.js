// Tests of the routes of the pedalboards and of the favourites of src/routes/me.js, through a test
// server and a member signed in with a sign-in link.
import { env } from 'cloudflare:workers';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
	ADMIN_ORIGIN, cleanAccounts, sendJson, SITE_ORIGIN, TEST_AUTH_SECRET, toCookieHeader, toTestEmail
} from '../../test/accounts.js';
import { callServer } from '../../test/call-server.js';
import { createApp } from '../app.js';
import { createAuth } from '../auth.js';
import { MAX_BOARD_NAME_LENGTH, MAX_BOARDS_PER_MEMBER, MESSAGES } from '../constants.js';
import { createAuthRouter } from './auth.js';
import { createMeRouter } from './me.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const BOARDS_SERVER_PORT = 9010;

// IP address of the visitor, which Cloudflare gives in this header
const IP_HEADER = { 'cf-connecting-ip': '192.0.2.10' };

const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: false }];

// The sign-in links that the test sender received, by address
const sentLinks = new Map();

const auth = createAuth({
	db,
	settings: {
		secret: TEST_AUTH_SECRET,
		siteOrigin: SITE_ORIGIN,
		adminOrigin: ADMIN_ORIGIN,
		cookieDomain: 'pedalboards.issoufi.fr',
		sendSignInLink: async ({ email, url }) => {
			sentLinks.set(email, url);
		}
	}
});

createApp(createAuthRouter(auth), createMeRouter({ db, images, auth, origins: [SITE_ORIGIN, ADMIN_ORIGIN] }))
	.listen(BOARDS_SERVER_PORT);

/**
 * Signs a visitor in with a sign-in link.
 *
 * @param {string} name - Part of their test address before the @.
 * @returns {Promise<string>} The Cookie header of their session.
 */
const signIn = async name => {
	const email = toTestEmail(`boards-${name}`);
	await sendJson({
		port: BOARDS_SERVER_PORT,
		path: '/auth/sign-in/magic-link',
		json: { email, callbackURL: '/me/boards' },
		headers: IP_HEADER
	});
	const { pathname, search } = new URL(sentLinks.get(email));
	const response = await callServer({
		port: BOARDS_SERVER_PORT, path: `${pathname.replace(/^\/api/, '')}${search}`, headers: IP_HEADER
	});
	return toCookieHeader(response);
};

/**
 * Calls a route of the member, from a page of the site.
 *
 * @param {Object} params
 * @param {string} params.cookie - Cookie header, empty when signed out.
 * @param {string} params.path - Path under /api, such as `/me/boards`.
 * @param {string} [params.method] - Method, `GET` by default.
 * @param {unknown} [params.json] - Body, sent as JSON.
 * @param {string} [params.origin] - Origin of the page, the site by default.
 * @returns {Promise<{ status: number, body: Object }>} The status and the JSON body of the response.
 */
const call = async ({ cookie, path, method = 'GET', json, origin = SITE_ORIGIN }) => {
	const response = await sendJson({
		port: BOARDS_SERVER_PORT, path, method, json, headers: { Cookie: cookie, Origin: origin }
	});
	return { status: response.status, body: await response.json() };
};

let lea;
let max;

beforeAll(async () => {
	lea = await signIn('lea');
	max = await signIn('max');
});

afterEach(async () => {
	await db.prepare(`DELETE FROM boards WHERE userId IN (SELECT id FROM users WHERE email LIKE '%@accounts.test')`).run();
	await db.prepare(`DELETE FROM favourites WHERE userId IN (SELECT id FROM users WHERE email LIKE '%@accounts.test')`).run();
});

afterAll(async () => {
	await cleanAccounts(db);
});

describe('/api/me/boards', () => {
	it('saves a pedalboard, then lists it on another device of the member', async () => {
		const created = await call({ cookie: lea, path: '/me/boards', method: 'POST', json: { name: 'Funky wah rig', pedals: CHAIN } });

		expect(created.status).toBe(201);
		expect(created.body).toEqual({
			msg: MESSAGES.boardCreated,
			data: expect.objectContaining({ name: 'Funky wah rig', pedals: CHAIN, isPublic: false, description: '' })
		});
		const listed = await call({ cookie: lea, path: '/me/boards' });
		expect(listed.body.data).toEqual([created.body.data]);
	});

	it('changes a pedalboard, its visibility included', async () => {
		const { body: { data: board } } = await call({ cookie: lea, path: '/me/boards', method: 'POST', json: { name: 'Rig', pedals: [] } });

		const changed = await call({ cookie: lea, path: `/me/boards/${board.id}`, method: 'PATCH', json: { pedals: CHAIN, isPublic: true } });

		expect(changed.status).toBe(200);
		expect(changed.body.data).toMatchObject({ id: board.id, name: 'Rig', pedals: CHAIN, isPublic: true, slug: board.slug });
	});

	it('deletes a pedalboard', async () => {
		const { body: { data: board } } = await call({ cookie: lea, path: '/me/boards', method: 'POST', json: { name: 'Rig', pedals: [] } });

		const deleted = await call({ cookie: lea, path: `/me/boards/${board.id}`, method: 'DELETE' });

		expect(deleted).toEqual({ status: 200, body: { msg: MESSAGES.boardDeleted } });
		expect((await call({ cookie: lea, path: '/me/boards' })).body.data).toEqual([]);
	});

	it('neither shows, changes nor deletes the pedalboards of another member', async () => {
		const { body: { data: board } } = await call({ cookie: lea, path: '/me/boards', method: 'POST', json: { name: 'Rig', pedals: [] } });

		expect((await call({ cookie: max, path: '/me/boards' })).body.data).toEqual([]);
		expect(await call({ cookie: max, path: `/me/boards/${board.id}`, method: 'PATCH', json: { name: 'Mine' } }))
			.toEqual({ status: 404, body: { msg: MESSAGES.boardNotFound } });
		expect((await call({ cookie: max, path: `/me/boards/${board.id}`, method: 'DELETE' })).status).toBe(404);
		expect((await call({ cookie: lea, path: '/me/boards' })).body.data).toEqual([board]);
	});

	it.each([
		['a name too long', { name: 'x'.repeat(MAX_BOARD_NAME_LENGTH + 1), pedals: [] }],
		['a pedal twice', { name: 'Rig', pedals: [CHAIN[0], CHAIN[0]] }],
		['no chain', { name: 'Rig' }]
	])('refuses %s, with a 400', async (label, json) => {
		expect((await call({ cookie: lea, path: '/me/boards', method: 'POST', json })).status).toBe(400);
	});

	it('refuses a change without a field', async () => {
		const { body: { data: board } } = await call({ cookie: lea, path: '/me/boards', method: 'POST', json: { name: 'Rig', pedals: [] } });

		expect((await call({ cookie: lea, path: `/me/boards/${board.id}`, method: 'PATCH', json: { slug: 'mine' } })).status).toBe(400);
	});

	it(`answers 409 past ${MAX_BOARDS_PER_MEMBER} pedalboards`, async () => {
		const { body: { data: { id: userId } } } = await call({ cookie: lea, path: '/me' });
		await db.batch(Array.from({ length: MAX_BOARDS_PER_MEMBER }, (_, index) => db.prepare(`INSERT INTO boards
			(id, userId, name, pedals, slug, createdAt, updatedAt) VALUES (?, ?, 'Rig', '[]', ?, '2026-12-01', '2026-12-01')`)
			.bind(`limit-board-${index}`, userId, `limit-slug-${index}`)));

		expect(await call({ cookie: lea, path: '/me/boards', method: 'POST', json: { name: 'One more', pedals: [] } }))
			.toEqual({ status: 409, body: { msg: MESSAGES.limitReached } });
	});

	it('imports the pedalboards of the browser, and adds nothing twice', async () => {
		const json = { boards: [{ name: 'Rig', pedals: CHAIN }, { name: 'Crunch', pedals: [] }] };

		const first = await call({ cookie: lea, path: '/me/boards/import', method: 'POST', json });
		const second = await call({ cookie: lea, path: '/me/boards/import', method: 'POST', json });

		expect(first.body.data.added).toBe(2);
		expect(second.body.data.added).toBe(0);
		expect(second.body.data.boards).toHaveLength(2);
	});

	it('refuses an empty import', async () => {
		expect((await call({ cookie: lea, path: '/me/boards/import', method: 'POST', json: { boards: [] } })).status).toBe(400);
	});
});

describe('/api/me/favourites', () => {
	it('adds and removes favourites, and gives the list after each change', async () => {
		await call({ cookie: lea, path: '/me/favourites/mda-ambience', method: 'PUT' });
		const added = await call({ cookie: lea, path: '/me/favourites/abgate', method: 'PUT' });
		const removed = await call({ cookie: lea, path: '/me/favourites/mda-ambience', method: 'DELETE' });

		expect(added.body).toEqual({ msg: MESSAGES.favouriteAdded, data: ['mda-ambience', 'abgate'] });
		expect(removed.body).toEqual({ msg: MESSAGES.favouriteRemoved, data: ['abgate'] });
		expect((await call({ cookie: lea, path: '/me/favourites' })).body.data).toEqual(['abgate']);
		expect((await call({ cookie: max, path: '/me/favourites' })).body.data).toEqual([]);
	});

	it('reads an id of the path with its escaped characters', async () => {
		const added = await call({ cookie: lea, path: '/me/favourites/caps%20autofilter', method: 'PUT' });

		expect(added.body.data).toEqual(['caps autofilter']);
	});

	it('imports the favourites of the browser, and adds nothing twice', async () => {
		const json = { ids: ['abgate', 'mda-ambience'] };

		const first = await call({ cookie: lea, path: '/me/favourites/import', method: 'POST', json });
		const second = await call({ cookie: lea, path: '/me/favourites/import', method: 'POST', json });

		expect(first.body.data).toEqual({ added: 2, ids: ['abgate', 'mda-ambience'] });
		expect(second.body.data).toEqual({ added: 0, ids: ['abgate', 'mda-ambience'] });
	});

	it('refuses an import that is not a list of ids', async () => {
		expect((await call({ cookie: lea, path: '/me/favourites/import', method: 'POST', json: { ids: [''] } })).status).toBe(400);
	});
});

describe('the routes of the member', () => {
	it.each([
		['GET', '/me/boards'],
		['POST', '/me/boards'],
		['GET', '/me/favourites'],
		['PUT', '/me/favourites/abgate']
	])('answer %s %s with a 401 when signed out', async (method, path) => {
		const json = method === 'POST' ? { name: 'Rig', pedals: [] } : undefined;

		expect((await call({ cookie: '', path, method, json })).status).toBe(401);
	});

	it.each([
		['POST', '/me/boards', { name: 'Rig', pedals: [] }],
		['PUT', '/me/favourites/abgate', undefined],
		['POST', '/me/favourites/import', { ids: ['abgate'] }]
	])('refuse %s %s from another site', async (method, path, json) => {
		const response = await call({ cookie: lea, path, method, json, origin: 'https://other.site' });

		expect(response.status).toBe(403);
		expect((await call({ cookie: lea, path: '/me/favourites' })).body.data).toEqual([]);
		expect((await call({ cookie: lea, path: '/me/boards' })).body.data).toEqual([]);
	});
});
