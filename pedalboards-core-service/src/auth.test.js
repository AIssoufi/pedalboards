import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

import { SITE_ORIGIN, TEST_AUTH_SECRET } from '../test/accounts.js';
import {
	createAuth, isAuthConfigured, isOAuthClientConfigured, mapGitHubProfile, toGitHubAccountFields, toGoogleAccountFields,
	toProviderLogin, toSignInMethod, toSocialProviders, toSuspensionRefusal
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

	it('keeps the GitHub login and the Google address of each account', () => {
		const { github, google } = toSocialProviders({ github: CLIENT, google: CLIENT });
		const userInfo = { ...github.mapProfileToUser({ id: 4242, login: 'leamartin' }), email: 'lea@example.com' };

		expect(github.getAccountFields({}, userInfo)).toEqual({ providerLogin: 'leamartin' });
		expect(google.getAccountFields({}, { email: 'lea.martin@example.com' })).toEqual({ providerLogin: 'lea.martin@example.com' });
	});
});

describe('toProviderLogin', () => {
	it('trims the name of an account', () => {
		expect(toProviderLogin(' leamartin ')).toBe('leamartin');
	});

	it('cuts a name of more than 320 characters', () => {
		expect(toProviderLogin(`${'a'.repeat(330)}@example.com`)).toHaveLength(320);
	});

	it.each([['no name', undefined], ['null', null], ['a blank name', '  '], ['a number', 4242], ['an object', { login: 'lea' }]])(
		'gives nothing for %s, which keeps the stored name',
		(label, value) => {
			expect(toProviderLogin(value)).toBeUndefined();
		}
	);
});

describe('mapGitHubProfile', () => {
	it('carries the login of the profile', () => {
		expect(mapGitHubProfile({ id: 4242, login: 'leamartin', name: 'Léa Martin' })).toEqual({ githubLogin: 'leamartin' });
	});

	it('sets nothing on the user but the login', () => {
		expect(Object.keys(mapGitHubProfile({ login: 'lea', role: 'owner', status: 'active' }))).toEqual(['githubLogin']);
	});

	it.each([['without a login', { id: 4242 }], ['without a profile', undefined]])('carries no login %s', (label, profile) => {
		expect(mapGitHubProfile(profile)).toEqual({ githubLogin: undefined });
	});
});

describe('toGitHubAccountFields', () => {
	it('stores the login', () => {
		expect(toGitHubAccountFields({ githubLogin: 'leamartin', email: 'lea@example.com' })).toEqual({ providerLogin: 'leamartin' });
	});

	it.each([['without a login', { email: 'lea@example.com' }], ['without user info', undefined]])(
		'stores nothing %s',
		(label, userInfo) => {
			expect(toGitHubAccountFields(userInfo)).toEqual({ providerLogin: undefined });
		}
	);
});

describe('toGoogleAccountFields', () => {
	it('stores the address', () => {
		expect(toGoogleAccountFields({ email: 'lea.martin@example.com', name: 'Léa' })).toEqual({
			providerLogin: 'lea.martin@example.com'
		});
	});

	it.each([['without an address', { name: 'Léa' }], ['without user info', undefined]])('stores nothing %s', (label, userInfo) => {
		expect(toGoogleAccountFields(userInfo)).toEqual({ providerLogin: undefined });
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
