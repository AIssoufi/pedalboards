import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

import { SITE_ORIGIN, TEST_AUTH_SECRET } from '../test/accounts.js';
import { createAuth, isAuthConfigured, isOAuthClientConfigured, toSocialProviders } from './auth.js';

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
