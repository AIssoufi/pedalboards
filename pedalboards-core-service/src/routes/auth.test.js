import { env } from 'cloudflare:workers';
import { Router } from 'express';
import { SignJWT } from 'jose';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
	ADMIN_ORIGIN, cleanAccounts, sendJson, SITE_ORIGIN, TEST_AUTH_SECRET, toCookieHeader, toTestEmail
} from '../../test/accounts.js';
import { callServer } from '../../test/call-server.js';
import { createApp } from '../app.js';
import { createAuth } from '../auth.js';
import { MESSAGES, SIGN_IN_LINK_IP_LIMIT } from '../constants.js';
import { createRoleCheck, createSessionCheck } from '../session.js';
import { createAuthRouter } from './auth.js';
import { createMeRouter } from './me.js';

const { DB: db, IMAGES: images } = env;

// Ports of the test servers, apart from those of the other test files
const AUTH_SERVER_PORT = 9007;
const UNCONFIGURED_SERVER_PORT = 9008;
const TURNSTILE_SERVER_PORT = 9009;

// IP address of the visitor of most tests, which Cloudflare gives in this header
const VISITOR_IP = '192.0.2.1';
const IP_HEADER = { 'cf-connecting-ip': VISITOR_IP };

// OAuth clients of the tests, which no provider knows
const GITHUB_CLIENT = { clientId: 'github-test-client', clientSecret: 'github-test-secret' };
const GOOGLE_CLIENT = { clientId: 'google-test-client', clientSecret: 'google-test-secret' };

const TURNSTILE_SECRET = 'turnstile-test-secret';
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// The sign-in links that the test sender received, by address
const sentLinks = new Map();

const settings = {
	secret: TEST_AUTH_SECRET,
	siteOrigin: SITE_ORIGIN,
	adminOrigin: ADMIN_ORIGIN,
	cookieDomain: 'pedalboards.issoufi.fr',
	github: GITHUB_CLIENT,
	google: GOOGLE_CLIENT,
	sendSignInLink: async ({ email, url }) => {
		sentLinks.set(email, url);
	}
};
const auth = createAuth({ db, settings });
const origins = [SITE_ORIGIN, ADMIN_ORIGIN];

// A route of the owner only, which stands for those of the review queue and the members
const ownerRouter = Router();
ownerRouter.get('/test/owner-only', createSessionCheck(auth), createRoleCheck(['owner']), (req, res) => {
	res.json({ role: res.locals.member.role });
});

const app = createApp(createAuthRouter(auth), createMeRouter({ db, images, auth, origins }), ownerRouter);
app.listen(AUTH_SERVER_PORT);

createApp(createAuthRouter(null), createMeRouter({ db, images, auth: null, origins })).listen(UNCONFIGURED_SERVER_PORT);

createApp(createAuthRouter(createAuth({ db, settings: { ...settings, turnstileSecret: TURNSTILE_SECRET } })))
	.listen(TURNSTILE_SERVER_PORT);

/**
 * Asks for a sign-in link, as the form of the site does.
 *
 * @param {Object} params
 * @param {string} params.email - Address of the visitor.
 * @param {string} [params.ip] - IP address of the visitor.
 * @param {number} [params.port] - Port of the server.
 * @param {Record<string, string>} [params.headers] - Other headers.
 * @param {string} [params.callbackURL] - Page that the link goes back to, My pedalboards by default.
 * @param {string} [params.errorCallbackURL] - Page that a refused link goes back to, as the site
 *   sends it; none by default.
 * @returns {Promise<Response>} The response.
 */
const askForLink = ({
	email, ip = VISITOR_IP, port = AUTH_SERVER_PORT, headers = {}, callbackURL = '/me/boards', errorCallbackURL
}) => sendJson({
	port,
	path: '/auth/sign-in/magic-link',
	json: { email, callbackURL, ...(errorCallbackURL && { errorCallbackURL }) },
	headers: { 'cf-connecting-ip': ip, ...headers }
});

