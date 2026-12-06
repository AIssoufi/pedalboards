// Tests of the hidden boards routes in src/routes/hidden-boards.js, as the deployed Worker mounts
// them: behind the origin, the session and the owner role (src/worker-app.js), through a test
// server. The owner calls them from the page of the board, on the site.
import { env } from 'cloudflare:workers';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
	ADMIN_ORIGIN, signInByLink, SITE_ORIGIN, toTestAuthSettings, toTestEmail
} from '../../test/accounts.js';
import { callServer } from '../../test/call-server.js';
import { CONTACT_ADDRESS, MAX_HIDING_REASON_LENGTH, MESSAGES, ROLES } from '../constants.js';
import { createWorkerApp } from '../worker-app.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const HIDDEN_BOARDS_SERVER_PORT = 9015;

// The sign-in links that the test sender received, by address
const sentLinks = new Map();

// The notices that the test notifier received, in order
const sentEmails = [];

createWorkerApp({
	db,
	images,
	authSettings: toTestAuthSettings(sentLinks),
	notify: async (email) => {
		sentEmails.push(email);
		return true;
	}
}).listen(HIDDEN_BOARDS_SERVER_PORT);

const OWNER_EMAIL = toTestEmail('hiding-owner');
const LEA_EMAIL = toTestEmail('hiding-lea');

/**
 * Signs a visitor in, then gives their account a role and a name.
 *
 * @param {Object} params
 * @param {string} params.email - Their address.
 * @param {string} params.role - Their role.
 * @param {string} params.name - Their display name.
 * @param {string} params.ip - Their IP address.
 * @returns {Promise<{ id: string, headers: Record<string, string> }>} Their id, and the headers of
 *   their requests from the site.
 */
const signInAs = async ({ email, role, name, ip }) => {
	const cookie = await signInByLink({ port: HIDDEN_BOARDS_SERVER_PORT, sentLinks, email, ip });
	const row = await db.prepare('UPDATE users SET role = ?, name = ? WHERE email = ? RETURNING id')
		.bind(role, name, email)
		.first();
	return { id: row.id, headers: { Cookie: cookie, Origin: SITE_ORIGIN } };
};

const OWNER = await signInAs({ email: OWNER_EMAIL, role: ROLES.owner, name: 'Issoufi ADAM', ip: '192.0.2.61' });
const LEA = await signInAs({ email: LEA_EMAIL, role: ROLES.member, name: 'Léa Martin', ip: '192.0.2.62' });

// Public boards of Léa, and a private one, and one of the owner
const RIG = { id: 'hiding-rig', slug: 'hidingrig234', name: 'Funky wah rig' };
const CRUNCH = { id: 'hiding-crunch', slug: 'hidingcrunch', name: 'Crunch' };
const DRAFT = { id: 'hiding-draft', slug: 'hidingdraft2', name: 'Draft', isPublic: false };
const OWN = { id: 'hiding-own', slug: 'hidingmyrig2', name: 'Owner rig' };

const REASON = 'Its name insults another member.';

/**
 * Stores a pedalboard as the migrations keep it.
 *
 * @param {Object} params
 * @param {{ id: string, slug: string, name: string, isPublic?: boolean }} params.board - The board.
 * @param {string} params.userId - Id of its member.
 * @param {string} params.updatedAt - ISO date of its last change.
 * @returns {Promise<D1Result>} The insert.
 */
const storeBoard = ({ board: { id, slug, name, isPublic = true }, userId, updatedAt }) => db
	.prepare(`INSERT INTO boards (id, userId, name, pedals, description, isPublic, slug, createdAt, updatedAt)
		VALUES (?, ?, ?, '[{"id":"abgate","isOn":true}]', '', ?, ?, ?, ?)`)
	.bind(id, userId, name, isPublic ? 1 : 0, slug, updatedAt, updatedAt)
	.run();

/**
 * Calls the test server as the owner, unless the headers say otherwise, and reads its answer.
 *
 * @param {Object} params
 * @param {string} params.path - Path under /api.
 * @param {string} [params.method] - HTTP method, GET by default.
 * @param {unknown} [params.json] - Body, sent as JSON.
 * @param {Record<string, string>} [params.headers] - Headers, those of the owner by default.
 * @returns {Promise<{ status: number, body: any, cacheControl: string | null }>} The answer.
 */
const callApi = async ({ path, method = 'GET', json, headers = OWNER.headers }) => {
	const response = await callServer({
		port: HIDDEN_BOARDS_SERVER_PORT,
		path,
		method,
		body: json === undefined ? undefined : JSON.stringify(json),
		contentType: 'application/json',
		headers
	});
	return { status: response.status, body: await response.json(), cacheControl: response.headers.get('Cache-Control') };
};

