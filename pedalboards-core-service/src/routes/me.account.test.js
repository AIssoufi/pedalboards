// Tests of the copy of the data and of the deletion of the account in src/routes/me.js, and of the
// unlinking of the sign-in methods that src/auth.js allows, through a test server and members
// signed in with a sign-in link.
import { env } from 'cloudflare:workers';
import { afterAll, describe, expect, it } from 'vitest';

import {
	ADMIN_ORIGIN, cleanAccounts, sendJson, SITE_ORIGIN, TEST_AUTH_SECRET, toCookieHeader, toTestEmail
} from '../../test/accounts.js';
import { callServer } from '../../test/call-server.js';
import { createApp } from '../app.js';
import { createAuth } from '../auth.js';
import { MESSAGES } from '../constants.js';
import { createAuthRouter } from './auth.js';
import { createMeRouter } from './me.js';

const { DB: db, IMAGES: images } = env;

// Port of the test server, apart from those of the other test files
const ACCOUNT_SERVER_PORT = 9011;

// Start of the IP addresses of the visitors, which Cloudflare gives in this header: one each, as the
// sign-in links of one address are limited to 5 a minute
const IP_HEADER_NAME = 'cf-connecting-ip';
const IP_START = '192.0.2.';

// Number of the last visitor, which ends their IP address
let visitorCount = 0;

// Session cookie of the site, over HTTPS
const SESSION_COOKIE = '__Secure-pb_session';

const CHAIN = [{ id: 'abgate', isOn: true }];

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

// The notices that the test notifier received, in order
const sentEmails = [];

/**
 * Keeps a notice.
 *
 * @param {import('../email.js').Email} email - The notice.
 * @returns {Promise<boolean>} True once kept.
 */
const notify = async (email) => {
	sentEmails.push(email);
	return true;
};

createApp(createAuthRouter(auth), createMeRouter({
	db, images, auth, origins: [SITE_ORIGIN, ADMIN_ORIGIN], notify
}))
	.listen(ACCOUNT_SERVER_PORT);

/**
 * Signs a visitor in with a sign-in link.
 *
 * @param {string} name - Part of their test address before the @.
 * @returns {Promise<{ cookie: string, email: string, id: string }>} The Cookie header of their
 *   session, their address and the id of their account.
 */
const signIn = async name => {
	const email = toTestEmail(`account-${name}`);
	visitorCount += 1;
	const ipHeader = { [IP_HEADER_NAME]: `${IP_START}${visitorCount}` };
	const sent = await sendJson({
		port: ACCOUNT_SERVER_PORT,
		path: '/auth/sign-in/magic-link',
		json: { email, callbackURL: '/me/settings' },
		headers: ipHeader
	});
	if (!sent.ok) {
		throw new Error(`No sign-in link for ${email}: ${sent.status} ${await sent.text()}`);
	}
	const { pathname, search } = new URL(sentLinks.get(email));
	const response = await callServer({
		port: ACCOUNT_SERVER_PORT, path: `${pathname.replace(/^\/api/, '')}${search}`, headers: ipHeader
	});
	const { id } = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
	return { cookie: toCookieHeader(response), email, id };
};

/**
 * Calls a route, from a page of the site.
 *
 * @param {Object} params
 * @param {string} params.cookie - Cookie header, empty when signed out.
 * @param {string} params.path - Path under /api, such as `/me/export`.
 * @param {string} [params.method] - Method, `GET` by default.
 * @param {unknown} [params.json] - Body, sent as JSON.
 * @param {string} [params.origin] - Origin of the page, the site by default.
 * @returns {Promise<{ status: number, headers: Headers, body: Object }>} The response, with its
 *   JSON body.
 */
const call = async ({ cookie, path, method = 'GET', json, origin = SITE_ORIGIN }) => {
	const response = await sendJson({
		port: ACCOUNT_SERVER_PORT, path, method, json, headers: { Cookie: cookie, Origin: origin }
	});
	return { status: response.status, headers: response.headers, body: await response.json() };
};