/**
 * Calls a path of the site given as a whole address, as the browser of the visitor does.
 *
 * @param {Object} params
 * @param {string} params.url - Address, such as the link of an email.
 * @param {string} [params.cookie] - Cookie header.
 * @returns {Promise<Response>} The response.
 */
const openUrl = ({ url, cookie = '' }) => {
	const { pathname, search } = new URL(url);
	return callServer({
		port: AUTH_SERVER_PORT,
		path: `${pathname.replace(/^\/api/, '')}${search}`,
		headers: { ...IP_HEADER, Cookie: cookie }
	});
};

/**
 * Signs a visitor in with a sign-in link.
 *
 * @param {string} email - Address of the visitor.
 * @returns {Promise<string>} The Cookie header of their session.
 */
const signInByLink = async email => {
	await askForLink({ email });
	return toCookieHeader(await openUrl({ url: sentLinks.get(email) }));
};

/**
 * Reads the signed-in member.
 *
 * @param {string} cookie - Cookie header.
 * @returns {Promise<Response>} The response of `GET /api/me`.
 */
const readMe = cookie => callServer({ port: AUTH_SERVER_PORT, path: '/me', headers: { ...IP_HEADER, Cookie: cookie } });

/**
 * Lists the GitHub and Google accounts of the signed-in member, as the account settings read them.
 *
 * @param {string} cookie - Cookie header.
 * @returns {Promise<Array<{ providerId: string, providerLogin?: string | null }>>} The accounts.
 */
const listAccounts = async (cookie) => {
	const response = await callServer({ port: AUTH_SERVER_PORT, path: '/auth/list-accounts', headers: { ...IP_HEADER, Cookie: cookie } });
	return response.json();
};

/**
 * Changes the display name of the signed-in member.
 *
 * @param {Object} params
 * @param {string} params.cookie - Cookie header.
 * @param {unknown} params.json - Body of the request.
 * @param {string} [params.origin] - Origin of the page that sends it, the site by default.
 * @returns {Promise<Response>} The response of `PATCH /api/me`.
 */
const patchMe = ({ cookie, json, origin = SITE_ORIGIN }) => sendJson({
	port: AUTH_SERVER_PORT, path: '/me', method: 'PATCH', json, headers: { Cookie: cookie, Origin: origin }
});

/**
 * Reads the error that a sign-in redirect carries.
 *
 * @param {Response} response - Redirect of the sign-in.
 * @returns {string | null} The error code, such as `EXPIRED_TOKEN`, or null.
 */
const toRedirectError = response => new URL(response.headers.get('Location'), SITE_ORIGIN).searchParams.get('error');

/**
 * Tells whether a response opens a session.
 *
 * @param {Response} response - Response of a sign-in.
 * @returns {boolean} Whether it sets the session cookie.
 */
const opensSession = response => response.headers.getSetCookie().some(cookie => /^__Secure-pb_session=[^;]/.test(cookie));

/**
 * Answers the requests of the sign-in to the providers of the tests.
 *
 * @param {Record<string, unknown>} answers - JSON answer of each address.
 * @returns {import('vitest').MockInstance} The spy on fetch.
 */
const answerProviders = answers => vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
	const url = String(input instanceof Request ? input.url : input).split('?')[0];
	if (!(url in answers)) {
		return new Response('unexpected request', { status: 500 });
	}
	return Response.json(answers[url]);
});

/**
 * Signs a visitor in through an OAuth provider: starts the sign-in, then comes back from the
 * provider with a code, as the browser does.
 *
 * @param {Object} params
 * @param {string} params.provider - `github` or `google`.
 * @param {Record<string, unknown>} params.answers - Answers of the provider, by address.
 * @param {string} [params.callbackURL] - Page to go back to, My pedalboards by default.
 * @returns {Promise<Response>} The response of the return from the provider.
 */
