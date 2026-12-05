import { ADMIN_PATH, CORS_HEADERS, MESSAGES } from './constants.js';
import { ConflictError, DatabaseError, InvalidInputError } from './errors.js';

/**
 * Tells whether a path is one of the admin routes, whatever its case, as Express routes it.
 *
 * @param {string} path - Path of the request, such as `/api/admin/me`.
 * @returns {boolean} Whether the path is `/api/admin` or under it.
 */
export const isAdminPath = path => {
	const lowerCasePath = path.toLowerCase();
	return lowerCasePath === ADMIN_PATH || lowerCasePath.startsWith(`${ADMIN_PATH}/`);
};

/**
 * Adds the CORS headers to the responses of the read routes. The admin routes send none: the
 * admin calls them on its own origin, and a browser refuses them to the scripts of any other
 * origin (decision 0014).
 *
 * @type {import('express').RequestHandler}
 */
export const setCorsHeaders = (req, res, next) => {
	if (!isAdminPath(req.path)) {
		res.set(CORS_HEADERS);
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
 * plugin that already exists, 503 when the database fails, 500 otherwise. The unexpected errors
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
		res.status(409).json({ msg: MESSAGES.pluginExists });
		return;
	}
	console.error(`${req.method} ${req.originalUrl} failed:`, error);
	if (error instanceof DatabaseError) {
		res.status(503).json({ msg: MESSAGES.databaseError });
		return;
	}
	res.status(500).json({ msg: MESSAGES.internalError });
};
