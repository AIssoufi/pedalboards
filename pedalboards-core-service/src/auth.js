// Sign-in of the members (decision 0017): Better Auth on D1, with GitHub, Google and a one-time
// link by email, and no password. A method is offered only when its settings are all given, and
// without the secret of Better Auth there is no sign-in at all: the routes answer 503.
import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { captcha, magicLink } from 'better-auth/plugins';

import {
	ACCOUNT_STATUSES, ACCOUNT_SUSPENDED_CODE, AUTH_COOKIE_PREFIX, AUTH_IP_LIMIT, AUTH_PATH, CLIENT_IP_HEADER,
	GITHUB_LOGIN_KEY, MESSAGES, MIN_AUTH_SECRET_LENGTH, OAUTH_CALLBACK_PATH, PROVIDER_LOGIN_FIELD,
	PROVIDER_LOGIN_MAX_LENGTH, PROVIDER_SIGN_IN_METHODS, ROLES, SESSION_COOKIE_NAME,
	SESSION_LIFETIME_SECONDS, SESSION_RENEWAL_SECONDS, SIGN_IN_ERROR_PARAM, SIGN_IN_LINK_IP_LIMIT,
	SIGN_IN_LINK_LIFETIME_SECONDS, SIGN_IN_LINK_PATH, SIGN_IN_LINK_VERIFY_PATH, SIGN_IN_METHODS
} from './constants.js';
import { findAccountStatus } from './db/accounts.js';
import { recordSignInEmail } from './db/sign-in-emails.js';

/**
 * @typedef {object} OAuthClient
 * @property {string} [clientId] - Id of the OAuth application.
 * @property {string} [clientSecret] - Its secret.
 */

/**
 * @callback SendSignInLink
 * @param {{ email: string, url: string }} link - Address that asked for the link, and the link.
 * @returns {Promise<void>} Settles once the email is sent.
 */

/**
 * @typedef {object} AuthSettings
 * @property {string} [secret] - Secret that signs the cookies and encrypts the OAuth tokens.
 * @property {string} siteOrigin - Origin of the site, which serves `/api/auth`.
 * @property {string} [adminOrigin] - Origin of the admin, which the session cookie also reaches.
 * @property {string} [cookieDomain] - Domain of the cookies, such as `pedalboards.issoufi.fr`, so
 *   that the admin host receives them too; the host of the site alone when empty.
 * @property {OAuthClient} [github] - OAuth application of GitHub.
 * @property {OAuthClient} [google] - OAuth client of Google.
 * @property {SendSignInLink} [sendSignInLink] - Sends a sign-in link; without it, no link by email.
 * @property {string} [turnstileSecret] - Secret of the Turnstile widget of the email form; the form
 *   asks for no check without it.
 */

/**
 * Tells whether a value is a text other than spaces.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is such a text.
 */
const isFilledText = value => typeof value === 'string' && value.trim() !== '';

/**
 * Tells whether the settings allow any sign-in: the secret of Better Auth is long enough.
 *
 * @param {Partial<AuthSettings>} [settings] - Settings of the sign-in.
 * @returns {boolean} Whether the sign-in can run.
 */
export const isAuthConfigured = ({ secret } = {}) => isFilledText(secret) && secret.length >= MIN_AUTH_SECRET_LENGTH;

/**
 * Tells whether an OAuth client has both its id and its secret.
 *
 * @param {OAuthClient} [client] - OAuth client.
 * @returns {boolean} Whether it can sign members in.
 */
export const isOAuthClientConfigured = ({ clientId, clientSecret } = {}) => (
	isFilledText(clientId) && isFilledText(clientSecret)
);

/**
 * Reads the name of an account at its provider, as the account settings show it.
 *
 * @param {unknown} value - The GitHub login or the Google address, as the provider gives it.
 * @returns {string | undefined} The name, trimmed and cut to PROVIDER_LOGIN_MAX_LENGTH characters,
 *   or undefined without one, which keeps the name already stored.
 * @example
 * toProviderLogin(' leamartin ');
 * // 'leamartin'
 */
export const toProviderLogin = (value) => {
	if (!isFilledText(value)) {
		return undefined;
	}
	return value.trim().slice(0, PROVIDER_LOGIN_MAX_LENGTH);
};

/**
 * Keeps the login of a GitHub profile in the user info that Better Auth builds from it, which
 * leaves the login out, so that toGitHubAccountFields can store it.
 *
 * @param {unknown} profile - Profile of the account, as `GET https://api.github.com/user` gives it.
 * @returns {Record<string, string | undefined>} The login, under GITHUB_LOGIN_KEY.
 */
export const mapGitHubProfile = profile => ({ [GITHUB_LOGIN_KEY]: toProviderLogin(profile?.login) });

