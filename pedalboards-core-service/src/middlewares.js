import {
	API_HEADERS, CORS_HEADERS, MESSAGES, PRIVATE_PATHS, READ_CACHE_CONTROL, SAFE_METHODS
} from './constants.js';
import { ConflictError, DatabaseError, InvalidInputError, LimitReachedError } from './errors.js';

/**
 * Tells whether a path is a base path or one of the paths under it.
 *
 * @param {Object} params
 * @param {string} params.path - Path to check, such as `/api/me/boards`.
 * @param {string} params.base - Base path, such as `/api/me`.
 * @returns {boolean} Whether the path is the base or under it, `/api/meta` being neither.
 */
const isSameOrUnderPath = ({ path, base }) => path === base || path.startsWith(`${base}/`);

/**
 * Tells whether a path is one of the private routes, the admin, the sign-in or the account,
 * whatever its case, as Express routes it.
 *
 * @param {string} path - Path of the request, such as `/api/admin/me`.
 * @returns {boolean} Whether the path is one of PRIVATE_PATHS or under one.
 */
export const isPrivatePath = path => {
	const lowerCasePath = path.toLowerCase();
	return PRIVATE_PATHS.some(base => isSameOrUnderPath({ path: lowerCasePath, base }));
};

/**
 * Adds the CORS headers to the responses of the read routes. The private routes send none: the
 * site and the admin call them on their own origin, and a browser refuses them to the scripts of
 * any other origin (decisions 0014 and 0017).
 *
 * @type {import('express').RequestHandler}
 */
export const setCorsHeaders = (req, res, next) => {
	if (!isPrivatePath(req.path)) {
		res.set(CORS_HEADERS);
	}
	next();
};

/** Lowest HTTP status that is not a success */
const FIRST_NON_SUCCESS_STATUS = 300;

/** Methods whose successful answers a browser may cache */
const READ_METHODS = Object.freeze(['GET', 'HEAD']);

/**
 * Adds the standard headers of the API to every response: `nosniff`, and `no-store`, which a route
 * may replace, as the catalogue does on success with setReadCacheHeaders.
 *
 * @type {import('express').RequestHandler}
 */
export const setApiHeaders = (req, res, next) => {
	res.set(API_HEADERS);
	next();
};

/**
 * Lets a browser cache the successful GET and HEAD answers of the routes it is mounted on for a
 * short time; any other method or status keeps `no-store`.
 *
 * @type {import('express').RequestHandler}
 */
export const setReadCacheHeaders = (req, res, next) => {
	if (!READ_METHODS.includes(req.method)) {
		next();
		return;
	}
	const sendJson = res.json.bind(res);
	res.json = (body) => {
		const isSuccess = res.statusCode < FIRST_NON_SUCCESS_STATUS;
		if (isSuccess) {
			res.set('Cache-Control', READ_CACHE_CONTROL);
		}
		return sendJson(body);
	};
	next();
};

/**
 * Builds the middleware that refuses, with a 403, a request that changes data and comes from
 * another site: its `Origin` header must be one of the given origins. Browsers send it on every
 * such request, so a form or a script of another site cannot act with the session cookie.
 *
 * @param {string[]} origins - Origins allowed, such as `https://pedalboards.issoufi.fr`.
 * @returns {import('express').RequestHandler} The middleware.
 */
export const createOriginCheck = origins => (req, res, next) => {
	const isSafeMethod = SAFE_METHODS.includes(req.method);
	const isAllowedOrigin = origins.includes(req.get('Origin'));
	if (!isSafeMethod && !isAllowedOrigin) {
		res.status(403).json({ msg: MESSAGES.otherSiteRefused });
		return;
	}
	next();
};

/**
 * Answers 404 in JSON to a request that no route handled.
 *
 * @type {import('express').RequestHandler}
 */
export const sendRouteNotFound = (req, res) => {
	res.status(404).json({ msg: MESSAGES.routeNotFound });
};

/**
 * Answers a failed request with a short JSON message: 400 for an invalid parameter, 409 for a
 * change that the state of the data refuses, such as a plugin that already exists, or for an
 * account that holds as many pedalboards, favourites or proposals as it may,
 * 503 when the database fails, 500 otherwise. The unexpected errors
 * are only logged, so a response never shows a stack.
 *
 * @type {import('express').ErrorRequestHandler}
 */
// eslint-disable-next-line no-unused-vars -- Express needs four arguments on an error handler
export const sendError = (error, req, res, next) => {
	// Express gives a 400 status to the errors of the request itself, such as a malformed URL
	const isInvalidInput = error instanceof InvalidInputError || error.status === 400;
	if (isInvalidInput) {
		res.status(400).json({ msg: MESSAGES.invalidInput });
		return;
	}
	if (error instanceof ConflictError) {
		res.status(409).json({ msg: error.reply });
		return;
	}
	if (error instanceof LimitReachedError) {
		res.status(409).json({ msg: MESSAGES.limitReached });
		return;
	}
	console.error(`${req.method} ${req.originalUrl} failed:`, error);
	if (error instanceof DatabaseError) {
		res.status(503).json({ msg: MESSAGES.databaseError });
		return;
	}
	res.status(500).json({ msg: MESSAGES.internalError });
};
