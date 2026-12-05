// App of the local API (src/local.js): the admin routes with a fixed identity in place of
// Cloudflare Access, the read routes and the images. The deployed Worker (src/index.js) never
// imports this file (`pnpm check:bundle` checks it).
import { createApp } from './app.js';
import { createAdminRouter } from './routes/admin.js';
import { createImageRouter } from './routes/images.js';
import { createReadRouter } from './routes/read.js';

/** Identity of the owner of the local API, which has no Access: never in the deployed bundle */
export const LOCAL_IDENTITY = Object.freeze({ email: 'owner of the local API' });

/**
 * Gives every admin request the fixed identity of the local API.
 *
 * @type {import('express').RequestHandler}
 */
const useLocalIdentity = (req, res, next) => {
	res.locals.identity = LOCAL_IDENTITY;
	next();
};

/**
 * Builds the app of the local API, with the admin, read and image routes.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {R2Bucket} params.images - Bucket of the plugin images.
 * @param {string} params.publicOrigin - Origin of the image addresses, such as `http://localhost:8080`.
 * @returns {import('express').Express} The app, ready to listen.
 */
export const createLocalApp = ({ db, images, publicOrigin }) => createApp(
	createAdminRouter({ db, images, checkAccess: useLocalIdentity, publicOrigin }),
	createReadRouter(db),
	createImageRouter(images)
);
