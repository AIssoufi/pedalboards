// App of the local API (src/local.js): the admin and account routes with a fixed member in place of
// the sign-in, the read routes and the images. The deployed Worker (src/index.js) never imports
// this file (`pnpm check:bundle` checks it).
import { createApp } from './app.js';
import { ROLES } from './constants.js';
import { createOriginCheck } from './middlewares.js';
import { createAdminRouter } from './routes/admin.js';
import { createImageRouter } from './routes/images.js';
import { createMeRouter } from './routes/me.js';
import { createReadRouter } from './routes/read.js';
import { createRoleCheck, toMember } from './session.js';

/**
 * Members of the local API, one per role that the `LOCAL_ROLE` variable may name, so that the admin
 * shows the pages of each role: never in the deployed bundle
 */
export const LOCAL_MEMBERS = Object.freeze({
	[ROLES.owner]: Object.freeze({ id: 'local-owner', email: 'owner@local.test', name: 'Local owner', role: ROLES.owner }),
	[ROLES.author]: Object.freeze({
		id: 'local-author', email: 'author@local.test', name: 'Local author', role: ROLES.author
	}),
	[ROLES.member]: Object.freeze({
		id: 'local-member', email: 'member@local.test', name: 'Local member', role: ROLES.member
	})
});

/** Origins of the development servers of the site and the admin, whose pages may change the data */
export const LOCAL_ORIGINS = Object.freeze(['http://localhost:3001', 'http://localhost:3002']);

/**
 * Builds the middleware that signs every request in as a fixed member, whose account it creates
 * in the local D1 the first time, so that their pedalboards and proposals have an owner. It reads
 * the account again on each request, to give the display name that the member last saved.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Local database.
 * @param {{ id: string, email: string, name: string, role: string }} params.member - The member.
 * @returns {import('express').RequestHandler} The middleware, which sets `res.locals.member`.
 */
export const createLocalMemberCheck = ({ db, member }) => async (req, res, next) => {
	const { id, email, name, role } = member;
	const now = new Date().toISOString();
	try {
		await db.prepare(
			'INSERT OR IGNORE INTO users (id, name, email, emailVerified, createdAt, updatedAt, role) VALUES (?, ?, ?, 1, ?, ?, ?)'
		).bind(id, name, email, now, now, role).run();
		const account = await db.prepare('SELECT id, email, name, image, role FROM users WHERE id = ?').bind(id).first();
		res.locals.member = toMember(account);
		next();
	} catch (error) {
		next(error);
	}
};

/**
 * Builds the app of the local API, with the admin, account, read and image routes.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins and the accounts.
 * @param {R2Bucket} params.images - Bucket of the plugin images and of the proposed pictures.
 * @param {string} params.publicOrigin - Origin of the image addresses, such as `http://localhost:8080`.
 * @param {string} [params.role] - Role of the fixed member, from `LOCAL_ROLE`: the owner by default.
 * @returns {import('express').Express} The app, ready to listen.
 */
export const createLocalApp = ({ db, images, publicOrigin, role }) => {
	const member = LOCAL_MEMBERS[role] ?? LOCAL_MEMBERS[ROLES.owner];
	const checkSession = createLocalMemberCheck({ db, member });
	const checkOwner = [createOriginCheck(LOCAL_ORIGINS), checkSession, createRoleCheck([ROLES.owner])];
	return createApp(
		createMeRouter({ db, images, auth: null, origins: LOCAL_ORIGINS, checkSession }),
		createAdminRouter({ db, images, checkOwner, publicOrigin }),
		createReadRouter(db),
		createImageRouter(images)
	);
};
