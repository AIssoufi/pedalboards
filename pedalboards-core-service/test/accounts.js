// Helpers of the tests of the accounts: the settings of a test sign-in, the cookies of a response,
// and the cleaning of the account tables, which the test files share.
import { callServer } from './call-server.js';

/** Origin of the site, which serves the API */
export const SITE_ORIGIN = 'https://pedalboards.issoufi.fr';

/** Origin of the admin, which the session cookie also reaches */
export const ADMIN_ORIGIN = 'https://admin.pedalboards.issoufi.fr';

/** Secret of Better Auth in the tests, long enough */
export const TEST_AUTH_SECRET = 'the-secret-of-the-tests-of-better-auth-long-enough';

/** Domain of the addresses of the tests, which the cleaning removes */
export const TEST_EMAIL_DOMAIN = 'accounts.test';

/**
 * Gives a test address.
 *
 * @param {string} name - Part before the @, such as `lea`.
 * @returns {string} The address, such as `lea@accounts.test`.
 */
export const toTestEmail = name => `${name}@${TEST_EMAIL_DOMAIN}`;

/**
 * Gives the Cookie header that a browser sends after a response: the name and the value of each
 * cookie that it sets, without those that it deletes.
 *
 * @param {Response} response - Response that sets cookies.
 * @param {string} [previous] - Cookie header sent before, whose cookies the response may replace.
 * @returns {string} The Cookie header.
 */
export const toCookieHeader = (response, previous = '') => {
	const cookies = new Map(previous.split('; ').filter(Boolean).map(pair => pair.split(/=(.*)/s).slice(0, 2)));
	for (const setCookie of response.headers.getSetCookie()) {
		const [name, value] = setCookie.split(';')[0].split(/=(.*)/s);
		const isDeleted = value === '' || /max-age=0/i.test(setCookie);
		if (isDeleted) {
			cookies.delete(name);
		} else {
			cookies.set(name, value);
		}
	}
	return [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
};

/**
 * Removes the accounts of the tests, their sessions and sign-in methods with them, and the limits
 * and links that they left.
 *
 * @param {D1Database} db - Database of the tests.
 * @returns {Promise<void>} Settles once the tables are clean.
 */
export const cleanAccounts = async db => {
	await db.batch([
		db.prepare('DELETE FROM users WHERE email LIKE ?').bind(`%@${TEST_EMAIL_DOMAIN}`),
		db.prepare('DELETE FROM verifications'),
		db.prepare('DELETE FROM rate_limits'),
		db.prepare('DELETE FROM sign_in_emails')
	]);
};

/**
 * Sends a JSON request to a test server, from a page of the site.
 *
 * @param {Object} params
 * @param {number} params.port - Port of the server.
 * @param {string} params.path - Path under /api.
 * @param {string} [params.method] - Method, `POST` by default.
 * @param {unknown} [params.json] - Body, sent as JSON.
 * @param {Record<string, string>} [params.headers] - Other headers, such as the cookies.
 * @returns {Promise<Response>} The response.
 */
export const sendJson = ({ port, path, method = 'POST', json, headers = {} }) => callServer({
	port,
	path,
	method,
	body: json === undefined ? undefined : JSON.stringify(json),
	contentType: 'application/json',
	headers: { Origin: SITE_ORIGIN, ...headers }
});

/**
 * Builds the settings of a test sign-in, whose sender keeps each link in `sentLinks` rather than
 * email it.
 *
 * @param {Map<string, string>} sentLinks - Where the links go, by address.
 * @returns {import('../src/auth.js').AuthSettings} The settings.
 */
export const toTestAuthSettings = sentLinks => ({
	secret: TEST_AUTH_SECRET,
	siteOrigin: SITE_ORIGIN,
	adminOrigin: ADMIN_ORIGIN,
	cookieDomain: 'pedalboards.issoufi.fr',
	sendSignInLink: async ({ email, url }) => {
		sentLinks.set(email, url);
	}
});

/**
 * Signs a visitor in with a sign-in link, through a test server that mounts the sign-in routes
 * with the settings of `toTestAuthSettings`.
 *
 * @param {Object} params
 * @param {number} params.port - Port of the test server.
 * @param {Map<string, string>} params.sentLinks - Links that its sender received, by address.
 * @param {string} params.email - Address of the visitor.
 * @param {string} params.ip - IP address of the visitor, as Cloudflare gives it: one per visitor,
 *   since the links of an address are limited to 5 a minute.
 * @returns {Promise<string>} The Cookie header of their session.
 */
export const signInByLink = async ({ port, sentLinks, email, ip }) => {
	const headers = { 'cf-connecting-ip': ip };
	const sent = await sendJson({ port, path: '/auth/sign-in/magic-link', json: { email, callbackURL: '/' }, headers });
	if (!sent.ok) {
		throw new Error(`No sign-in link for ${email}: ${sent.status} ${await sent.text()}`);
	}
	const { pathname, search } = new URL(sentLinks.get(email));
	const response = await callServer({ port, path: `${pathname.replace(/^\/api/, '')}${search}`, headers });
	return toCookieHeader(response);
};
