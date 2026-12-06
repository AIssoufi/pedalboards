// Tests of the members routes in src/routes/members.js, as the deployed Worker mounts them: behind
// the origin, the session and the owner role (src/worker-app.js), through a test server.
import { env } from 'cloudflare:workers';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
	ADMIN_ORIGIN, signInByLink, toTestAuthSettings, toTestEmail
} from '../../test/accounts.js';
import { callServer } from '../../test/call-server.js';
import { MESSAGES, ROLES } from '../constants.js';
import { listMemberLog } from '../db/admin-log.js';
import { insertPlugin } from '../db/plugin-writes.js';
import { createWorkerApp } from '../worker-app.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const MEMBERS_SERVER_PORT = 9014;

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
}).listen(MEMBERS_SERVER_PORT);

const OWNER_EMAIL = toTestEmail('members-owner');
const LEA_EMAIL = toTestEmail('members-lea');

/**
 * Signs a visitor in, then gives their account a role and a name.
 *
 * @param {Object} params
 * @param {string} params.email - Their address.
 * @param {string} params.role - Their role.
 * @param {string} params.name - Their display name.
 * @param {string} params.ip - Their IP address.
 * @returns {Promise<{ id: string, headers: Record<string, string> }>} Their id, and the headers of
 *   their requests from the admin.
 */
const signInAs = async ({ email, role, name, ip }) => {
	const cookie = await signInByLink({ port: MEMBERS_SERVER_PORT, sentLinks, email, ip });
	const row = await db.prepare('UPDATE users SET role = ?, name = ?, createdAt = ? WHERE email = ? RETURNING id')
		.bind(role, name, '2026-10-01T10:00:00.000Z', email)
		.first();
	return { id: row.id, headers: { Cookie: cookie, Origin: ADMIN_ORIGIN } };
};

const OWNER = await signInAs({ email: OWNER_EMAIL, role: ROLES.owner, name: 'Issoufi ADAM', ip: '192.0.2.51' });
const LEA = await signInAs({ email: LEA_EMAIL, role: ROLES.member, name: 'Léa Martin', ip: '192.0.2.52' });

// Members written in D1, who joined after the owner and Léa
const TOM = { id: 'members-tom', name: 'Tom Becker', email: toTestEmail('members-tom') };
const NADIA = { id: 'members-nadia', name: 'Nadia 100%_off', email: toTestEmail('members-nadia') };

// A plugin credited to Tom
const TOM_PLUGIN = {
	id: 'members-tb-fuzz', name: 'TB Fuzz', brand: 'TB Labs', categories: ['Distortion'], author: { name: 'Tom' }, controlPorts: []
};

/**
 * Writes a member in D1, as a sign-up does.
 *
 * @param {Object} params
 * @param {Object} params.member - Their id, name and address.
 * @param {string} params.createdAt - ISO date of their sign-up.
 * @returns {Promise<void>} Settles once written.
 */
const insertMember = async ({ member: { id, name, email }, createdAt }) => {
	await db.prepare("INSERT INTO users (id, name, email, createdAt, updatedAt, role) VALUES (?, ?, ?, ?, ?, 'member')")
		.bind(id, name, email, createdAt, createdAt)
		.run();
};

/**
 * Calls the test server as the owner, unless the headers say otherwise, and reads its JSON answer.
 *
 * @param {Object} params
 * @param {string} params.path - Path and query under /api.
 * @param {string} [params.method] - HTTP method, GET by default.
 * @param {unknown} [params.json] - Body, sent as JSON.
 * @param {Record<string, string>} [params.headers] - Headers, those of the owner by default.
 * @returns {Promise<{ status: number, body: any }>} The answer.
 */
const callApi = async ({ path, method = 'GET', json, headers = OWNER.headers }) => {
	const response = await callServer({
		port: MEMBERS_SERVER_PORT,
		path,
		method,
		body: json === undefined ? undefined : JSON.stringify(json),
		contentType: 'application/json',
		headers
	});
	return { status: response.status, body: await response.json() };
};

/**
 * Changes a member as the owner.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the member.
 * @param {Object} params.change - The change.
 * @param {Record<string, string>} [params.headers] - Headers, those of the owner by default.
 * @returns {Promise<{ status: number, body: any }>} The answer.
 */