const signInWithProvider = async ({ provider, answers, callbackURL = '/me/boards' }) => {
	const started = await sendJson({
		port: AUTH_SERVER_PORT,
		path: '/auth/sign-in/social',
		json: { provider, callbackURL },
		headers: IP_HEADER
	});
	const { url } = await started.json();
	const state = new URL(url).searchParams.get('state');
	answerProviders(answers);
	return openUrl({
		url: `${SITE_ORIGIN}/api/auth/callback/${provider}?code=test-code&state=${state}`,
		cookie: toCookieHeader(started)
	});
};

/**
 * Connects a GitHub or Google account to the signed-in member, as the account settings do.
 *
 * @param {Object} params
 * @param {string} params.provider - `github` or `google`.
 * @param {Record<string, unknown>} params.answers - Answers of the provider, by address.
 * @param {string} params.session - Cookie header of the member.
 * @returns {Promise<Response>} The response of the return from the provider.
 */
const connectProvider = async ({ provider, answers, session }) => {
	const started = await sendJson({
		port: AUTH_SERVER_PORT,
		path: '/auth/link-social',
		json: { provider, callbackURL: '/me/settings#sign-in-methods' },
		headers: { ...IP_HEADER, Cookie: session }
	});
	const { url } = await started.json();
	const state = new URL(url).searchParams.get('state');
	answerProviders(answers);
	return openUrl({
		url: `${SITE_ORIGIN}/api/auth/callback/${provider}?code=test-code&state=${state}`,
		cookie: toCookieHeader(started, session)
	});
};

/**
 * Reads where the database could hold the picture of a member: the image of their account and the
 * ID token of each sign-in method.
 *
 * @param {string} email - Address of the member.
 * @returns {Promise<Array<{ providerId: string, image: string | null, idToken: string | null }>>}
 *   One row by sign-in method, in the order of their names.
 */
const readStoredPictures = async (email) => {
	const { results } = await db.prepare(`SELECT accounts.providerId, users.image, accounts.idToken
		FROM users JOIN accounts ON accounts.userId = users.id WHERE users.email = ? ORDER BY accounts.providerId`).bind(email).all();
	return results;
};

/**
 * Gives the answers of GitHub for an account.
 *
 * @param {Object} params
 * @param {string} params.email - Primary address of the account.
 * @param {boolean} [params.verified] - Whether GitHub verified it.
 * @param {string} [params.login] - Login of the account, `lea` by default.
 * @returns {Record<string, unknown>} The answers, by address.
 */
const toGitHubAnswers = ({ email, verified = true, login = 'lea' }) => ({
	'https://github.com/login/oauth/access_token': { access_token: 'gho_test', token_type: 'bearer', scope: 'read:user,user:email' },
	'https://api.github.com/user': {
		id: 4242, login, name: 'Léa Martin', email: null, avatar_url: 'https://avatars.githubusercontent.com/u/4242'
	},
	'https://api.github.com/user/emails': [{ email, primary: true, verified }]
});

/**
 * Gives the answers of Google for an account, whose ID token carries the profile.
 *
 * @param {string} email - Address of the account.
 * @returns {Promise<Record<string, unknown>>} The answers, by address.
 */
const toGoogleAnswers = async email => {
	const idToken = await new SignJWT({
		email, email_verified: true, name: 'Léa Martin', picture: 'https://lh3.googleusercontent.com/a/lea'
	})
		.setProtectedHeader({ alg: 'HS256' })
		.setSubject('google-lea')
		.setIssuer('https://accounts.google.com')
		.setAudience(GOOGLE_CLIENT.clientId)
		.setIssuedAt()
		.setExpirationTime('10m')
		.sign(new TextEncoder().encode('google-test-key'));
	return {
		'https://oauth2.googleapis.com/token': {
			access_token: 'ya29.test', id_token: idToken, expires_in: 3600, token_type: 'Bearer', scope: 'openid email profile'
		}
	};
};

/**
 * Clears the limits of the sign-in emails, so that a test may ask for a second link.
 *
 * @returns {Promise<void>} Settles once they are cleared.
 */
