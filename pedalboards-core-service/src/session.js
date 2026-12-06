// Session and role checks of the account routes (decision 0017). The session cookie of Better Auth
// identifies the member; the role that each route needs is checked on the server, never trusted
// from the client.
import { fromNodeHeaders } from 'better-auth/node';

import { ACCOUNT_STATUSES, MESSAGES, SIGN_IN_METHODS } from './constants.js';

/**
 * @typedef {object} Member
 * @property {string} id - Id of the account.
 * @property {string} email - Email address.
 * @property {string} name - Display name.
 * @property {string | null} image - Address of the picture from the sign-in provider.
 * @property {string} role - `member`, `author` or `owner`.
 */

/**
 * Gives the fields of an account that the routes may show to its member.
 *
 * @param {Record<string, unknown>} user - User of a Better Auth session.
 * @returns {Member} The member.
 */
export const toMember = ({ id, email, name, image, role }) => ({ id, email, name, image: image ?? null, role });

/**
 * Gives how a session was opened, which the account settings start again when disconnecting a
 * sign-in method needs a recent session.
 *
 * @param {Record<string, unknown> | null | undefined} session - Session of Better Auth.
 * @returns {string | null} One of SIGN_IN_METHODS, or null when the session has none recorded.
 */
export const toSessionSignInMethod = session => (
	Object.values(SIGN_IN_METHODS).includes(session?.signInMethod) ? session.signInMethod : null
);

/**
 * Builds the middleware that lets through the requests of a signed-in member only. It answers 401
 * without a valid session, or when the sign-in is not set up, 403 for a suspended account, and
 * otherwise gives the member to the next handlers in `res.locals.member`, and how their session
 * was opened in `res.locals.signInMethod`.
 *
 * @param {{ api: { getSession: Function } } | null} auth - Better Auth, or null when the sign-in is not set up.
 * @returns {import('express').RequestHandler} The middleware.
 */
export const createSessionCheck = auth => async (req, res, next) => {
	if (!auth) {
		res.status(401).json({ msg: MESSAGES.signInToContinue });
		return;
	}
	let session;
	try {
		session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
	} catch (error) {
		next(error);
		return;
	}
	if (!session?.user) {
		res.status(401).json({ msg: MESSAGES.signInToContinue });
		return;
	}
	if (session.user.status === ACCOUNT_STATUSES.suspended) {
		res.status(403).json({ msg: MESSAGES.accountSuspended });
		return;
	}
	res.locals.member = toMember(session.user);
	res.locals.signInMethod = toSessionSignInMethod(session.session);
	next();
};

/**
 * Builds the middleware that lets through the members of some roles only, after the session
 * check: 403 for any other role.
 *
 * @param {string[]} roles - Roles allowed, such as `['owner']`.
 * @returns {import('express').RequestHandler} The middleware.
 */
export const createRoleCheck = roles => (req, res, next) => {
	const role = res.locals.member?.role;
	if (!roles.includes(role)) {
		res.status(403).json({ msg: MESSAGES.roleRequired });
		return;
	}
	next();
};
