import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

import { SITE_ORIGIN, TEST_AUTH_SECRET } from '../test/accounts.js';
import {
	createAuth, isAuthConfigured, isOAuthClientConfigured, toSignInMethod, toSocialProviders, toSuspensionRefusal
} from './auth.js';

const { DB: db } = env;

const CLIENT = { clientId: 'client-id', clientSecret: 'client-secret' };

describe('isAuthConfigured', () => {
	it('accepts a secret of 32 characters or more', () => {
		expect(isAuthConfigured({ secret: 'x'.repeat(32) })).toBe(true);
	});

	it.each([
		['a short secret', { secret: 'x'.repeat(31) }],
		['a blank secret', { secret: ' '.repeat(40) }],
		['no secret', {}],
		['a secret that is not text', { secret: ['x'.repeat(40)] }]
	])('refuses %s', (label, settings) => {
		expect(isAuthConfigured(settings)).toBe(false);
	});

	it('refuses missing settings', () => {
		expect(isAuthConfigured()).toBe(false);
	});
});

describe('isOAuthClientConfigured', () => {
	it('accepts a client with its id and its secret', () => {
		expect(isOAuthClientConfigured(CLIENT)).toBe(true);
	});

	it.each([
		['no secret', { clientId: 'client-id' }],
		['no id', { clientSecret: 'client-secret' }],
		['a blank id', { clientId: ' ', clientSecret: 'client-secret' }],
		['no client', undefined]
	])('refuses a client with %s', (label, client) => {
		expect(isOAuthClientConfigured(client)).toBe(false);
	});
});

describe('toSocialProviders', () => {
	it('offers the providers whose clients are complete', () => {
		expect(Object.keys(toSocialProviders({ github: CLIENT, google: CLIENT }))).toEqual(['github', 'google']);
	});

	it('leaves out a provider without its secret', () => {
		expect(Object.keys(toSocialProviders({ github: { clientId: 'client-id' }, google: CLIENT }))).toEqual(['google']);
	});

	it('offers none without clients', () => {
		expect(toSocialProviders({})).toEqual({});
	});

	it('asks Google to let the visitor pick an account', () => {
		expect(toSocialProviders({ google: CLIENT }).google.prompt).toBe('select_account');
	});
});

describe('createAuth', () => {
	it('builds nothing without the secret', () => {
		expect(createAuth({ db, settings: { siteOrigin: SITE_ORIGIN } })).toBeNull();
	});

	it('builds Better Auth with the secret', () => {
		const auth = createAuth({ db, settings: { secret: TEST_AUTH_SECRET, siteOrigin: SITE_ORIGIN } });

		expect(typeof auth.handler).toBe('function');
	});

	it('offers no link by email without a sender', async () => {
		const auth = createAuth({ db, settings: { secret: TEST_AUTH_SECRET, siteOrigin: SITE_ORIGIN } });

		const response = await auth.handler(new Request(`${SITE_ORIGIN}/api/auth/sign-in/magic-link`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Origin: SITE_ORIGIN },
			body: JSON.stringify({ email: 'lea@accounts.test' })
		}));

		expect(response.status).toBe(404);
	});
});

describe('toSignInMethod', () => {
	it('names the link of a sign-in email', () => {
		expect(toSignInMethod({ path: '/magic-link/verify', query: { token: 'x' } })).toBe('email');
	});

	it.each(['github', 'google'])('names the return from %s', (id) => {
		expect(toSignInMethod({ path: '/callback/:id', params: { id } })).toBe(id);
	});

	it.each([
		['a provider that the site does not offer', { path: '/callback/:id', params: { id: 'apple' } }],
		['a return without its provider', { path: '/callback/:id' }],
		['another path with a provider', { path: '/sign-in/social', params: { id: 'github' } }],
		['another path', { path: '/get-session' }],
		['no request', undefined],
		['a null request', null]
	])('gives null for %s', (description, context) => {
		expect(toSignInMethod(context)).toBeNull();
	});
});

describe('toSuspensionRefusal', () => {
	/**
	 * Builds the request of a sign-in link, as Better Auth hands it to the hook.
	 *
	 * @param {Record<string, string>} query - Query of the link.
	 * @returns {Object} The request, whose redirect gives back its address.
	 */
	const toLinkRequest = query => ({
		path: '/magic-link/verify',
		query,
		context: { baseURL: `${SITE_ORIGIN}/api/auth` },
		redirect: url => ({ redirectedTo: url })
	});

	it('sends the link back to the page that asked for it, with the code', () => {
		const refusal = toSuspensionRefusal(toLinkRequest({ callbackURL: '/me/boards', errorCallbackURL: '/signin?next=%2Fme%2Fboards' }));

		expect(refusal).toEqual({ redirectedTo: `${SITE_ORIGIN}/signin?next=%2Fme%2Fboards&error=ACCOUNT_SUSPENDED` });
	});

	it('sends the link back to its page when it names no page for the errors, as Better Auth does', () => {
		expect(toSuspensionRefusal(toLinkRequest({ callbackURL: '/me/boards' })))
			.toEqual({ redirectedTo: `${SITE_ORIGIN}/me/boards?error=ACCOUNT_SUSPENDED` });
		expect(toSuspensionRefusal(toLinkRequest({}))).toEqual({ redirectedTo: `${SITE_ORIGIN}/?error=ACCOUNT_SUSPENDED` });
	});

	it('replaces the error that the page already carries', () => {
		const refusal = toSuspensionRefusal(toLinkRequest({ errorCallbackURL: '/signin?error=EXPIRED_TOKEN' }));

		expect(refusal).toEqual({ redirectedTo: `${SITE_ORIGIN}/signin?error=ACCOUNT_SUSPENDED` });
	});

	it.each([
		['the return from GitHub', { path: '/callback/github', query: { code: 'x' } }],
		['a request without its path', { query: {} }],
		['no request', null],
		['a missing request', undefined]
	])('answers 403 with the code to %s', (label, context) => {
		const refusal = toSuspensionRefusal(context);

		expect(refusal.statusCode).toBe(403);
		expect(refusal.body).toMatchObject({ code: 'ACCOUNT_SUSPENDED', message: 'this account is suspended' });
	});
});