const cleanSignInLimits = async () => {
	await db.batch([db.prepare('DELETE FROM sign_in_emails'), db.prepare('DELETE FROM rate_limits')]);
};

afterEach(async () => {
	sentLinks.clear();
	await cleanAccounts(db);
});

describe('sign-in by link', () => {
	it('sends a link that signs the visitor in, creates their account and goes back to their page', async () => {
		const email = toTestEmail('lea');

		const asked = await askForLink({ email });
		const opened = await openUrl({ url: sentLinks.get(email) });
		const me = await readMe(toCookieHeader(opened));

		expect(asked.status).toBe(200);
		expect(opened.status).toBe(302);
		expect(opened.headers.get('Location')).toBe(`${SITE_ORIGIN}/me/boards`);
		expect(me.status).toBe(200);
		expect((await me.json()).data).toMatchObject({ email, role: 'member', signInMethod: 'email' });
	});

	it('goes back to a section of a page, as the account settings ask to sign in again', async () => {
		const email = toTestEmail('again');

		await askForLink({ email, callbackURL: '/me/settings#sign-in-methods' });
		const opened = await openUrl({ url: sentLinks.get(email) });
		const me = await readMe(toCookieHeader(opened));

		expect(opened.status).toBe(302);
		expect(opened.headers.get('Location')).toBe(`${SITE_ORIGIN}/me/settings#sign-in-methods`);
		expect((await me.json()).data).toMatchObject({ email, signInMethod: 'email' });
	});

	it('sets the session cookie for the site and the admin, out of reach of scripts', async () => {
		const email = toTestEmail('cookie');
		await askForLink({ email });

		const opened = await openUrl({ url: sentLinks.get(email) });
		const sessionCookie = opened.headers.getSetCookie().find(cookie => cookie.startsWith('__Secure-pb_session='));

		expect(sessionCookie).toMatch(/HttpOnly/i);
		expect(sessionCookie).toMatch(/Secure/);
		expect(sessionCookie).toMatch(/SameSite=Lax/i);
		expect(sessionCookie).toMatch(/Domain=\.?pedalboards\.issoufi\.fr/i);
	});

	it('finds the same account with the address in another case', async () => {
		const first = await readMe(await signInByLink(toTestEmail('same')));
		await cleanSignInLimits();
		const second = await readMe(await signInByLink(toTestEmail('SAME')));

		expect((await second.json()).data.id).toBe((await first.json()).data.id);
	});

	it('works once', async () => {
		const email = toTestEmail('once');
		await askForLink({ email });
		await openUrl({ url: sentLinks.get(email) });

		const reopened = await openUrl({ url: sentLinks.get(email) });

		expect(opensSession(reopened)).toBe(false);
		expect(toRedirectError(reopened)).not.toBeNull();
	});

	it('stops working after 15 minutes', async () => {
		const email = toTestEmail('late');
		await askForLink({ email });
		await db.prepare('UPDATE verifications SET expiresAt = ?').bind(new Date(Date.now() - 1000).toISOString()).run();

		const opened = await openUrl({ url: sentLinks.get(email) });

		expect(opensSession(opened)).toBe(false);
		expect(toRedirectError(opened)).not.toBeNull();
	});

	it('keeps no link in clear in the database', async () => {
		const email = toTestEmail('hashed');
		await askForLink({ email });
		const token = new URL(sentLinks.get(email)).searchParams.get('token');

		const { results } = await db.prepare('SELECT identifier FROM verifications').all();

		expect(results.map(row => row.identifier)).not.toContain(token);
	});

	it.each(['', 'not-an-address', 'two@@accounts.test'])('refuses the address "%s"', async email => {
		const asked = await askForLink({ email });

		expect(asked.status).toBe(400);
		expect(sentLinks.size).toBe(0);
	});

	it('refuses a second link to the same address within a minute', async () => {
		const email = toTestEmail('twice');
		await askForLink({ email });

		const second = await askForLink({ email, ip: '192.0.2.2' });

		expect(second.status).toBe(429);
		expect((await second.json()).message).toBe(MESSAGES.tooManySignInEmails);
	});

	it(`refuses more than ${SIGN_IN_LINK_IP_LIMIT.max} links an hour to one IP address`, async () => {
		const ip = '198.51.100.7';
		const statuses = [];
		for (let index = 0; index <= SIGN_IN_LINK_IP_LIMIT.max; index += 1) {
			const asked = await askForLink({ email: toTestEmail(`visitor-${index}`), ip });
			statuses.push(asked.status);
		}

		expect(statuses.slice(0, SIGN_IN_LINK_IP_LIMIT.max).every(status => status === 200)).toBe(true);
		expect(statuses.at(-1)).toBe(429);
	});

	it('refuses a request from another site', async () => {
		const asked = await askForLink({ email: toTestEmail('csrf'), headers: { Origin: 'https://evil.example' } });

		expect(asked.status).toBe(403);
		expect(sentLinks.size).toBe(0);
	});
});