const changeAs = ({ id, change, headers }) => callApi({ path: `/admin/members/${id}`, method: 'PATCH', json: change, headers });

/**
 * Lists the actions that the log keeps about a member, in order.
 *
 * @param {string} memberId - Their id.
 * @returns {Promise<string[]>} The actions.
 */
const readActions = async memberId => (await listMemberLog({ db, memberId })).map(({ action }) => action);

/**
 * Lists the names of the members that a search gives, in order, among those of these tests.
 *
 * @param {string} [query] - The search.
 * @returns {Promise<string[]>} Their names.
 */
const searchNames = async (query) => {
	const path = query === undefined ? '/admin/members' : `/admin/members?query=${encodeURIComponent(query)}`;
	const { body } = await callApi({ path });
	return body.data.members.filter(({ email }) => email.startsWith('members-')).map(({ name }) => name);
};

beforeEach(async () => {
	await insertMember({ member: TOM, createdAt: '2026-11-02T10:00:00.000Z' });
	await insertMember({ member: NADIA, createdAt: '2026-12-03T10:00:00.000Z' });
	await insertPlugin({ db, plugin: TOM_PLUGIN });
	await db.prepare('UPDATE plugins SET memberId = ? WHERE id = ?').bind(TOM.id, TOM_PLUGIN.id).run();
	await db.prepare(`INSERT INTO boards (id, userId, name, pedals, slug, createdAt, updatedAt)
		VALUES ('members-board', ?, 'Rig', '[]', 'members-board-slug', '2026-12-01', '2026-12-01')`).bind(TOM.id).run();
});

afterEach(async () => {
	sentEmails.length = 0;
	await db.prepare('DELETE FROM plugins WHERE id = ?').bind(TOM_PLUGIN.id).run();
	await db.prepare('DELETE FROM users WHERE id IN (?, ?)').bind(TOM.id, NADIA.id).run();
	await db.prepare("UPDATE users SET role = 'member', status = 'active', suspensionReason = NULL WHERE id = ?").bind(LEA.id).run();
});

afterAll(async () => {
	await db.prepare('DELETE FROM users WHERE email IN (?, ?)').bind(OWNER_EMAIL, LEA_EMAIL).run();
});

describe('the checks', () => {
	const REQUESTS = [
		['GET /admin/members', { path: '/admin/members' }],
		['PATCH /admin/members/:id', { path: `/admin/members/${TOM.id}`, method: 'PATCH', json: { role: 'author' } }]
	];
	const VISITORS = [
		['a visitor signed out', { Origin: ADMIN_ORIGIN }, 401, MESSAGES.signInToContinue],
		['a member who is not the owner', LEA.headers, 403, MESSAGES.roleRequired]
	];
	const CASES = REQUESTS.flatMap(([route, request]) => VISITORS.map(visitor => [route, ...visitor, request]));

	it.each(CASES)('refuses %s to %s, and changes no one', async (route, visitor, headers, status, msg, request) => {
		const answer = await callApi({ ...request, headers });

		expect(answer.status).toBe(status);
		expect(answer.body).toEqual({ msg });
		expect(await db.prepare('SELECT role FROM users WHERE id = ?').bind(TOM.id).first()).toEqual({ role: 'member' });
	});
});