/**
 * Hides or shows a pedalboard again, as the owner unless the headers say otherwise.
 *
 * @param {Object} params
 * @param {string} params.slug - Slug of its page.
 * @param {unknown} params.json - Body of the change.
 * @param {Record<string, string>} [params.headers] - Headers, those of the owner by default.
 * @returns {Promise<{ status: number, body: any }>} The answer.
 */
const changeHiding = ({ slug, json, headers }) => callApi({ path: `/admin/boards/${slug}`, method: 'PATCH', json, headers });

/**
 * Lists the actions of the log about a board, in order.
 *
 * @param {string} boardId - Id of the board.
 * @returns {Promise<string[]>} The actions.
 */
const readActions = async (boardId) => {
	const { results } = await db.prepare('SELECT action FROM admin_log WHERE boardId = ? ORDER BY createdAt, rowid').bind(boardId).all();
	return results.map(({ action }) => action);
};

beforeEach(async () => {
	await storeBoard({ board: RIG, userId: LEA.id, updatedAt: '2026-12-02T10:00:00.000Z' });
	await storeBoard({ board: CRUNCH, userId: LEA.id, updatedAt: '2026-12-01T10:00:00.000Z' });
	await storeBoard({ board: DRAFT, userId: LEA.id, updatedAt: '2026-12-01T10:00:00.000Z' });
	await storeBoard({ board: OWN, userId: OWNER.id, updatedAt: '2026-12-01T10:00:00.000Z' });
});

afterEach(async () => {
	sentEmails.length = 0;
	await db.prepare('DELETE FROM boards WHERE userId IN (?, ?)').bind(LEA.id, OWNER.id).run();
});

afterAll(async () => {
	await db.prepare('DELETE FROM users WHERE email IN (?, ?)').bind(OWNER_EMAIL, LEA_EMAIL).run();
});

describe('the checks', () => {
	const REQUESTS = [
		['GET /admin/boards', { path: '/admin/boards' }],
		['GET /admin/boards/:slug', { path: `/admin/boards/${RIG.slug}` }],
		['PATCH /admin/boards/:slug', { path: `/admin/boards/${RIG.slug}`, method: 'PATCH', json: { isHidden: true, reason: REASON } }]
	];
	const VISITORS = [
		['a visitor signed out', { Origin: SITE_ORIGIN }, 401, MESSAGES.signInToContinue],
		['a member who is not the owner', () => LEA.headers, 403, MESSAGES.roleRequired]
	];
	const CASES = REQUESTS.flatMap(([route, request]) => VISITORS.map(visitor => [route, ...visitor, request]));

	it.each(CASES)('refuses %s to %s, and hides nothing', async (route, visitor, headers, status, msg, request) => {
		const answer = await callApi({ ...request, headers: typeof headers === 'function' ? headers() : headers });

		expect(answer.status).toBe(status);
		expect(answer.body).toEqual({ msg });
		expect(await readActions(RIG.id)).toEqual([]);
		expect(sentEmails).toEqual([]);
	});

	it('refuses a change sent from another site', async () => {
		const { status } = await changeHiding({
			slug: RIG.slug, json: { isHidden: true, reason: REASON }, headers: { ...OWNER.headers, Origin: 'https://example.com' }
		});

		expect(status).toBe(403);
		expect(await readActions(RIG.id)).toEqual([]);
	});

	it('takes a change from the admin too', async () => {
		const { status } = await changeHiding({
			slug: RIG.slug, json: { isHidden: true, reason: REASON }, headers: { ...OWNER.headers, Origin: ADMIN_ORIGIN }
		});

		expect(status).toBe(200);
	});
});