describe('sign-in with GitHub and Google', () => {
	it('signs a visitor in with GitHub, with their name', async () => {
		const email = toTestEmail('github');

		const returned = await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email }) });
		vi.restoreAllMocks();
		const me = await readMe(toCookieHeader(returned));

		expect(returned.status).toBe(302);
		expect(new URL(returned.headers.get('Location'), SITE_ORIGIN).href).toBe(`${SITE_ORIGIN}/me/boards`);
		expect((await me.json()).data).toMatchObject({
			email, name: 'Léa Martin', role: 'member', signInMethod: 'github'
		});
	});

	it('signs a visitor in with Google', async () => {
		const email = toTestEmail('google');

		const returned = await signInWithProvider({ provider: 'google', answers: await toGoogleAnswers(email) });
		vi.restoreAllMocks();
		const me = await readMe(toCookieHeader(returned));

		expect(returned.status).toBe(302);
		expect((await me.json()).data).toMatchObject({ email, name: 'Léa Martin', role: 'member', signInMethod: 'google' });
	});

	it('signs a member in again, in a new session, back to a section of the account settings', async () => {
		const email = toTestEmail('github-again');
		const first = toCookieHeader(await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email }) }));
		vi.restoreAllMocks();

		const again = await signInWithProvider({
			provider: 'github', answers: toGitHubAnswers({ email }), callbackURL: '/me/settings#sign-in-methods'
		});
		vi.restoreAllMocks();
		const second = toCookieHeader(again);

		expect(new URL(again.headers.get('Location'), SITE_ORIGIN).href).toBe(`${SITE_ORIGIN}/me/settings#sign-in-methods`);
		expect(second).not.toBe(first);
		expect((await (await readMe(second)).json()).data).toMatchObject({ email, signInMethod: 'github' });
	});

	it('keeps the GitHub login of the account, which the list of the sign-in methods gives', async () => {
		const email = toTestEmail('github-login');

		const returned = await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email, login: 'leamartin' }) });
		vi.restoreAllMocks();

		expect(await listAccounts(toCookieHeader(returned))).toEqual([
			expect.objectContaining({ providerId: 'github', accountId: '4242', providerLogin: 'leamartin' })
		]);
	});

	it('keeps the Google address of the account', async () => {
		const email = toTestEmail('google-address');

		const returned = await signInWithProvider({ provider: 'google', answers: await toGoogleAnswers(email) });
		vi.restoreAllMocks();

		expect(await listAccounts(toCookieHeader(returned))).toEqual([
			expect.objectContaining({ providerId: 'google', providerLogin: email })
		]);
	});

	it('follows a renamed GitHub login, and fills an account linked before it was kept, at the next sign-in', async () => {
		const email = toTestEmail('github-renamed');
		await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email }) });
		vi.restoreAllMocks();
		await db.prepare("UPDATE accounts SET providerLogin = NULL WHERE providerId = 'github'").run();

		const again = await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email, login: 'lea-martin' }) });
		vi.restoreAllMocks();

		expect(await listAccounts(toCookieHeader(again))).toEqual([expect.objectContaining({ providerLogin: 'lea-martin' })]);
	});

	it('keeps the GitHub login of an account that a member connects from their settings', async () => {
		const email = toTestEmail('github-connect');
		const session = await signInByLink(email);

		const returned = await connectProvider({
			provider: 'github', answers: toGitHubAnswers({ email, login: 'leamartin' }), session
		});
		vi.restoreAllMocks();

		expect(new URL(returned.headers.get('Location'), SITE_ORIGIN).href).toBe(`${SITE_ORIGIN}/me/settings#sign-in-methods`);
		expect(await listAccounts(session)).toEqual([
			expect.objectContaining({ providerId: 'github', providerLogin: 'leamartin' })
		]);
	});

	it('joins a verified GitHub address to the account that has it', async () => {
		const email = toTestEmail('linked');
		const byLink = await readMe(await signInByLink(email));

		const returned = await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email }) });
		vi.restoreAllMocks();
		const byGitHub = await readMe(toCookieHeader(returned));

		expect((await byGitHub.json()).data.id).toBe((await byLink.json()).data.id);
	});

	it('never joins an address that GitHub has not verified to an existing account', async () => {
		const email = toTestEmail('unverified');
		await signInByLink(email);

		const returned = await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email, verified: false }) });

		expect(opensSession(returned)).toBe(false);
		expect(toRedirectError(returned)).not.toBeNull();
	});

	it('refuses a return without the state of the sign-in', async () => {
		answerProviders(toGitHubAnswers({ email: toTestEmail('stateless') }));

		const returned = await openUrl({ url: `${SITE_ORIGIN}/api/auth/callback/github?code=test-code&state=forged` });

		expect(opensSession(returned)).toBe(false);
	});
});