/**
 * Gives the columns of a GitHub account to store as it is linked or signs in: its login.
 *
 * @param {unknown} userInfo - User info that Better Auth built, with the login of mapGitHubProfile.
 * @returns {Record<string, string | undefined>} The login, under PROVIDER_LOGIN_FIELD.
 */
export const toGitHubAccountFields = userInfo => ({ [PROVIDER_LOGIN_FIELD]: toProviderLogin(userInfo?.[GITHUB_LOGIN_KEY]) });

/**
 * Gives the columns of a Google account to store as it is linked or signs in: its address.
 *
 * @param {unknown} userInfo - User info that Better Auth built from the ID token of Google.
 * @returns {Record<string, string | undefined>} The address, under PROVIDER_LOGIN_FIELD.
 */
export const toGoogleAccountFields = userInfo => ({ [PROVIDER_LOGIN_FIELD]: toProviderLogin(userInfo?.email) });

/**
 * Gives the OAuth providers whose settings are complete. Each one keeps the name of the account
 * at the provider, which the account settings show.
 *
 * @param {Pick<AuthSettings, 'github' | 'google'>} settings - Settings of the sign-in.
 * @returns {object} The social providers of Better Auth, empty when none is set.
 */
export const toSocialProviders = ({ github, google }) => ({
	...(isOAuthClientConfigured(github) && {
		github: {
			clientId: github.clientId,
			clientSecret: github.clientSecret,
			mapProfileToUser: mapGitHubProfile,
			getAccountFields: (tokens, userInfo) => toGitHubAccountFields(userInfo)
		}
	}),
	...(isOAuthClientConfigured(google) && {
		google: {
			clientId: google.clientId,
			clientSecret: google.clientSecret,
			prompt: 'select_account',
			getAccountFields: (tokens, userInfo) => toGoogleAccountFields(userInfo)
		}
	})
});

/**
 * Gives the plugins of Better Auth: the sign-in link when a sender is given, limited by address,
 * and the Turnstile check of its form when a secret is given.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {AuthSettings} params.settings - Settings of the sign-in.
 * @returns {Array<object>} The plugins.
 */
const toPlugins = ({ db, settings: { sendSignInLink, turnstileSecret } }) => {
	if (!sendSignInLink) {
		return [];
	}
	const signInLink = magicLink({
		expiresIn: SIGN_IN_LINK_LIFETIME_SECONDS,
		storeToken: 'hashed',
		sendMagicLink: async ({ email, url }) => {
			const isAllowed = await recordSignInEmail({ db, email });
			if (!isAllowed) {
				throw new APIError('TOO_MANY_REQUESTS', { message: MESSAGES.tooManySignInEmails });
			}
			await sendSignInLink({ email, url });
		}
	});
	if (!isFilledText(turnstileSecret)) {
		return [signInLink];
	}
	return [
		signInLink,
		captcha({ provider: 'cloudflare-turnstile', secretKey: turnstileSecret, endpoints: [SIGN_IN_LINK_PATH] })
	];
};

/**
 * Builds the refusal of a new session to a suspended member, with the code that the sign-in page
 * reads. The link of an email goes back to the page that asked for it, with the code in its `error`
 * parameter, as Better Auth sends an expired link there. Any other sign-in throws the code: the
 * return from GitHub or Google puts it in the same parameter, and a request answers 403 with it.
 *
 * @param {Object | null | undefined} context - Request of Better Auth that opens the session.
 * @returns {Error} The refusal to throw: a redirect or a 403.
 */
export const toSuspensionRefusal = (context) => {
	if (context?.path !== SIGN_IN_LINK_VERIFY_PATH) {
		return new APIError('FORBIDDEN', { message: MESSAGES.accountSuspended, code: ACCOUNT_SUSPENDED_CODE });
	}
	// Better Auth checked both addresses against the trusted origins before it ran the link
	const { callbackURL, errorCallbackURL } = context.query ?? {};
	const target = new URL(errorCallbackURL || callbackURL || '/', context.context.baseURL);
	target.searchParams.set(SIGN_IN_ERROR_PARAM, ACCOUNT_SUSPENDED_CODE);
	return context.redirect(target.toString());
};

/**
 * Tells how a session is opened, from the request of Better Auth that opens it: the link of a
 * sign-in email, or the return from GitHub or Google.
 *
 * @param {Object | null | undefined} context - Request of Better Auth that opens the session.
 * @returns {string | null} One of SIGN_IN_METHODS, or null for any other way.
 */
