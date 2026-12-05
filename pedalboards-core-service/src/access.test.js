import { describe, expect, it, vi } from 'vitest';

import {
	signTestToken, TEST_AUDIENCE, TEST_EMAIL, TEST_TEAM_DOMAIN, testKeys, toAccessHeader, toRefusedTokenCases
} from '../test/access-tokens.js';
import { createAccessCheck, isAccessConfigured, toAccessCertsUrl, verifyAccessToken } from './access.js';
import { MESSAGES } from './constants.js';

const SETTINGS = { teamDomain: TEST_TEAM_DOMAIN, audience: TEST_AUDIENCE, keys: testKeys };

// Headers that the check refuses, signed once for the whole file
const REFUSED_TOKEN_CASES = await toRefusedTokenCases();

/**
 * Runs a middleware on a request with the given headers, as Express does.
 *
 * @param {Object} params
 * @param {import('express').RequestHandler} params.check - Middleware to run.
 * @param {Record<string, string>} [params.headers] - Headers of the request.
 * @returns {Promise<{ status?: number, body?: any, locals: Object, next: import('vitest').Mock }>} What the middleware did.
 */
const runCheck = async ({ check, headers = {} }) => {
	const lowerCaseHeaders = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]));
	const req = { method: 'GET', originalUrl: '/api/admin/me', get: name => lowerCaseHeaders[name.toLowerCase()] };
	const outcome = { locals: {}, next: vi.fn() };
	const res = {
		locals: outcome.locals,
		status(status) {
			outcome.status = status;
			return this;
		},
		json(body) {
			outcome.body = body;
		}
	};
	await check(req, res, outcome.next);
	return outcome;
};

describe('toAccessCertsUrl', () => {
	it('gives the address of the public keys of the team', () => {
		expect(toAccessCertsUrl(TEST_TEAM_DOMAIN).href).toBe(`https://${TEST_TEAM_DOMAIN}/cdn-cgi/access/certs`);
	});
});

describe('isAccessConfigured', () => {
	it('accepts a team domain and an audience tag', () => {
		expect(isAccessConfigured(SETTINGS)).toBe(true);
	});

	it.each([
		['no settings', undefined],
		['no team domain', { audience: TEST_AUDIENCE }],
		['an empty team domain', { teamDomain: '', audience: TEST_AUDIENCE }],
		['an audience tag of spaces', { teamDomain: TEST_TEAM_DOMAIN, audience: '  ' }],
		['an audience tag that is not a text', { teamDomain: TEST_TEAM_DOMAIN, audience: 42 }]
	])('refuses %s', (title, settings) => {
		expect(isAccessConfigured(settings)).toBe(false);
	});
});

describe('verifyAccessToken', () => {
	it('gives the email of a valid token', async () => {
		const token = await signTestToken();

		await expect(verifyAccessToken({ token, ...SETTINGS })).resolves.toEqual({ email: TEST_EMAIL });
	});

	it('gives an empty email for a token without one', async () => {
		const token = await signTestToken({ email: 42 });

		await expect(verifyAccessToken({ token, ...SETTINGS })).resolves.toEqual({ email: '' });
	});

	it.each([
		['an expired token', { isExpired: true }, 'ERR_JWT_EXPIRED'],
		['a forged token', { isForged: true }, 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED'],
		['a token of another application', { audience: 'other-app' }, 'ERR_JWT_CLAIM_VALIDATION_FAILED'],
		['a token of another team', { issuer: 'https://other.cloudflareaccess.com' }, 'ERR_JWT_CLAIM_VALIDATION_FAILED']
	])('refuses %s', async (title, tokenParams, code) => {
		const token = await signTestToken(tokenParams);

		await expect(verifyAccessToken({ token, ...SETTINGS })).rejects.toMatchObject({ code });
	});

	it('refuses an unsigned token', async () => {
		const toPart = value => btoa(JSON.stringify(value)).replace(/=+$/, '');
		const token = `${toPart({ alg: 'none' })}.${toPart({ email: TEST_EMAIL, aud: TEST_AUDIENCE })}.`;

		await expect(verifyAccessToken({ token, ...SETTINGS })).rejects.toThrow();
	});
});

describe('createAccessCheck', () => {
	it('lets a valid token through, with the identity it gives', async () => {
		const check = createAccessCheck(SETTINGS);

		const outcome = await runCheck({ check, headers: toAccessHeader(await signTestToken()) });

		expect(outcome.next).toHaveBeenCalledExactlyOnceWith();
		expect(outcome.locals.identity).toEqual({ email: TEST_EMAIL });
		expect(outcome.status).toBeUndefined();
	});

	it('reads the header whatever its case', async () => {
		const check = createAccessCheck(SETTINGS);

		const outcome = await runCheck({ check, headers: { 'cf-access-jwt-assertion': await signTestToken() } });

		expect(outcome.next).toHaveBeenCalledOnce();
	});

	it.each(REFUSED_TOKEN_CASES)('answers 401 to %s', async (title, headers) => {
		const check = createAccessCheck(SETTINGS);

		const outcome = await runCheck({ check, headers });

		expect(outcome.status).toBe(401);
		expect(outcome.body).toEqual({ msg: MESSAGES.signInRequired });
		expect(outcome.next).not.toHaveBeenCalled();
		expect(outcome.locals.identity).toBeUndefined();
	});

	it.each([
		['no settings', undefined],
		['no audience tag', { teamDomain: TEST_TEAM_DOMAIN, keys: testKeys }],
		['no team domain', { audience: TEST_AUDIENCE, keys: testKeys }]
	])('refuses even a valid token with %s, and says why in the logs', async (title, settings) => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		const check = createAccessCheck(settings);

		const outcome = await runCheck({ check, headers: toAccessHeader(await signTestToken()) });

		expect(outcome.status).toBe(401);
		expect(outcome.next).not.toHaveBeenCalled();
		expect(consoleError).toHaveBeenCalledWith('GET /api/admin/me refused: Cloudflare Access is not configured');
	});

	it('passes on an error that is not one of the token, such as keys that cannot be fetched', async () => {
		const failure = new TypeError('fetch failed');
		const check = createAccessCheck({ ...SETTINGS, keys: () => Promise.reject(failure) });

		const outcome = await runCheck({ check, headers: toAccessHeader(await signTestToken()) });

		expect(outcome.next).toHaveBeenCalledExactlyOnceWith(failure);
		expect(outcome.status).toBeUndefined();
	});
});