describe('sessions', () => {
	it('ends with the sign-out', async () => {
		const cookie = await signInByLink(toTestEmail('out'));

		const signedOut = await sendJson({
			port: AUTH_SERVER_PORT, path: '/auth/sign-out', json: {}, headers: { ...IP_HEADER, Cookie: cookie }
		});
		const me = await readMe(cookie);

		expect(signedOut.status).toBe(200);
		expect(me.status).toBe(401);
	});

	it('stops working once expired', async () => {
		const cookie = await signInByLink(toTestEmail('expired'));
		await db.prepare('UPDATE sessions SET expiresAt = ?').bind(new Date(Date.now() - 1000).toISOString()).run();

		const me = await readMe(cookie);

		expect(me.status).toBe(401);
	});

	it('refuses a forged cookie', async () => {
		const me = await readMe('__Secure-pb_session=forged.value');

		expect(me.status).toBe(401);
	});

	it('closes a suspended account, and opens it no new session', async () => {
		const email = toTestEmail('suspended');
		const cookie = await signInByLink(email);
		await db.prepare("UPDATE users SET status = 'suspended' WHERE email = ?").bind(email).run();
		await cleanSignInLimits();

		const me = await readMe(cookie);
		await askForLink({ email });
		const reopened = await openUrl({ url: sentLinks.get(email) });

		expect(me.status).toBe(403);
		expect(opensSession(reopened)).toBe(false);
	});

	it('sends a suspended member who opens a link back to the sign-in page, which tells them why', async () => {
		const email = toTestEmail('suspended-link');
		await signInByLink(email);
		await db.prepare("UPDATE users SET status = 'suspended' WHERE email = ?").bind(email).run();
		await cleanSignInLimits();

		await askForLink({ email, errorCallbackURL: '/signin?next=%2Fme%2Fboards' });
		const reopened = await openUrl({ url: sentLinks.get(email) });

		expect(reopened.status).toBe(302);
		expect(reopened.headers.get('Location')).toBe(`${SITE_ORIGIN}/signin?next=%2Fme%2Fboards&error=ACCOUNT_SUSPENDED`);
		expect(opensSession(reopened)).toBe(false);
	});

	it('sends a suspended member back from GitHub with the same code', async () => {
		const email = toTestEmail('suspended-github');
		await signInByLink(email);
		await db.prepare("UPDATE users SET status = 'suspended' WHERE email = ?").bind(email).run();

		const returned = await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email }) });

		expect(opensSession(returned)).toBe(false);
		expect(toRedirectError(returned)).toBe('ACCOUNT_SUSPENDED');
	});
});