/**
 * Counts the rows of a member in the tables of the account.
 *
 * @param {string} id - Id of the member.
 * @returns {Promise<number>} Their rows, all tables together.
 */
const countRows = async id => {
	const row = await db.prepare(`SELECT
		(SELECT COUNT(*) FROM users WHERE id = ?1) + (SELECT COUNT(*) FROM sessions WHERE userId = ?1)
		+ (SELECT COUNT(*) FROM accounts WHERE userId = ?1) + (SELECT COUNT(*) FROM boards WHERE userId = ?1)
		+ (SELECT COUNT(*) FROM favourites WHERE userId = ?1) AS count`).bind(id).first();
	return row.count;
};

afterAll(async () => {
	await cleanAccounts(db);
});

describe('GET /api/me', () => {
	const CREDITED_IDS = ['abgate', 'mda-ambience'];

	it('counts no plugin for a member who has none', async () => {
		const member = await signIn('no-plugin');

		const { status, body } = await call({ cookie: member.cookie, path: '/me' });

		expect(status).toBe(200);
		expect(body.data).toMatchObject({ id: member.id, pluginCount: 0 });
	});

	it('counts the plugins credited to an author, and theirs only', async () => {
		const author = await signIn('two-plugins');
		const other = await signIn('one-plugin');
		await db.prepare('UPDATE plugins SET memberId = ? WHERE id IN (?, ?)').bind(author.id, ...CREDITED_IDS).run();
		await db.prepare("UPDATE plugins SET memberId = ? WHERE id = 'c-autofilter'").bind(other.id).run();

		try {
			const mine = await call({ cookie: author.cookie, path: '/me' });
			const theirs = await call({ cookie: other.cookie, path: '/me' });

			expect(mine.body.data.pluginCount).toBe(2);
			expect(theirs.body.data.pluginCount).toBe(1);
		} finally {
			await db.prepare('UPDATE plugins SET memberId = NULL WHERE memberId IN (?, ?)').bind(author.id, other.id).run();
		}
	});
});

describe('GET /api/me/export', () => {
	it('gives the member a file of their data', async () => {
		const lea = await signIn('export');
		await call({ cookie: lea.cookie, path: '/me/boards', method: 'POST', json: { name: 'Funky wah rig', pedals: CHAIN } });
		await call({ cookie: lea.cookie, path: '/me/favourites/abgate', method: 'PUT' });

		const { status, headers, body } = await call({ cookie: lea.cookie, path: '/me/export' });

		expect(status).toBe(200);
		expect(headers.get('content-disposition')).toBe('attachment; filename="pedalboards-data.json"');
		expect(headers.get('cache-control')).toBe('no-store');
		expect(body.msg).toBe(MESSAGES.memberExported);
		expect(body.data).toMatchObject({
			profile: { email: lea.email, name: '', role: 'member' },
			signInMethods: [],
			sessions: [expect.objectContaining({ ipAddress: expect.stringMatching(/^192\.0\.2\./) })],
			boards: [expect.objectContaining({ name: 'Funky wah rig', pedals: CHAIN })],
			favourites: [expect.objectContaining({ pluginId: 'abgate' })]
		});
		expect(Date.parse(body.data.exportedAt)).not.toBeNaN();
	});

	it('leaves out the session token', async () => {
		const max = await signIn('export-token');
		const token = decodeURIComponent(max.cookie.split(`${SESSION_COOKIE}=`)[1].split(';')[0]).split('.')[0];

		const { body } = await call({ cookie: max.cookie, path: '/me/export' });

		expect(JSON.stringify(body)).not.toContain(token);
	});

	it('asks a visitor to sign in', async () => {
		const { status } = await call({ cookie: '', path: '/me/export' });

		expect(status).toBe(401);
	});
});