export const toSignInMethod = (context) => {
	if (context?.path === SIGN_IN_LINK_VERIFY_PATH) {
		return SIGN_IN_METHODS.email;
	}
	const provider = context?.params?.id;
	const isProviderReturn = context?.path === OAUTH_CALLBACK_PATH && PROVIDER_SIGN_IN_METHODS.includes(provider);
	return isProviderReturn ? provider : null;
};

/**
 * Opens a session: refuses it to a suspended member, whatever the way they sign in, and otherwise
 * records how it is opened, which the account settings start again when disconnecting needs a
 * recent sign-in.
 *
 * @param {D1Database} db - Database of the accounts.
 * @returns {(session: { userId: string }, context?: Object | null) => Promise<{ data: Object }>} The
 *   hook, which throws the refusal of `toSuspensionRefusal` for a suspended member.
 */
const createSessionOpening = db => async ({ userId }, context) => {
	const status = await findAccountStatus({ db, userId });
	if (status === ACCOUNT_STATUSES.suspended) {
		throw toSuspensionRefusal(context);
	}
	return { data: { signInMethod: toSignInMethod(context) } };
};

/**
 * Keeps the picture of the GitHub or Google account out of a user that Better Auth stores, at a
 * sign-in or at the request of the member: no screen shows it, so the site does not keep it.
 *
 * @returns {Promise<{ data: { image: null } }>} The column to store in place of the given one.
 */
const dropPicture = async () => ({ data: { image: null } });

/**
 * Keeps the ID token out of a GitHub or Google account that Better Auth stores. The one of Google
 * holds the profile of the member, picture included, which Better Auth reads during the sign-in and
 * would then store in clear: encryptOAuthTokens leaves it out.
 *
 * @returns {Promise<{ data: { idToken: null } }>} The column to store in place of the given one.
 */
const dropIdToken = async () => ({ data: { idToken: null } });

/**
 * Builds Better Auth on the accounts of D1, or nothing when its secret is missing.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the accounts.
 * @param {AuthSettings} params.settings - Settings of the sign-in.
 * @returns {ReturnType<typeof betterAuth> | null} The auth, or null when the sign-in cannot run.
 */
export const createAuth = ({ db, settings }) => {
	if (!isAuthConfigured(settings)) {
		return null;
	}
	const { secret, siteOrigin, adminOrigin, cookieDomain } = settings;
	const openSession = createSessionOpening(db);

	return betterAuth({
		appName: 'Pedalboards',
		secret,
		baseURL: siteOrigin,
		basePath: AUTH_PATH,
		trustedOrigins: [siteOrigin, adminOrigin].filter(isFilledText),
		database: db,
		telemetry: { enabled: false },
		emailAndPassword: { enabled: false },
		socialProviders: toSocialProviders(settings),
		plugins: toPlugins({ db, settings }),
		user: {
			modelName: 'users',
			additionalFields: {
				role: { type: 'string', required: true, defaultValue: ROLES.member, input: false },
				status: { type: 'string', required: true, defaultValue: ACCOUNT_STATUSES.active, input: false }
			}
		},
		session: {
			modelName: 'sessions',
			expiresIn: SESSION_LIFETIME_SECONDS,
			updateAge: SESSION_RENEWAL_SECONDS,
			additionalFields: { signInMethod: { type: 'string', required: false, input: false } }
		},
		// The access and refresh tokens are kept encrypted, the ID token is not kept (dropIdToken), and
		// an address joins an existing account only when the provider has verified it. A member may
		// disconnect their last GitHub or Google account: the sign-in link to their address always
		// stays, and needs none. The name of each account at its provider comes from the provider only
		// (getAccountFields): no route of Better Auth takes it from a request
		account: {
			modelName: 'accounts',
			encryptOAuthTokens: true,
			accountLinking: { enabled: true, allowUnlinkingAll: true },
			additionalFields: { [PROVIDER_LOGIN_FIELD]: { type: 'string', required: false } }
		},
		verification: { modelName: 'verifications' },
		rateLimit: {
			enabled: true,
			storage: 'database',
			modelName: 'rate_limits',
			...AUTH_IP_LIMIT,
			customRules: { [SIGN_IN_LINK_PATH]: SIGN_IN_LINK_IP_LIMIT }
		},
		databaseHooks: {
			user: { create: { before: dropPicture }, update: { before: dropPicture } },
			account: { create: { before: dropIdToken }, update: { before: dropIdToken } },
			session: { create: { before: openSession } }
		},
		advanced: {
			cookiePrefix: AUTH_COOKIE_PREFIX,
			cookies: { session_token: { name: SESSION_COOKIE_NAME } },
			useSecureCookies: siteOrigin.startsWith('https:'),
			...(isFilledText(cookieDomain) && { crossSubDomainCookies: { enabled: true, domain: cookieDomain } }),
			ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] }
		}
	});
};