describe('roles', () => {
	it('refuses an owner route to a member, with a 403', async () => {
		const cookie = await signInByLink(toTestEmail('member'));

		const response = await callServer({ port: AUTH_SERVER_PORT, path: '/test/owner-only', headers: { Cookie: cookie } });

		expect(response.status).toBe(403);
		expect(await response.json()).toEqual({ msg: MESSAGES.roleRequired });
	});

	it('refuses an owner route without a session, with a 401', async () => {
		const response = await callServer({ port: AUTH_SERVER_PORT, path: '/test/owner-only' });

		expect(response.status).toBe(401);
	});

	it('lets the owner in', async () => {
		const email = toTestEmail('owner');
		const cookie = await signInByLink(email);
		await db.prepare("UPDATE users SET role = 'owner' WHERE email = ?").bind(email).run();

		const response = await callServer({ port: AUTH_SERVER_PORT, path: '/test/owner-only', headers: { Cookie: cookie } });

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ role: 'owner' });
	});

	it('never lets a member give themselves a role', async () => {
		const email = toTestEmail('climber');
		const cookie = await signInByLink(email);

		await sendJson({
			port: AUTH_SERVER_PORT, path: '/auth/update-user', json: { role: 'owner', status: 'active' }, headers: { Cookie: cookie }
		});
		const me = await readMe(cookie);

		expect((await me.json()).data.role).toBe('member');
	});
});

describe('PATCH /api/me', () => {
	it('changes the display name', async () => {
		const cookie = await signInByLink(toTestEmail('rename'));

		const patched = await patchMe({ cookie, json: { name: '  Léa M.  ' } });
		const me = await readMe(cookie);

		expect(patched.status).toBe(200);
		expect((await me.json()).data.name).toBe('Léa M.');
	});

	it.each([
		['an empty name', { name: '   ' }],
		['a name of 51 characters', { name: 'x'.repeat(51) }],
		['a control character', { name: 'Léa\u0000' }],
		['a number', { name: 42 }],
		['no name', {}]
	])('refuses %s', async (label, json) => {
		const cookie = await signInByLink(toTestEmail('invalid'));

		const patched = await patchMe({ cookie, json });

		expect(patched.status).toBe(400);
	});

	it('refuses a change from another site, or without an origin', async () => {
		const cookie = await signInByLink(toTestEmail('origin'));

		const fromOtherSite = await patchMe({ cookie, json: { name: 'Mallory' }, origin: 'https://evil.example' });
		const withoutOrigin = await callServer({
			port: AUTH_SERVER_PORT,
			path: '/me',
			method: 'PATCH',
			body: '{"name":"Mallory"}',
			contentType: 'application/json',
			headers: { Cookie: cookie }
		});

		expect(fromOtherSite.status).toBe(403);
		expect(withoutOrigin.status).toBe(403);
	});

	it('accepts a change from the admin', async () => {
		const cookie = await signInByLink(toTestEmail('admin-page'));

		const patched = await patchMe({ cookie, json: { name: 'Léa' }, origin: ADMIN_ORIGIN });

		expect(patched.status).toBe(200);
	});
});

describe('the account routes', () => {
	it('send no CORS header', async () => {
		const me = await readMe('');
		const session = await callServer({ port: AUTH_SERVER_PORT, path: '/auth/get-session', headers: IP_HEADER });

		expect(me.headers.get('Access-Control-Allow-Origin')).toBeNull();
		expect(session.headers.get('Access-Control-Allow-Origin')).toBeNull();
	});
});