describe('DELETE /api/me', () => {
	it('erases the account, then ends its session', async () => {
		const sam = await signIn('delete');
		await call({ cookie: sam.cookie, path: '/me/boards', method: 'POST', json: { name: 'Rig', pedals: CHAIN } });

		const deleted = await call({ cookie: sam.cookie, path: '/me', method: 'DELETE', json: { confirmation: 'DELETE' } });

		expect(deleted.status).toBe(200);
		expect(deleted.body).toEqual({ msg: MESSAGES.memberDeleted });
		expect(await countRows(sam.id)).toBe(0);
		const cleared = deleted.headers.getSetCookie().find(cookie => cookie.startsWith(`${SESSION_COOKIE}=`));
		expect(cleared).toMatch(/max-age=0/i);
		expect((await call({ cookie: sam.cookie, path: '/me' })).status).toBe(401);
	});

	it('confirms the deletion by email, to the former address only', async () => {
		const lou = await signIn('delete-email');
		sentEmails.length = 0;

		await call({ cookie: lou.cookie, path: '/me', method: 'DELETE', json: { confirmation: 'DELETE' } });
		await call({ cookie: lou.cookie, path: '/me', method: 'DELETE', json: { confirmation: 'DELETE' } });

		expect(sentEmails.map(({ to, subject }) => ({ to, subject })))
			.toEqual([{ to: lou.email, subject: 'Your Pedalboards account is deleted' }]);
	});

	it.each([
		['no-body', undefined],
		['another-word', { confirmation: 'delete' }],
		['another-type', { confirmation: ['DELETE'] }]
	])('keeps the account for %s', async (name, json) => {
		const kim = await signIn(`delete-${name}`);

		const { status } = await call({ cookie: kim.cookie, path: '/me', method: 'DELETE', json });

		expect(status).toBe(400);
		expect(await countRows(kim.id)).toBeGreaterThan(0);
	});

	it('keeps the account of the owner', async () => {
		const owner = await signIn('delete-owner');
		await db.prepare(`UPDATE users SET role = 'owner' WHERE id = ?`).bind(owner.id).run();

		const { status, body } = await call({ cookie: owner.cookie, path: '/me', method: 'DELETE', json: { confirmation: 'DELETE' } });

		expect(status).toBe(403);
		expect(body.msg).toBe(MESSAGES.ownerAccountKept);
		expect(await countRows(owner.id)).toBeGreaterThan(0);
	});

	it('refuses a request of another site', async () => {
		const ana = await signIn('delete-other-site');

		const { status } = await call({
			cookie: ana.cookie, path: '/me', method: 'DELETE', json: { confirmation: 'DELETE' }, origin: 'https://other.example'
		});

		expect(status).toBe(403);
		expect(await countRows(ana.id)).toBeGreaterThan(0);
	});

	it('asks a visitor to sign in', async () => {
		const { status } = await call({ cookie: '', path: '/me', method: 'DELETE', json: { confirmation: 'DELETE' } });

		expect(status).toBe(401);
	});
});

describe('the sign-in methods', () => {
	it('let a member disconnect their last GitHub account, as the sign-in link stays', async () => {
		const zoe = await signIn('unlink');
		const now = new Date().toISOString();
		await db.prepare(`INSERT INTO accounts (id, accountId, providerId, userId, createdAt, updatedAt)
			VALUES ('github-of-the-unlink-test', '9191', 'github', ?, ?, ?)`).bind(zoe.id, now, now).run();

		const response = await sendJson({
			port: ACCOUNT_SERVER_PORT,
			path: '/auth/unlink-account',
			json: { accountId: 'github-of-the-unlink-test' },
			headers: { Cookie: zoe.cookie, Origin: SITE_ORIGIN }
		});

		expect(response.status).toBe(200);
		const row = await db.prepare('SELECT COUNT(*) AS count FROM accounts WHERE userId = ?').bind(zoe.id).first();
		expect(row.count).toBe(0);
	});
});