describe('GET /admin/boards', () => {
	/**
	 * Lists the hidden boards as the owner.
	 *
	 * @returns {Promise<{ status: number, body: any, cacheControl: string | null }>} The answer.
	 */
	const listHidden = () => callApi({ path: '/admin/boards' });

	it('says that no board is hidden', async () => {
		const { status, body, cacheControl } = await listHidden();

		expect(status).toBe(200);
		expect(body).toEqual({ msg: MESSAGES.hiddenBoardsFound, data: { boards: [], total: 0 } });
		expect(cacheControl).toBe('no-store');
	});

	it('lists the hidden boards, the last hidden first, with their author, reason and date', async () => {
		await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason: REASON } });
		await changeHiding({ slug: CRUNCH.slug, json: { isHidden: true, reason: 'Spam.' } });
		await db.prepare("UPDATE boards SET hiddenAt = '2026-12-03T10:00:00.000Z' WHERE id = ?").bind(RIG.id).run();
		await db.prepare("UPDATE boards SET hiddenAt = '2026-12-04T10:00:00.000Z' WHERE id = ?").bind(CRUNCH.id).run();

		const { body } = await listHidden();

		expect(body.data).toEqual({
			boards: [
				{
					slug: CRUNCH.slug, name: CRUNCH.name, author: { name: 'Léa Martin', email: LEA_EMAIL }, reason: 'Spam.', hiddenAt: '2026-12-04T10:00:00.000Z'
				},
				{
					slug: RIG.slug, name: RIG.name, author: { name: 'Léa Martin', email: LEA_EMAIL }, reason: REASON, hiddenAt: '2026-12-03T10:00:00.000Z'
				}
			],
			total: 2
		});
	});

	it('leaves out a board shown again, and gives an empty name for an author without one', async () => {
		await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason: REASON } });
		await changeHiding({ slug: CRUNCH.slug, json: { isHidden: true, reason: REASON } });
		await changeHiding({ slug: CRUNCH.slug, json: { isHidden: false } });
		await db.prepare("UPDATE users SET name = '' WHERE id = ?").bind(LEA.id).run();

		try {
			const { body } = await listHidden();

			expect(body.data.boards.map(({ slug }) => slug)).toEqual([RIG.slug]);
			expect(body.data.boards[0].author).toEqual({ name: '', email: LEA_EMAIL });
		} finally {
			await db.prepare('UPDATE users SET name = ? WHERE id = ?').bind('Léa Martin', LEA.id).run();
		}
	});

	it('leaves out a board of a member suspended since, until they are restored', async () => {
		await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason: REASON } });
		await db.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").bind(LEA.id).run();

		try {
			expect((await listHidden()).body.data).toEqual({ boards: [], total: 0 });
		} finally {
			await db.prepare("UPDATE users SET status = 'active' WHERE id = ?").bind(LEA.id).run();
		}

		expect((await listHidden()).body.data.total).toBe(1);
	});
});

describe('GET /admin/boards/:slug', () => {
	it('gives a public board as the owner sees it, without its id or the address of its author', async () => {
		const { status, body, cacheControl } = await callApi({ path: `/admin/boards/${RIG.slug}` });

		expect(status).toBe(200);
		expect(cacheControl).toBe('no-store');
		expect(body).toEqual({
			msg: MESSAGES.boardOfOwnerFound,
			data: {
				slug: RIG.slug,
				name: RIG.name,
				description: '',
				pedals: [{ id: 'abgate', isOn: true }],
				updatedAt: '2026-12-02T10:00:00.000Z',
				author: { name: 'Léa Martin' },
				otherBoards: [{ slug: CRUNCH.slug, name: CRUNCH.name, pedalCount: 1 }],
				isHidden: false,
				hiddenReason: '',
				isOwnBoard: false
			}
		});
	});

	it('tells the owner which board is theirs', async () => {
		const { body } = await callApi({ path: `/admin/boards/${OWN.slug}` });

		expect(body.data).toMatchObject({ isOwnBoard: true, isHidden: false });
	});

	it.each([
		['a private board', DRAFT.slug],
		['an unknown slug', 'unknwnunknwn'],
		['a slug that the API cannot draw', 'NOT-A-SLUG']
	])('answers 404 for %s', async (label, slug) => {
		const { status, body } = await callApi({ path: `/admin/boards/${slug}` });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.boardNotFound });
	});
});

