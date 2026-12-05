// App of the deployed Worker (src/index.js): the admin routes behind the token of Cloudflare
// Access, the read routes and the images. It never imports the local entry, nor its fixed
// identity (`pnpm check:bundle` checks it).
import { createAccessCheck } from './access.js';
import { createApp } from './app.js';
import { createAdminRouter } from './routes/admin.js';
import { createImageRouter } from './routes/images.js';
import { createReadRouter } from './routes/read.js';

/**
 * Builds the app of the deployed Worker. Without the team domain or the audience tag of Access,
 * every admin route answers 401.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {R2Bucket} params.images - Bucket of the plugin images.
 * @param {import('./access.js').AccessSettings} params.access - Settings of Cloudflare Access.
 * @param {string} params.publicOrigin - Origin of the image addresses, the one of the public site.
 * @returns {import('express').Express} The app, ready to listen.
 */
export const createWorkerApp = ({ db, images, access, publicOrigin }) => createApp(
	createAdminRouter({ db, images, checkAccess: createAccessCheck(access), publicOrigin }),
	createReadRouter(db),
	createImageRouter(images)
);
