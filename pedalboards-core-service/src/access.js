// Identity check of the admin routes. Cloudflare Access signs the owner in, then gives each request
// that it lets through a signed token, which the Worker verifies itself (decision 0014): a request
// that reaches the Worker around Access, or with a forged token, gets a 401.
import { createRemoteJWKSet, errors, jwtVerify } from 'jose';

import { ACCESS_CERTS_PATH, ACCESS_TOKEN_ALGORITHMS, ACCESS_TOKEN_HEADER, MESSAGES } from './constants.js';

/**
 * @typedef {object} Identity
 * @property {string} email - Email address of the signed-in owner, empty when the token has none.
 */

/**
 * @typedef {object} AccessSettings
 * @property {string} [teamDomain] - Team domain of Cloudflare Access, such as `pedalboards.cloudflareaccess.com`.
 * @property {string} [audience] - Audience tag of the Access application of the admin.
 * @property {import('jose').JWTVerifyGetKey} [keys] - Public keys that sign the tokens; those of the team by default.
 */

/**
 * Tells whether a value is a text other than spaces.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is such a text.
 */
const isFilledText = value => typeof value === 'string' && value.trim() !== '';

/**
 * Gives the issuer of the tokens of an Access team: its team domain, over HTTPS.
 *
 * @param {string} teamDomain - Team domain, such as `pedalboards.cloudflareaccess.com`.
 * @returns {string} The issuer, such as `https://pedalboards.cloudflareaccess.com`.
 */
export const toAccessIssuer = teamDomain => `https://${teamDomain}`;

/**
 * Gives the address of the public keys of an Access team.
 *
 * @param {string} teamDomain - Team domain, such as `pedalboards.cloudflareaccess.com`.
 * @returns {URL} The address, such as `https://pedalboards.cloudflareaccess.com/cdn-cgi/access/certs`.
 */
export const toAccessCertsUrl = teamDomain => new URL(ACCESS_CERTS_PATH, toAccessIssuer(teamDomain));

/**
 * Tells whether the settings name both the team and the application, without which no token can
 * be checked.
 *
 * @param {AccessSettings} [settings] - Settings of Cloudflare Access.
 * @returns {boolean} Whether the team domain and the audience tag are both given.
 */
export const isAccessConfigured = ({ teamDomain, audience } = {}) => isFilledText(teamDomain) && isFilledText(audience);

/**
 * Verifies a token of Cloudflare Access: its RS256 signature against the keys of the team, its
 * audience, its issuer, its expiry and its start time.
 *
 * @param {Object} params
 * @param {string} params.token - Token of the request.
 * @param {string} params.teamDomain - Team domain of Cloudflare Access.
 * @param {string} params.audience - Audience tag of the Access application.
 * @param {import('jose').JWTVerifyGetKey} params.keys - Public keys of the team.
 * @returns {Promise<Identity>} The identity that the token gives.
 * @throws {errors.JOSEError} When one of the checks fails.
 */
export const verifyAccessToken = async ({ token, teamDomain, audience, keys }) => {
	const { payload } = await jwtVerify(token, keys, {
		issuer: toAccessIssuer(teamDomain),
		audience,
		algorithms: ACCESS_TOKEN_ALGORITHMS
	});
	return { email: isFilledText(payload.email) ? payload.email : '' };
};

/**
 * Answers 401 to a request that the check refuses.
 *
 * @param {import('express').Response} res - Response of the request.
 */
const refuse = res => {
	res.status(401).json({ msg: MESSAGES.signInRequired });
};

/**
 * Refuses every request, when the settings of Access are missing: the admin routes stay closed
 * rather than open.
 *
 * @type {import('express').RequestHandler}
 */
const refuseWithoutSettings = (req, res) => {
	console.error(`${req.method} ${req.originalUrl} refused: Cloudflare Access is not configured`);
	refuse(res);
};

/**
 * Builds the middleware that lets through the requests of the signed-in owner only. It reads the
 * token of the `Cf-Access-Jwt-Assertion` header, answers 401 when it is missing or fails a check,
 * and otherwise gives the identity to the next handlers in `res.locals.identity`. Without a team
 * domain or an audience tag, it refuses every request.
 *
 * @param {AccessSettings} [settings] - Settings of Cloudflare Access.
 * @returns {import('express').RequestHandler} The middleware.
 */
export const createAccessCheck = ({ teamDomain, audience, keys } = {}) => {
	if (!isAccessConfigured({ teamDomain, audience })) {
		return refuseWithoutSettings;
	}
	// The remote key set keeps the keys between requests, and fetches them again for a new key id
	const keySet = keys ?? createRemoteJWKSet(toAccessCertsUrl(teamDomain));

	return async (req, res, next) => {
		const token = req.get(ACCESS_TOKEN_HEADER);
		if (!isFilledText(token)) {
			refuse(res);
			return;
		}
		try {
			res.locals.identity = await verifyAccessToken({ token, teamDomain, audience, keys: keySet });
		} catch (error) {
			// A token that fails a check is refused; any other error, such as the keys that cannot be
			// fetched, is an error of the server
			if (error instanceof errors.JOSEError) {
				refuse(res);
				return;
			}
			next(error);
			return;
		}
		next();
	};
};
