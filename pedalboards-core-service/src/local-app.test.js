// Tests of the local API in src/local-app.js: the fixed member of each role, the admin and account
// routes that it calls, and the plugins and pictures that the admin creates.
import { env } from 'cloudflare:workers';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { callServer } from '../test/call-server.js';
import { MESSAGES, ROLES } from './constants.js';
import { createNotifier, toAuthorRoleEmail } from './email.js';
import {
	createConsoleEmailSender, createLocalApp, LOCAL_MEMBERS, LOCAL_ORIGINS
} from './local-app.js';
import { deletePluginImage } from './storage/images.js';

const { DB: db, IMAGES: images } = env;

// Ports of the test servers, apart from those of the other test files: the owner, a member, then
// the owner with a notifier that keeps the emails
const LOCAL_SERVER_PORT = 9006;
const LOCAL_MEMBER_SERVER_PORT = 9016;
const LOCAL_NOTIFIED_SERVER_PORT = 9017;

// Origin of the local API, which serves the pictures that it stores
const LOCAL_ORIGIN = 'http://localhost:8080';

// Page of the admin, from its development server
const ADMIN_PAGE = { Origin: LOCAL_ORIGINS[1] };

const ID = 'local-gate';
const PNG_BYTES = new Uint8Array([137, 80, 78, 71]);

createLocalApp({ db, images, publicOrigin: LOCAL_ORIGIN }).listen(LOCAL_SERVER_PORT);
createLocalApp({ db, images, publicOrigin: LOCAL_ORIGIN, role: ROLES.member }).listen(LOCAL_MEMBER_SERVER_PORT);

// The emails that the third server sent
const sentEmails = [];

createLocalApp({
	db,
	images,
	publicOrigin: LOCAL_ORIGIN,
	notify: async (email) => {
		sentEmails.push(email);
		return true;
	}
}).listen(LOCAL_NOTIFIED_SERVER_PORT);

afterEach(async () => {
	await db.prepare('DELETE FROM plugins WHERE id = ?').bind(ID).run();
	await deletePluginImage({ images, id: ID });
});

afterAll(async () => {
	const ids = Object.values(LOCAL_MEMBERS).map(({ id }) => id);
	await db.prepare('DELETE FROM users WHERE id IN (?, ?, ?)').bind(...ids).run();
});

describe('createLocalApp', () => {
	it('signs the admin routes in as the owner of the local API, without a session', async () => {
		const response = await callServer({ port: LOCAL_SERVER_PORT, path: '/admin/me' });

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ msg: MESSAGES.ownerFound, data: { ...LOCAL_MEMBERS.owner, image: null } });
	});

	it('gives the account routes the same member, whose name they change', async () => {
		const renamed = await callServer({
			port: LOCAL_SERVER_PORT,
			method: 'PATCH',
			path: '/me',
			body: JSON.stringify({ name: 'Renamed owner' }),
			contentType: 'application/json',
			headers: ADMIN_PAGE
		});
		const read = await callServer({ port: LOCAL_SERVER_PORT, path: '/me' });

		expect(renamed.status).toBe(200);
		expect((await read.json()).data).toMatchObject({ id: LOCAL_MEMBERS.owner.id, name: 'Renamed owner', role: ROLES.owner });
	});

	it('keeps the admin routes from a member of another role, as the deployed Worker does', async () => {
		const admin = await callServer({ port: LOCAL_MEMBER_SERVER_PORT, path: '/admin/me' });
		const account = await callServer({ port: LOCAL_MEMBER_SERVER_PORT, path: '/me' });

		expect(admin.status).toBe(403);
		expect(await admin.json()).toEqual({ msg: MESSAGES.roleRequired });
		expect((await account.json()).data).toMatchObject({ id: LOCAL_MEMBERS.member.id, role: ROLES.member, signInMethod: null });
	});

	it('lets the member propose plugins, and keeps the owner from it', async () => {
		const member = await callServer({ port: LOCAL_MEMBER_SERVER_PORT, path: '/me/submissions' });
		const owner = await callServer({ port: LOCAL_SERVER_PORT, path: '/me/submissions' });

		expect(member.status).toBe(200);
		expect((await member.json()).data).toEqual({ plugins: [], submissions: [] });
		expect(owner.status).toBe(403);
	});

	it('links its emails to the local admin', async () => {
		// The member check writes the fixed member in D1
		await callServer({ port: LOCAL_MEMBER_SERVER_PORT, path: '/me' });

		await callServer({
			port: LOCAL_NOTIFIED_SERVER_PORT,
			method: 'PATCH',
			path: `/admin/members/${LOCAL_MEMBERS.member.id}`,
			headers: ADMIN_PAGE,
			body: JSON.stringify({ role: ROLES.author }),
			contentType: 'application/json'
		});

		expect(sentEmails.map(({ to }) => to)).toEqual([LOCAL_MEMBERS.member.email]);
		expect(sentEmails[0].text).toContain('Open your plugins: http://localhost:3002/my-plugins');
		await db.prepare('UPDATE users SET role = ? WHERE id = ?').bind(ROLES.member, LOCAL_MEMBERS.member.id).run();
	});

	it('refuses a change from a page of another site', async () => {
		const response = await callServer({
			port: LOCAL_SERVER_PORT, method: 'DELETE', path: `/admin/plugins/${ID}`, headers: { Origin: 'https://other.example' }
		});

		expect(response.status).toBe(403);
	});

	it('reads a created plugin and serves its image at its local address', async () => {
		const form = new FormData();
		form.set('name', 'Local Gate');
		form.set('image', new File([PNG_BYTES], 'gate.png', { type: 'image/png' }));

		const created = await callServer({
			port: LOCAL_SERVER_PORT, method: 'POST', path: '/admin/plugins', form, headers: ADMIN_PAGE
		});
		const read = await callServer({ port: LOCAL_SERVER_PORT, path: `/plugin/${ID}` });
		const { data } = await read.json();
		const imageUrl = new URL(data.screenshotUrl);
		const image = await callServer({ port: LOCAL_SERVER_PORT, path: imageUrl.pathname.replace(/^\/api/, '') });

		expect(created.status).toBe(201);
		expect(created.headers.get('Cache-Control')).toBe('no-store');
		expect(read.status).toBe(200);
		expect(read.headers.get('Cache-Control')).toBe('public, max-age=60');
		expect(data).toMatchObject({ _id: ID, name: 'Local Gate' });
		expect(imageUrl.origin).toBe(LOCAL_ORIGIN);
		expect(image.status).toBe(200);
		expect(image.headers.get('Cache-Control')).toBe('public, max-age=60');
		expect(new Uint8Array(await image.arrayBuffer())).toEqual(PNG_BYTES);
	});

	it('answers 404 in JSON to an unknown route', async () => {
		const response = await callServer({ port: LOCAL_SERVER_PORT, path: '/unknown' });

		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({ msg: MESSAGES.routeNotFound });
	});
});

describe('createConsoleEmailSender', () => {
	it('writes the address, the subject and the text version of each email', async () => {
		const log = vi.fn();
		const email = toAuthorRoleEmail({ to: 'member@local.test', adminOrigin: LOCAL_ORIGINS[1] });

		await expect(createNotifier({ sendEmail: createConsoleEmailSender({ log }) })(email)).resolves.toBe(true);

		expect(log).toHaveBeenCalledWith(`Email to member@local.test: ${email.subject}\n\n${email.text}`);
	});
});