describe('PATCH /admin/boards/:slug', () => {
	it('hides a board from everyone else, writes the log, and emails its author the reason', async () => {
		const { status, body } = await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason: `  ${REASON}  ` } });

		expect(status).toBe(200);
		expect(body.msg).toBe(MESSAGES.boardHidden);
		expect(body.data).toMatchObject({ slug: RIG.slug, isHidden: true, hiddenReason: REASON, isOwnBoard: false });
		expect(await readActions(RIG.id)).toEqual(['hide_board']);
		expect(sentEmails).toHaveLength(1);
		const [email] = sentEmails;
		expect(email.to).toBe(LEA_EMAIL);
		expect(email.subject).toBe(`Your pedalboard ${RIG.name} is hidden`);
		expect(email.text).toContain(`> ${REASON}`);
		expect(email.text).toContain(`To appeal, write to ${CONTACT_ADDRESS}.`);
		expect(email.text).toContain(`${SITE_ORIGIN}/me/boards`);

		const publicRead = await callApi({ path: `/boards/${RIG.slug}`, headers: {} });
		const otherRead = await callApi({ path: `/boards/${CRUNCH.slug}`, headers: {} });
		const ownerRead = await callApi({ path: `/admin/boards/${RIG.slug}` });

		expect(publicRead.status).toBe(404);
		expect(otherRead.body.data.otherBoards).toEqual([]);
		expect(ownerRead.body.data).toMatchObject({ isHidden: true, hiddenReason: REASON });
	});

	it('shows it again, writes the log, and emails its author the link', async () => {
		await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason: REASON } });
		sentEmails.length = 0;

		const { status, body } = await changeHiding({ slug: RIG.slug, json: { isHidden: false } });

		expect(status).toBe(200);
		expect(body.msg).toBe(MESSAGES.boardShown);
		expect(body.data).toMatchObject({ isHidden: false, hiddenReason: '' });
		expect(await readActions(RIG.id)).toEqual(['hide_board', 'show_board']);
		expect(sentEmails.map(({ to, subject }) => ({ to, subject }))).toEqual([
			{ to: LEA_EMAIL, subject: `Your pedalboard ${RIG.name} is public again` }
		]);
		expect(sentEmails[0].text).toContain(`${SITE_ORIGIN}/b/${RIG.slug}`);
		expect((await callApi({ path: `/boards/${RIG.slug}`, headers: {} })).status).toBe(200);
	});

	it('sends nothing and logs nothing when the board already is as asked', async () => {
		await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason: REASON } });
		sentEmails.length = 0;

		const again = await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason: 'Another reason.' } });
		const shown = await changeHiding({ slug: CRUNCH.slug, json: { isHidden: false } });

		expect(again.status).toBe(200);
		expect(again.body.data.hiddenReason).toBe(REASON);
		expect(shown.status).toBe(200);
		expect(sentEmails).toEqual([]);
		expect(await readActions(RIG.id)).toEqual(['hide_board']);
		expect(await readActions(CRUNCH.id)).toEqual([]);
	});

	it('keeps the author from making a hidden board public or private, but not from renaming or deleting it', async () => {
		await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason: REASON } });
		const leaHeaders = LEA.headers;

		const visibility = await callApi({ path: `/me/boards/${RIG.id}`, method: 'PATCH', json: { isPublic: false }, headers: leaHeaders });
		const renamed = await callApi({ path: `/me/boards/${RIG.id}`, method: 'PATCH', json: { name: 'Clean rig' }, headers: leaHeaders });
		const listed = await callApi({ path: '/me/boards', headers: leaHeaders });
		const deleted = await callApi({ path: `/me/boards/${RIG.id}`, method: 'DELETE', headers: leaHeaders });

		expect(visibility).toMatchObject({ status: 409, body: { msg: MESSAGES.boardHiddenByOwner } });
		expect(renamed.body.data).toMatchObject({ name: 'Clean rig', isPublic: true, isHidden: true, hiddenReason: REASON });
		expect(listed.body.data.find(({ id }) => id === RIG.id)).toMatchObject({ isHidden: true, hiddenReason: REASON });
		expect(deleted.status).toBe(200);
	});

	it('refuses to hide a board of the owner', async () => {
		const { status, body } = await changeHiding({ slug: OWN.slug, json: { isHidden: true, reason: REASON } });

		expect(status).toBe(403);
		expect(body).toEqual({ msg: MESSAGES.ownBoardUnchanged });
		expect(await readActions(OWN.id)).toEqual([]);
	});

	it.each([
		['a private board', DRAFT.slug],
		['an unknown slug', 'unknwnunknwn'],
		['a slug that the API cannot draw', 'NOT-A-SLUG']
	])('answers 404 for %s', async (label, slug) => {
		const { status, body } = await changeHiding({ slug, json: { isHidden: true, reason: REASON } });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.boardNotFound });
		expect(sentEmails).toEqual([]);
	});

	it.each([
		['no reason', { isHidden: true }],
		['a reason of spaces', { isHidden: true, reason: '   ' }],
		['a reason that is not a text', { isHidden: true, reason: 42 }],
		['a reason too long', { isHidden: true, reason: 'x'.repeat(MAX_HIDING_REASON_LENGTH + 1) }],
		['a reason with a control character', { isHidden: true, reason: 'Spam\u0000' }],
		['no isHidden', { reason: REASON }],
		['an isHidden written as text', { isHidden: 'true', reason: REASON }],
		['no body', undefined]
	])('refuses a change with %s', async (label, json) => {
		const { status } = await changeHiding({ slug: RIG.slug, json });

		expect(status).toBe(400);
		expect(await readActions(RIG.id)).toEqual([]);
		expect(sentEmails).toEqual([]);
	});

	it(`takes a reason of ${MAX_HIDING_REASON_LENGTH} characters, an emoji as one, over several lines`, async () => {
		const reason = `${'🎸'.repeat(MAX_HIDING_REASON_LENGTH - 2)}\nx`;

		const { status, body } = await changeHiding({ slug: RIG.slug, json: { isHidden: true, reason } });

		expect(status).toBe(200);
		expect(body.data.hiddenReason).toBe(reason);
	});
});