describe('without the secret of Better Auth', () => {
	it('answers 503 to the sign-in', async () => {
		const response = await callServer({ port: UNCONFIGURED_SERVER_PORT, path: '/auth/get-session' });

		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({ msg: MESSAGES.accountsNotSetUp });
	});

	it('answers 401 to the account routes', async () => {
		const response = await callServer({ port: UNCONFIGURED_SERVER_PORT, path: '/me' });

		expect(response.status).toBe(401);
	});
});

describe('the Turnstile check of the email form', () => {
	it('refuses a request without its token', async () => {
		const asked = await askForLink({ email: toTestEmail('robot'), port: TURNSTILE_SERVER_PORT });

		expect(asked.status).toBe(400);
		expect(sentLinks.size).toBe(0);
	});

	it('refuses a token that Turnstile refuses', async () => {
		answerProviders({ [TURNSTILE_VERIFY_URL]: { success: false, 'error-codes': ['invalid-input-response'] } });

		const asked = await askForLink({
			email: toTestEmail('robot'), port: TURNSTILE_SERVER_PORT, headers: { 'x-captcha-response': 'bad-token' }
		});

		expect(asked.status).toBe(403);
		expect(sentLinks.size).toBe(0);
	});

	it('sends the link once Turnstile accepts the token', async () => {
		const email = toTestEmail('human');
		answerProviders({ [TURNSTILE_VERIFY_URL]: { success: true } });

		const asked = await askForLink({ email, port: TURNSTILE_SERVER_PORT, headers: { 'x-captcha-response': 'good-token' } });

		expect(asked.status).toBe(200);
		expect(sentLinks.has(email)).toBe(true);
	});
});

// The triggers of migrations/0016_erase_account_pictures.sql empty the same columns: without them,
// these tests show what the Worker itself writes
describe('the picture of the GitHub or Google account', () => {
	let triggers = [];

	beforeAll(async () => {
		({ results: triggers } = await db.prepare(
			"SELECT name, sql FROM sqlite_master WHERE type = 'trigger' AND tbl_name IN ('users', 'accounts')"
		).all());
		await db.batch(triggers.map(({ name }) => db.prepare(`DROP TRIGGER ${name}`)));
	});

	afterAll(async () => {
		await db.batch(triggers.map(({ sql }) => db.prepare(sql)));
	});

	it('leaves it out at the first sign-in, and at the next one', async () => {
		const email = toTestEmail('pictures');

		await signInWithProvider({ provider: 'google', answers: await toGoogleAnswers(email) });
		vi.restoreAllMocks();
		const afterFirst = await readStoredPictures(email);
		await signInWithProvider({ provider: 'google', answers: await toGoogleAnswers(email) });
		vi.restoreAllMocks();
		const afterSecond = await readStoredPictures(email);

		expect(afterFirst).toEqual([{ providerId: 'google', image: null, idToken: null }]);
		expect(afterSecond).toEqual(afterFirst);
	});

	it('leaves it out when a member connects a second account', async () => {
		const email = toTestEmail('second-picture');
		const session = toCookieHeader(await signInWithProvider({ provider: 'github', answers: toGitHubAnswers({ email }) }));
		vi.restoreAllMocks();

		await connectProvider({ provider: 'google', answers: await toGoogleAnswers(email), session });
		vi.restoreAllMocks();

		expect(await readStoredPictures(email)).toEqual([
			{ providerId: 'github', image: null, idToken: null }, { providerId: 'google', image: null, idToken: null }
		]);
	});

	it('leaves out the one that a member sends', async () => {
		const email = toTestEmail('sent-picture');
		const cookie = await signInByLink(email);

		const updated = await sendJson({
			port: AUTH_SERVER_PORT,
			path: '/auth/update-user',
			json: { name: 'Léa M.', image: 'https://avatars.githubusercontent.com/u/4242' },
			headers: { Cookie: cookie }
		});
		const user = await db.prepare('SELECT name, image FROM users WHERE email = ?').bind(email).first();

		expect(updated.status).toBe(200);
		expect(user).toEqual({ name: 'Léa M.', image: null });
	});
});
