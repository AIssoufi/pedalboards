// Routes of the sign-in, which Better Auth serves under `/api/auth` (decision 0017): the OAuth
// sign-ins and their returns, the sign-in links, the session and the sign-out.
import { toNodeHandler } from 'better-auth/node';
import { Router } from 'express';

import { AUTH_ROUTE, MESSAGES } from '../constants.js';

/**
 * Answers 503 to every sign-in request while the secret of Better Auth is missing.
 *
 * @type {import('express').RequestHandler}
 */
const refuseWithoutSettings = (req, res) => {
	res.status(503).json({ msg: MESSAGES.accountsNotSetUp });
};

/**
 * Builds the router of the sign-in, under `/api/auth`. It reads the raw body itself, so no body
 * parser may run before it.
 *
 * @param {{ handler: Function } | null} auth - Better Auth, or null when the sign-in is not set up.
 * @returns {import('express').Router} The router, to mount on `/api`.
 */
export const createAuthRouter = auth => {
	const router = Router();
	const handler = auth ? toNodeHandler(auth) : refuseWithoutSettings;
	router.all(AUTH_ROUTE, handler);
	router.all(`${AUTH_ROUTE}/*path`, handler);
	return router;
};