describe('GET /admin/members', () => {
	it('lists the owner first, then by sign-up, with their boards and plugins', async () => {
		const { status, body } = await callApi({ path: '/admin/members' });

		expect(status).toBe(200);
		expect(body.msg).toBe(MESSAGES.membersFound);
		const ours = body.data.members.filter(({ email }) => email.startsWith('members-'));
		expect(ours.map(({ name }) => name)).toEqual(['Issoufi ADAM', 'Léa Martin', 'Tom Becker', 'Nadia 100%_off']);
		expect(ours[2]).toEqual({
			id: TOM.id,
			name: 'Tom Becker',
			email: TOM.email,
			role: 'member',
			status: 'active',
			createdAt: '2026-11-02T10:00:00.000Z',
			boardCount: 1,
			pluginCount: 1
		});
		expect(body.data.total).toBeGreaterThanOrEqual(4);
	});

	it.each([
		['a part of a name, whatever its case', 'BECK', ['Tom Becker']],
		['a part of an address', 'members-nad', ['Nadia 100%_off']],
		['the wildcards of SQL as plain characters', '%_', ['Nadia 100%_off']],
		['a name that no one has', 'zzz', []]
	])('searches %s', async (label, query, names) => {
		expect(await searchNames(query)).toEqual(names);
	});

	it('counts the members that the search finds', async () => {
		const { body } = await callApi({ path: '/admin/members?query=members-tom' });

		expect(body.data.total).toBe(1);
	});

	it('refuses a search too long', async () => {
		const { status } = await callApi({ path: `/admin/members?query=${'a'.repeat(101)}` });

		expect(status).toBe(400);
	});
});

