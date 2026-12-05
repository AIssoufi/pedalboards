// Tokens as Cloudflare Access signs them, for the tests of the admin routes: a key pair stands for
// the keys of the team, and a second one, with the same key id, forges tokens.
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';

/** Team domain of the tests, which no Access team uses */
export const TEST_TEAM_DOMAIN = 'pedalboards-test.cloudflareaccess.com';

/** Audience tag of the Access application of the tests */
export const TEST_AUDIENCE = 'test-audience-of-the-admin';

/** Identity that the tokens of the tests give */
export const TEST_EMAIL = 'owner@pedalboards.test';

/** Id of the signing key, which the forged tokens reuse */
const KEY_ID = 'test-key';

/** Time to live of a token, as Access gives one for a session */
const TOKEN_LIFETIME = '10m';

/** Time in the past that an expired token ends at */
const EXPIRED_AT = '1 minute ago';

const ALGORITHM = 'RS256';

const signingPair = await generateKeyPair(ALGORITHM, { extractable: true });
const forgingPair = await generateKeyPair(ALGORITHM);

/** Public keys of the team of the tests, as `createRemoteJWKSet` gives those of a real team */
export const testKeys = createLocalJWKSet({
	keys: [{ ...(await exportJWK(signingPair.publicKey)), kid: KEY_ID, alg: ALGORITHM }]
});

/**
 * Signs a token as Access does, or a broken one when a parameter says so.
 *
 * @param {Object} [params]
 * @param {string} [params.email] - Email address that the token gives.
 * @param {string} [params.audience] - Audience tag of the token.
 * @param {string} [params.issuer] - Issuer of the token.
 * @param {boolean} [params.isExpired] - Whether the token expired a minute ago.
 * @param {boolean} [params.isForged] - Whether another key, with the same key id, signs it.
 * @returns {Promise<string>} The token.
 */
export const signTestToken = ({
	email = TEST_EMAIL,
	audience = TEST_AUDIENCE,
	issuer = `https://${TEST_TEAM_DOMAIN}`,
	isExpired = false,
	isForged = false
} = {}) => new SignJWT({ email })
	.setProtectedHeader({ alg: ALGORITHM, kid: KEY_ID })
	.setIssuer(issuer)
	.setAudience(audience)
	.setIssuedAt()
	.setExpirationTime(isExpired ? EXPIRED_AT : TOKEN_LIFETIME)
	.sign(isForged ? forgingPair.privateKey : signingPair.privateKey);

/**
 * Gives the header that carries a token, as Access sets it.
 *
 * @param {string} token - Token of the request.
 * @returns {Record<string, string>} The header.
 */
export const toAccessHeader = token => ({ 'Cf-Access-Jwt-Assertion': token });

/**
 * Gives the tokens that the admin routes refuse, by name, for the tests of each route.
 *
 * @returns {Promise<Array<[string, Record<string, string>]>>} Each case and the headers it sends.
 */
export const toRefusedTokenCases = async () => [
	['no token', {}],
	['an empty token', toAccessHeader('')],
	['a token that is not one', toAccessHeader('not-a-token')],
	['an expired token', toAccessHeader(await signTestToken({ isExpired: true }))],
	['a forged token', toAccessHeader(await signTestToken({ isForged: true }))],
	['a token of another application', toAccessHeader(await signTestToken({ audience: 'other-app' }))],
	['a token of another team', toAccessHeader(await signTestToken({ issuer: 'https://other.cloudflareaccess.com' }))]
];
