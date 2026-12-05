// App of the deployed Worker (src/index.js): the sign-in and the account of the members, the admin
// routes behind the token of Cloudflare Access, the read routes and the images. It never imports
// the local entry, nor its fixed identity (`pnpm check:bundle` checks it).
import { createAccessCheck } from './access.js';
import { createApp } from './app.js';
import { createAuth } from './auth.js';
import { createResendSender, toSignInEmail } from './email.js';
import { createAdminRouter } from './routes/admin.js';
import { createAuthRouter } from './routes/auth.js';
import { createImageRouter } from './routes/images.js';
import { createMeRouter } from './routes/me.js';
import { createReadRouter } from './routes/read.js';

/**
 * @typedef {object} WorkerEnv
 * @property {string} PUBLIC_ORIGIN - Origin of the site.
 * @property {string} [ADMIN_ORIGIN] - Origin of the admin.
 * @property {string} [COOKIE_DOMAIN] - Domain of the session cookie, shared by the site and the admin.
 * @property {string} [EMAIL_FROM] - Sender of the sign-in emails.
 * @property {string} [BETTER_AUTH_SECRET] - Secret of Better Auth.
 * @property {string} [GITHUB_CLIENT_ID] - Id of the GitHub OAuth application.
 * @property {string} [GITHUB_CLIENT_SECRET] - Its secret.
 * @property {string} [GOOGLE_CLIENT_ID] - Id of the Google OAuth client.
 * @property {string} [GOOGLE_CLIENT_SECRET] - Its secret.
 * @property {string} [RESEND_API_KEY] - Key of the Resend API.
 * @property {string} [TURNSTILE_SECRET_KEY] - Secret of the Turnstile widget of the email form.
 */

/**
 * Builds the sender of the sign-in links, or nothing: the deployed Worker sends a link only with
 * both the key of Resend and the Turnstile check of the form, so that a script cannot make it
 * email strangers.
 *
 * @param {WorkerEnv} env - Variables and secrets of the Worker.
 * @returns {import('./auth.js').SendSignInLink | undefined} The sender, or undefined when the link by email is off.
 */
export const toSignInLinkSender = ({ RESEND_API_KEY, TURNSTILE_SECRET_KEY, EMAIL_FROM }) => {
	const canSendLinks = Boolean(RESEND_API_KEY && TURNSTILE_SECRET_KEY && EMAIL_FROM);
	if (!canSendLinks) {
		return undefined;
	}
	const sendEmail = createResendSender({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });
	return ({ email, url }) => sendEmail(toSignInEmail({ to: email, url }));
};

/**
 * Reads the settings of the sign-in from the variables and the secrets of the Worker.
 *
 * @param {WorkerEnv} env - Variables and secrets of the Worker.
 * @returns {import('./auth.js').AuthSettings} The settings.
 */
export const toAuthSettings = env => ({
	secret: env.BETTER_AUTH_SECRET,
	siteOrigin: env.PUBLIC_ORIGIN,
	adminOrigin: env.ADMIN_ORIGIN,
	cookieDomain: env.COOKIE_DOMAIN,
	github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET },
	google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
	turnstileSecret: env.TURNSTILE_SECRET_KEY,
	sendSignInLink: toSignInLinkSender(env)
});

/**
 * Builds the app of the deployed Worker. Without the team domain or the audience tag of Access,
 * every admin route answers 401; without the secret of Better Auth, the sign-in answers 503 and
 * the account routes 401.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins and the accounts.
 * @param {R2Bucket} params.images - Bucket of the plugin images.
 * @param {import('./access.js').AccessSettings} params.access - Settings of Cloudflare Access.
 * @param {import('./auth.js').AuthSettings} params.authSettings - Settings of the sign-in.
 * @returns {import('express').Express} The app, ready to listen.
 */
export const createWorkerApp = ({ db, images, access, authSettings }) => {
	const auth = createAuth({ db, settings: authSettings });
	const { siteOrigin, adminOrigin } = authSettings;
	return createApp(
		createAuthRouter(auth),
		createMeRouter({ db, auth, origins: [siteOrigin, adminOrigin].filter(Boolean) }),
		createAdminRouter({ db, images, checkAccess: createAccessCheck(access), publicOrigin: siteOrigin }),
		createReadRouter(db),
		createImageRouter(images)
	);
};