describe('PATCH /admin/members/:id', () => {
	it('makes a member an author, then takes the role back, each in the log', async () => {
		const made = await changeAs({ id: TOM.id, change: { role: 'author' } });
		const removed = await changeAs({ id: TOM.id, change: { role: 'member' } });

		expect(made.status).toBe(200);
		expect(made.body.msg).toBe(MESSAGES.memberChanged);
		expect(made.body.data).toMatchObject({ id: TOM.id, role: 'author', pluginCount: 1 });
		expect(removed.body.data.role).toBe('member');
		expect(await readActions(TOM.id)).toEqual(['make_author', 'remove_author']);
		const [entry] = await listMemberLog({ db, memberId: TOM.id });
		expect(entry).toMatchObject({ actorId: OWNER.id, submissionId: null, pluginId: null });
	});

	it('tells a member made author by email, and no one of a role taken back or a change already held', async () => {
		await changeAs({ id: TOM.id, change: { role: 'author' } });
		await changeAs({ id: TOM.id, change: { role: 'author' } });
		await changeAs({ id: TOM.id, change: { role: 'member' } });
		await changeAs({ id: NADIA.id, change: { status: 'active' } });

		expect(sentEmails.map(({ to, subject }) => ({ to, subject })))
			.toEqual([{ to: TOM.email, subject: 'You can now propose plugins on Pedalboards' }]);
		expect(sentEmails[0].text).toContain('Open your plugins: https://admin.pedalboards.issoufi.fr/my-plugins');
	});

	it('tells a suspended member why by email, keeps the reason, and tells them of their restoration', async () => {
		const suspended = await changeAs({ id: NADIA.id, change: { status: 'suspended', reason: '  Spam in every board.  ' } });
		const kept = await db.prepare('SELECT suspensionReason FROM users WHERE id = ?').bind(NADIA.id).first();
		const restored = await changeAs({ id: NADIA.id, change: { status: 'active' } });
		const erased = await db.prepare('SELECT suspensionReason FROM users WHERE id = ?').bind(NADIA.id).first();

		expect(suspended.status).toBe(200);
		expect(restored.status).toBe(200);
		expect(kept).toEqual({ suspensionReason: 'Spam in every board.' });
		expect(erased).toEqual({ suspensionReason: null });
		expect(sentEmails.map(({ to, subject }) => ({ to, subject }))).toEqual([
			{ to: NADIA.email, subject: 'Your Pedalboards account is suspended' },
			{ to: NADIA.email, subject: 'Your Pedalboards account is active again' }
		]);
		expect(sentEmails[0].text).toContain('> Spam in every board.');
		expect(sentEmails[0].text).toContain('To contest it, write to contact@issoufi.fr.');
		expect(sentEmails[1].text).toContain('Sign in: https://pedalboards.issoufi.fr/signin');
		expect(await readActions(NADIA.id)).toEqual(['suspend', 'restore']);
	});

	it('sends nothing again to a member already suspended', async () => {
		await changeAs({ id: NADIA.id, change: { status: 'suspended', reason: 'Spam.' } });
		const again = await changeAs({ id: NADIA.id, change: { status: 'suspended', reason: 'Other reason.' } });

		expect(again.status).toBe(200);
		expect(sentEmails).toHaveLength(1);
		expect(await db.prepare('SELECT suspensionReason FROM users WHERE id = ?').bind(NADIA.id).first())
			.toEqual({ suspensionReason: 'Spam.' });
	});

	it.each([
		['without a reason', { status: 'suspended' }],
		['with a blank reason', { status: 'suspended', reason: '   ' }],
		['with a reason that is not a text', { status: 'suspended', reason: 42 }],
		['with a reason of more than 500 characters', { status: 'suspended', reason: 'a'.repeat(501) }],
		['with a control character in the reason', { status: 'suspended', reason: 'Spam\u0007' }]
	])('refuses a suspension %s, and sends nothing', async (label, change) => {
		const { status } = await changeAs({ id: NADIA.id, change });

		expect(status).toBe(400);
		expect(await db.prepare('SELECT status, suspensionReason FROM users WHERE id = ?').bind(NADIA.id).first())
			.toEqual({ status: 'active', suspensionReason: null });
		expect(sentEmails).toEqual([]);
		expect(await readActions(NADIA.id)).toEqual([]);
	});

	it('takes a reason of 500 characters, emoji counted as one', async () => {
		const { status } = await changeAs({ id: NADIA.id, change: { status: 'suspended', reason: '🎸'.repeat(500) } });

		expect(status).toBe(200);
	});

	it.each([
		['a restoration', { status: 'active', reason: 'Back.' }],
		['a role', { role: 'author', reason: 'Good plugins.' }]
	])('refuses a reason with %s', async (label, change) => {
		const { status } = await changeAs({ id: TOM.id, change });

		expect(status).toBe(400);
	});

	it('logs nothing when the member already holds the value', async () => {
		const { status, body } = await changeAs({ id: TOM.id, change: { status: 'active' } });

		expect(status).toBe(200);
		expect(body.data.status).toBe('active');
		expect(await readActions(TOM.id)).toEqual([]);
	});

	it('suspends a member, which ends their sessions, then restores them', async () => {
		const suspended = await changeAs({ id: LEA.id, change: { status: 'suspended', reason: 'Spam.' } });

		expect(suspended.body.data.status).toBe('suspended');
		expect(await db.prepare('SELECT COUNT(*) AS count FROM sessions WHERE userId = ?').bind(LEA.id).first()).toEqual({ count: 0 });
		const refused = await callApi({ path: '/admin/members', headers: LEA.headers });
		expect(refused.status).toBe(401);

		const restored = await changeAs({ id: LEA.id, change: { status: 'active' } });

		expect(restored.body.data.status).toBe('active');
		expect(await readActions(LEA.id)).toEqual(['suspend', 'restore']);
	});

	it('refuses to change the owner, by their own id or another owner', async () => {
		await db.prepare("UPDATE users SET role = 'owner' WHERE id = ?").bind(NADIA.id).run();

		const own = await changeAs({ id: OWNER.id, change: { status: 'suspended', reason: 'Spam.' } });
		const other = await changeAs({ id: NADIA.id, change: { role: 'member' } });

		expect(own).toEqual({ status: 403, body: { msg: MESSAGES.ownerUnchanged } });
		expect(other).toEqual({ status: 403, body: { msg: MESSAGES.ownerUnchanged } });
		expect(await db.prepare('SELECT status FROM users WHERE id = ?').bind(OWNER.id).first()).toEqual({ status: 'active' });
		expect(await db.prepare('SELECT role FROM users WHERE id = ?').bind(NADIA.id).first()).toEqual({ role: 'owner' });
		expect(await readActions(NADIA.id)).toEqual([]);
	});

	it('answers 404 for an unknown member', async () => {
		const { status, body } = await changeAs({ id: 'unknown', change: { role: 'author' } });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.memberNotFound });
	});

	it.each([
		['the owner role', { role: 'owner' }],
		['a role and a status', { role: 'author', status: 'active' }],
		['an address', { email: 'x@example.com' }]
	])('refuses a change to %s', async (label, change) => {
		const { status } = await changeAs({ id: TOM.id, change });

		expect(status).toBe(400);
		expect(await db.prepare('SELECT role, status FROM users WHERE id = ?').bind(TOM.id).first()).toEqual({ role: 'member', status: 'active' });
	});
});
