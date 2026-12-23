/** Port of the Express server inside the Worker: only a key that links the fetch handler to it */
export const WORKER_SERVER_PORT = 8080;

/** Page served when the query gives no valid page */
export const DEFAULT_PAGE = 1;

/** Largest page number, which keeps the row offset a safe integer */
export const MAX_PAGE = 1_000_000;

/** Number of plugins per page when the query gives no valid page size */
export const DEFAULT_PAGE_SIZE = 10;

/** Largest page size, so that one request never reads the whole table */
export const MAX_PAGE_SIZE = 100;

/**
 * Longest LIKE pattern of a search, in UTF-8 bytes, its surrounding `%` and its escapes included:
 * D1 answers a longer one with an error, measured on the production database in October 2026.
 * So a text of 48 ASCII letters is the longest one, and a `%` or an `é` costs two bytes.
 */
export const MAX_SEARCH_PATTERN_BYTES = 50;

/** Digits only: no sign, no decimal point, no exponent and no space */
export const POSITIVE_INTEGER_PATTERN = /^[0-9]+$/;

/** Query parameter that searches one field, such as `filterby[brand]=mda` */
export const FILTER_PARAMETER_PATTERN = /^filterby\[(.*)\]$/;

/**
 * SQL condition of each searchable field, true when the field holds the bound LIKE pattern.
 * Only these fields can be searched: a field name of the request never reaches the SQL.
 */
export const PLUGIN_FILTER_CONDITIONS = {
	brand: "brand LIKE ? ESCAPE '\\'",
	categories: "EXISTS (SELECT 1 FROM json_each(plugins.categories) WHERE value LIKE ? ESCAPE '\\')",
	id: "id LIKE ? ESCAPE '\\'",
	label: "label LIKE ? ESCAPE '\\'",
	name: "name LIKE ? ESCAPE '\\'"
};

/**
 * SQL condition of each facet parameter of a list request, true when the plugin has the bound
 * value, whole and whatever the case of ASCII letters: `brand=MDA` keeps the plugins of MDA, not
 * those of a brand holding "mda". Only these parameters keep plugins by facet: a parameter name of
 * the request never reaches the SQL.
 */
export const PLUGIN_FACET_CONDITIONS = {
	brand: 'brand = ? COLLATE NOCASE',
	category: 'EXISTS (SELECT 1 FROM json_each(plugins.categories) WHERE value = ? COLLATE NOCASE)',
	// The systems are the keys of an object, whatever the formats of each. Without known systems, the
	// column is NULL and has no key: the plugin never matches
	system: 'EXISTS (SELECT 1 FROM json_each(plugins.systems) WHERE key = ? COLLATE NOCASE)'
};

/**
 * Most values of each facet parameter. The seed holds 16 brands and 18 categories, and a plugin runs
 * on 3 systems at most: Linux, Windows and macOS. The full facets with the searched texts, the ids,
 * the limit and the offset stay under the 100 bound parameters that D1 takes in one query.
 */
export const MAX_FACET_VALUES = { brand: 32, category: 32, system: 3 };

/** Longest value of a facet parameter, in characters: the longest brand or category of the seed holds 13 */
export const MAX_FACET_VALUE_LENGTH = 100;

/**
 * Query parameter of a list request that keeps the plugins of some ids, such as
 * `id=abgate&id=mda-ambience`: the favourites that a visitor keeps in the browser.
 */
export const PLUGIN_ID_PARAMETER = 'id';

/**
 * SQL condition of the ids, true when the plugin has one of the ids of the bound JSON array. One
 * bound parameter holds every id, so that the ids, the facets and the search stay under the 100
 * bound parameters that D1 takes in one query.
 */
export const PLUGIN_ID_CONDITION = 'id IN (SELECT value FROM json_each(?))';

/** Most ids of a list request, as many as the plugins of the largest page */
export const MAX_PLUGIN_IDS = MAX_PAGE_SIZE;

/**
 * Queries of the facets: each brand and each category, with the number of plugins that have it,
 * sorted by name. Names that only differ by the case of ASCII letters make one entry, as the facet
 * parameters match them, named after the first of them in byte order. Empty names, and categories
 * that are not texts, are left out; a plugin that lists a category twice counts once.
 */
export const PLUGIN_FACET_QUERIES = {
	brands: `SELECT MIN(brand) AS name, COUNT(*) AS count FROM plugins
		WHERE brand <> ''
		GROUP BY brand COLLATE NOCASE
		ORDER BY name COLLATE NOCASE`,
	categories: `SELECT MIN(category.value) AS name, COUNT(DISTINCT plugins.id) AS count
		FROM plugins, json_each(plugins.categories) AS category
		WHERE category.type = 'text' AND category.value <> ''
		GROUP BY category.value COLLATE NOCASE
		ORDER BY name COLLATE NOCASE`
};

/**
 * SQL expression of the title of a plugin, the one that its card and its page show: its label, else
 * its name, else a generic title, without the spaces around it. The index `plugins_by_title` holds
 * this very expression, so a change of it here needs a migration that builds the index again:
 * SQLite reads the index only for the same expression.
 */
export const PLUGIN_TITLE_SQL = "COALESCE(NULLIF(TRIM(label), ''), NULLIF(TRIM(name), ''), 'Unnamed plugin')";

/**
 * Orders of the plugin lists, by value of the `orderby` parameter. Each compares the texts whatever
 * the case of ASCII letters, and ends on the title then the id, so that pages never overlap. Sorted
 * by brand or by first category, the plugins without one, or with an empty one, come last. The
 * values keep the name of the label, which titles almost every plugin, as the links to the sorted
 * lists hold them.
 */
export const PLUGIN_ORDERS = {
	label: `ORDER BY ${PLUGIN_TITLE_SQL} COLLATE NOCASE, id`,
	'label-desc': `ORDER BY ${PLUGIN_TITLE_SQL} COLLATE NOCASE DESC, id DESC`,
	brand: `ORDER BY brand = '', brand COLLATE NOCASE, ${PLUGIN_TITLE_SQL} COLLATE NOCASE, id`,
	category: `ORDER BY IFNULL(json_extract(categories, '$[0]'), '') = '',
		json_extract(categories, '$[0]') COLLATE NOCASE, ${PLUGIN_TITLE_SQL} COLLATE NOCASE, id`
};

/** Query parameter that picks the order of a list, one of the keys of PLUGIN_ORDERS */
export const ORDER_PARAMETER = 'orderby';

/** Order of a list when the request names none: by the title of the cards */
export const DEFAULT_PLUGIN_ORDER = 'label';

/** Order of the plugin lists by default: by the title of the cards whatever the case, then by id */
export const PLUGIN_ORDER_BY = PLUGIN_ORDERS[DEFAULT_PLUGIN_ORDER];

/**
 * Columns that the write routes may set: the id and the stability flag stay as they are, and the
 * image size changes with a new image only (#388)
 */
export const PLUGIN_WRITABLE_COLUMNS = [
	'name',
	'label',
	'brand',
	'description',
	'uri',
	'version',
	'pedalboardCount',
	'screenshotUrl',
	'screenshotCopies',
	'imageWidth',
	'imageHeight',
	'author',
	'categories',
	'controlPorts',
	'officialUrl',
	'systems',
	'price',
	'licence',
	'package'
];

/** Columns that hold JSON text */
export const PLUGIN_JSON_COLUMNS = ['screenshotCopies', 'author', 'categories', 'controlPorts', 'systems'];

/**
 * Systems that a plugin may run on, the keys of its published `systems`, each with the formats that
 * may be offered on it: AU exists on macOS only
 */
export const PLUGIN_FORMATS = {
	linux: ['lv2', 'vst2', 'vst3', 'ladspa', 'standalone'],
	windows: ['lv2', 'vst2', 'vst3', 'ladspa', 'standalone'],
	macos: ['lv2', 'vst2', 'vst3', 'au', 'ladspa', 'standalone']
};

/** Prices of a plugin, never an amount */
export const PLUGIN_PRICES = ['free', 'paid'];

/** Start of an address that the site may link to */
export const WEB_ADDRESS_PATTERN = /^https?:\/\//i;

/** Prefix of the keys of the plugin images in the R2 bucket */
export const PLUGIN_IMAGE_KEY_PREFIX = 'plugins/';

/**
 * Prefix of the keys of the images of deleted plugins: a lifecycle rule of the bucket removes them
 * after 7 days, the window in which D1 Time Travel restores the plugins (decision 0014)
 */
export const DELETED_IMAGE_KEY_PREFIX = 'deleted/';

/** Route, under /api, that serves the plugin images */
export const PLUGIN_IMAGE_ROUTE = '/images';

/**
 * Route, under /api, of the resized copies of the seed screenshots: static assets of the Worker,
 * from public/api/screenshots, which Cloudflare serves before the Worker runs (decision 0020)
 */
export const SCREENSHOT_COPY_ROUTE = '/screenshots';

/** Types of the images that the CMS may upload. SVG is left out: it can run scripts */
export const PLUGIN_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

/** Largest uploaded image: 5 MiB, below MAX_FORM_BYTES */
export const MAX_PLUGIN_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Widths of the resized copies that the admin makes of an uploaded image, in pixels: each copy is
 * at most this wide, and as wide as the image when it is narrower, never enlarged (decision 0021)
 */
export const IMAGE_COPY_SLOTS = [200, 400];

/** Start of the name of the form field of a copy, which ends with its slot: `imageCopy200` */
export const IMAGE_COPY_FIELD_PREFIX = 'imageCopy';

/** Type of the copies of an uploaded image */
export const IMAGE_COPY_TYPE = 'image/webp';

/** Largest copy of an uploaded image: 512 KiB, when a copy of 400 pixels weighs about 50 KB */
export const MAX_IMAGE_COPY_BYTES = 512 * 1024;

/** Path, after the key or the address of an uploaded image, of its copies: `plugins/<id>/copies/200` */
export const IMAGE_COPY_PATH = '/copies';

/**
 * Largest multipart form that the write routes read: room for the largest image, its copies and
 * the text fields
 */
export const MAX_FORM_BYTES = 7 * 1024 * 1024;

/** Lowest and highest HTTP statuses of a client error, which body-parser gives a bad body */
export const CLIENT_ERROR_STATUS = { min: 400, max: 499 };

/**
 * Headers that let the preview deployments of the frontend call the read routes. The admin routes
 * send none: the admin calls them on its own origin (decision 0014)
 */
export const CORS_HEADERS = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET',
	'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization'
};

/** Headers of every API response: no MIME sniffing, and no cache unless a read route allows it */
export const API_HEADERS = Object.freeze({
	'X-Content-Type-Options': 'nosniff',
	'Cache-Control': 'no-store'
});

/**
 * Cache of a successful read of the catalogue: one minute, so that a browser spares D1 without
 * showing stale plugins for long
 */
export const READ_CACHE_CONTROL = 'public, max-age=60';

/**
 * Paths of the read router whose successful answers a browser may cache: the catalogue. A public
 * pedalboard is left out, so that a board made private or hidden leaves at once
 */
export const CACHED_READ_PATHS = Object.freeze(['/plugins', '/plugin', '/facets']);

/** Route, under /api, of the admin, which the owner alone may call (decision 0017) */
export const ADMIN_ROUTE = '/admin';

/** Path of the admin routes, which send no CORS header */
export const ADMIN_PATH = `/api${ADMIN_ROUTE}`;

/** Route, under /api, of the sign-in, which Better Auth serves (decision 0017) */
export const AUTH_ROUTE = '/auth';

/** Path of the sign-in routes, the base path of Better Auth */
export const AUTH_PATH = `/api${AUTH_ROUTE}`;

/** Route, under /api, of the signed-in member */
export const ME_ROUTE = '/me';

/**
 * Paths of the routes that send no CORS header: the admin, the sign-in and the account, which the
 * site and the admin call on their own origin, with the session cookie (decisions 0014 and 0017)
 */
export const PRIVATE_PATHS = [ADMIN_PATH, AUTH_PATH, `/api${ME_ROUTE}`];

/** Methods that change nothing, which the origin check of the account routes lets through */
export const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/** Roles of the members (decision 0017): any account, a plugin author, the owner of the site */
export const ROLES = Object.freeze({ member: 'member', author: 'author', owner: 'owner' });

/** Statuses of an account: a suspended member cannot sign in */
export const ACCOUNT_STATUSES = Object.freeze({ active: 'active', suspended: 'suspended' });

/** Name of the session cookie, which the privacy page lists; `__Secure-` prefixes it over HTTPS */
export const SESSION_COOKIE_NAME = 'pb_session';

/** Prefix of the other cookies of Better Auth, such as the state of an OAuth sign-in */
export const AUTH_COOKIE_PREFIX = 'pb';

/** Lifetime of a session: 30 days, renewed while the member comes back */
export const SESSION_LIFETIME_SECONDS = 30 * 24 * 60 * 60;

/** Age after which a request renews the session: once a day at most */
export const SESSION_RENEWAL_SECONDS = 24 * 60 * 60;

/** Lifetime of a sign-in link: it works once, for 15 minutes */
export const SIGN_IN_LINK_LIFETIME_SECONDS = 15 * 60;

/** Path, under the base path of Better Auth, that sends a sign-in link */
export const SIGN_IN_LINK_PATH = '/sign-in/magic-link';

/** Path, under the base path of Better Auth, of the link of a sign-in email */
export const SIGN_IN_LINK_VERIFY_PATH = '/magic-link/verify';

/** Path, under the base path of Better Auth, of the return from GitHub or Google, which `:id` names */
export const OAUTH_CALLBACK_PATH = '/callback/:id';

/**
 * How a session was opened, as `sessions.signInMethod` keeps it: the account settings start the
 * same sign-in again when disconnecting a method needs a recent session (P6 of
 * docs/decisions/0024-design-decisions-of-the-member-accounts.md)
 */
export const SIGN_IN_METHODS = Object.freeze({ github: 'github', google: 'google', email: 'email' });

/** The sign-in methods of a provider, named as Better Auth names the provider */
export const PROVIDER_SIGN_IN_METHODS = Object.freeze([SIGN_IN_METHODS.github, SIGN_IN_METHODS.google]);

/**
 * Column of `accounts` that keeps the name of a GitHub or Google account at its provider: the
 * GitHub login or the Google address, which the account settings show (#326)
 */
export const PROVIDER_LOGIN_FIELD = 'providerLogin';

/**
 * Key under which the GitHub login travels from the profile to getAccountFields, as Better Auth
 * leaves the login out of the user info of GitHub; Better Auth sets no undeclared key on the user
 */
export const GITHUB_LOGIN_KEY = 'githubLogin';

/** Longest name kept for an account at its provider: an address holds up to 320 characters */
export const PROVIDER_LOGIN_MAX_LENGTH = 320;

/**
 * Code of a sign-in refused to a suspended member, which the sign-in page reads in its `error`
 * parameter to tell them why (P2 of docs/decisions/0024-design-decisions-of-the-member-accounts.md)
 */
export const ACCOUNT_SUSPENDED_CODE = 'ACCOUNT_SUSPENDED';

/** Query parameter of the sign-in page that names why a sign-in failed, as Better Auth sets it */
export const SIGN_IN_ERROR_PARAM = 'error';

/** Sign-in links that one IP address may ask for: 10 an hour */
export const SIGN_IN_LINK_IP_LIMIT = Object.freeze({ window: 60 * 60, max: 10 });

/** Requests that one IP address may send to any other sign-in route: 60 a minute */
export const AUTH_IP_LIMIT = Object.freeze({ window: 60, max: 60 });

/** Sign-in emails that one address may receive: 1 a minute and 5 an hour */
export const SIGN_IN_EMAIL_LIMITS = Object.freeze([
	{ windowMs: 60 * 1000, max: 1 },
	{ windowMs: 60 * 60 * 1000, max: 5 }
]);

/** Longest window of SIGN_IN_EMAIL_LIMITS: older sends are deleted */
export const SIGN_IN_EMAIL_RETENTION_MS = 60 * 60 * 1000;

/**
 * Longest window of the rate limits of Better Auth, in milliseconds: an older record of an IP
 * address counts no more, and the daily purge deletes it
 */
export const RATE_LIMIT_RETENTION_MS = Math.max(SIGN_IN_LINK_IP_LIMIT.window, AUTH_IP_LIMIT.window) * 1000;

/** Header in which Cloudflare gives the IP address of the visitor, replacing any value they send */
export const CLIENT_IP_HEADER = 'cf-connecting-ip';

/** Shortest secret of Better Auth: without one, the sign-in routes answer 503 */
export const MIN_AUTH_SECRET_LENGTH = 32;

/** Longest display name of a member, in characters */
export const MAX_DISPLAY_NAME_LENGTH = 50;

/** Largest JSON body of the account routes */
export const MAX_ACCOUNT_BODY = '1kb';

/** Routes of the pedalboards and of the favourites of the member, under ME_ROUTE */
export const BOARDS_ROUTE = '/boards';
export const FAVOURITES_ROUTE = '/favourites';

/** Route, under ME_ROUTE, of the copy of the data of the member */
export const EXPORT_ROUTE = '/export';

/** Name of the file of that copy, as the browser saves it */
export const EXPORT_FILE_NAME = 'pedalboards-data.json';

/** Word that the member types to delete their account, which the request repeats */
export const DELETE_CONFIRMATION = 'DELETE';

/** Longest name of a pedalboard, in characters, as the site limits it (decision 0017) */
export const MAX_BOARD_NAME_LENGTH = 60;

/** Longest description of a pedalboard, in characters */
export const MAX_BOARD_DESCRIPTION_LENGTH = 500;

/** Most pedals of a pedalboard: as many plugins as one list request of the site reads */
export const MAX_BOARD_PEDALS = MAX_PLUGIN_IDS;

/** Most pedalboards of a member, which keeps one account from filling the database */
export const MAX_BOARDS_PER_MEMBER = 100;

/** Most pedalboards of one import, more than the browser keeps */
export const MAX_IMPORTED_BOARDS = 20;

/** Most favourites of a member, as the site limits them */
export const MAX_FAVOURITES = MAX_PLUGIN_IDS;

/** Longest id of a plugin in a pedalboard or the favourites, as the site limits it */
export const MAX_PLUGIN_ID_LENGTH = 100;

/** Largest JSON body of a pedalboard: 100 pedals of the longest ids, with room to spare */
export const MAX_BOARD_BODY = '32kb';

/** Largest JSON body of an import: MAX_IMPORTED_BOARDS pedalboards, and the favourites */
export const MAX_IMPORT_BODY = '512kb';

/** Letters of a public slug: lower case, without those that read alike (l, 1, o, 0) */
export const BOARD_SLUG_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

/** Length of a public slug: 12 of 32 letters give 60 random bits */
export const BOARD_SLUG_LENGTH = 12;

/** Most other public pedalboards of the author that the page of a public board lists */
export const MAX_OTHER_PUBLIC_BOARDS = 6;

/**
 * Start of the path of the page of a public pedalboard on the site, `/b/<slug>`, which the Worker
 * serves with the Open Graph tags of the board (decision 0018)
 */
export const BOARD_PAGE_PATH_START = '/b/';

/** Name of the site, which ends the title of each page as the site writes it */
export const SITE_NAME = 'Pedalboards';

/** Longest description of a link preview, in characters, past which it is cut at a word */
export const MAX_PREVIEW_DESCRIPTION_LENGTH = 200;

/** Route, under ME_ROUTE, of the plugins that the member proposes (#297) */
export const SUBMISSIONS_ROUTE = '/submissions';

/** Roles that may propose plugins: any member, whose first approved proposal makes them an author */
export const PROPOSER_ROLES = Object.freeze([ROLES.member, ROLES.author]);

/** Kinds of a proposal: a new plugin, or changes to a plugin of its author */
export const SUBMISSION_KINDS = Object.freeze({ new: 'new', update: 'update' });

/** Statuses of a proposal, as the submissions table keeps them */
export const SUBMISSION_STATUSES = Object.freeze({
	pending: 'pending',
	changesRequested: 'changes_requested',
	approved: 'approved',
	rejected: 'rejected'
});

/** Statuses of a proposal that its author may still change, send again or withdraw */
export const OPEN_SUBMISSION_STATUSES = Object.freeze([SUBMISSION_STATUSES.pending, SUBMISSION_STATUSES.changesRequested]);

/**
 * Most proposals that a member keeps in review or answered without approval, with their pictures:
 * deleting a rejected one makes room
 */
export const MAX_KEPT_SUBMISSIONS = 10;

/** Prefix of the keys of the proposed pictures in the R2 bucket, which no public route serves */
export const SUBMISSION_IMAGE_KEY_PREFIX = 'submissions/';

/** Longest text of a proposed plugin, in characters, by field, the description aside */
export const MAX_PROPOSED_TEXT_LENGTHS = Object.freeze({
	name: 60,
	label: 40,
	brand: 40,
	version: 30,
	uri: 300,
	officialUrl: 300,
	licence: 80,
	package: 60,
	authorName: 60,
	authorAvatarUrl: 300,
	category: 30,
	controlName: 40
});

/** Longest description of a proposed plugin, in characters */
export const MAX_PROPOSED_DESCRIPTION_LENGTH = 2000;

/** Most categories of a proposed plugin */
export const MAX_PROPOSED_CATEGORIES = 8;

/** Most controls of a proposed plugin */
export const MAX_PROPOSED_CONTROLS = 64;

/** Decisions of the owner on a proposal in review (#298) */
export const DECISIONS = Object.freeze({ approve: 'approve', askChanges: 'ask_changes', reject: 'reject' });

/** Status that each decision gives its proposal */
export const DECISION_STATUSES = Object.freeze({
	[DECISIONS.approve]: SUBMISSION_STATUSES.approved,
	[DECISIONS.askChanges]: SUBMISSION_STATUSES.changesRequested,
	[DECISIONS.reject]: SUBMISSION_STATUSES.rejected
});

/** Decisions that need a note of the owner, which the author reads */
export const DECISIONS_WITH_NOTE = Object.freeze([DECISIONS.askChanges, DECISIONS.reject]);

/** Longest note of the owner on a proposal, in characters */
export const MAX_DECISION_NOTE_LENGTH = 1000;

/** Largest body of a decision: the decision, the note and the date of the version reviewed */
export const MAX_DECISION_BODY = '8kb';

/**
 * Actions of the log of the owner (migrations/0007_create_admin_log.sql and
 * 0008_hide_boards.sql): the decisions on the proposals, the changes of the role and the status of
 * a member, then a public pedalboard hidden and shown again
 */
export const LOG_ACTIONS = Object.freeze({
	approve: DECISIONS.approve,
	askChanges: DECISIONS.askChanges,
	reject: DECISIONS.reject,
	makeAuthor: 'make_author',
	removeAuthor: 'remove_author',
	suspend: 'suspend',
	restore: 'restore',
	hideBoard: 'hide_board',
	showBoard: 'show_board'
});

/** Route, under ADMIN_ROUTE, of the proposals that the owner reviews */
export const REVIEW_ROUTE = '/submissions';

/** Route, under ADMIN_ROUTE, of the members */
export const MEMBERS_ROUTE = '/members';

/** Roles that the owner may give a member from the admin: never the owner role */
export const GRANTABLE_ROLES = Object.freeze([ROLES.member, ROLES.author]);

/** Most members that the list of the admin gives at once, the owner first, then by sign-up */
export const MAX_LISTED_MEMBERS = 200;

/** Most hidden pedalboards that the list of the admin gives at once, the last hidden first */
export const MAX_LISTED_HIDDEN_BOARDS = 200;

/** Longest search of the members, in characters */
export const MAX_MEMBER_QUERY_LENGTH = 100;

/** Largest body of a change of a member: a role or a status */
export const MAX_MEMBER_BODY = '8kb';

/**
 * Longest reason of the owner for suspending a member, in characters, which the member reads: as
 * long as the reason for hiding a pedalboard, since both windows ask for one (#333)
 */
export const MAX_SUSPENSION_REASON_LENGTH = 500;

/** Route, under ADMIN_ROUTE, of the public pedalboards that the owner hides (#334) */
export const HIDDEN_BOARDS_ROUTE = '/boards';

/** Longest reason of the owner for hiding a pedalboard, in characters, which its author reads */
export const MAX_HIDING_REASON_LENGTH = 500;

/** Largest body of a change of a hidden pedalboard: whether it is hidden, and the reason */
export const MAX_HIDING_BODY = '8kb';

/** Address where a member appeals a decision of the owner, as the legal pages of the site give it */
export const CONTACT_ADDRESS = 'contact@issoufi.fr';

/** Address of the API of Resend, which sends the emails of the accounts (decision 0017) */
export const RESEND_API_URL = 'https://api.resend.com/emails';

/**
 * Colors of the emails, those of the light theme of the site (tokens.css of the site): most mail
 * apps show a light page, and some turn a dark one into a light one badly.
 */
export const EMAIL_COLORS = Object.freeze({
	page: '#F5F4F0',
	card: '#FFFFFF',
	line: '#E4E2DC',
	text: '#17171A',
	muted: '#5E5E66',
	accent: '#FFB224',
	onAccent: '#1A1206'
});

/** Fonts of the emails, those of the site first, then the ones of the system without them */
export const EMAIL_FONTS = Object.freeze({
	body: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
	display: "'Space Grotesk', system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
});

/** Page of a plugin on the site, before its id */
export const SITE_PLUGIN_PATH = '/plugin';

/** Page of the site that lists the pedalboards of the signed-in member */
export const SITE_MY_BOARDS_PATH = '/me/boards';

/** Sign-in page of the site */
export const SITE_SIGN_IN_PATH = '/signin';

/** Author space of the admin: the plugins and the proposals of a member */
export const ADMIN_MY_PLUGINS_PATH = '/my-plugins';

/** Page of the admin where a member fixes an open proposal, before its id */
export const ADMIN_PROPOSAL_PATH = '/my-plugins/proposals';

/**
 * Messages of the API responses, in English. The CMS shows the message of an error response as it
 * comes, and no client matches on their wording: match on the status instead.
 */
export const MESSAGES = {
	pluginsCount: 'plugins count',
	pluginsFound: 'plugins found',
	facetsFound: 'plugin facets',
	pluginFound: 'plugin details',
	pluginNotFound: 'plugin not found',
	pluginCreated: 'plugin created',
	pluginUpdated: 'plugin updated',
	pluginDeleted: 'plugin deleted',
	pluginExists: 'a plugin with this name already exists',
	imageNotFound: 'image not found',
	ownerFound: 'signed-in owner',
	memberFound: 'signed-in member',
	memberUpdated: 'account updated',
	memberExported: 'data of the member',
	memberDeleted: 'account deleted',
	ownerAccountKept: 'the account of the owner cannot be deleted',
	boardsFound: 'pedalboards of the member',
	boardFound: 'pedalboard',
	boardCreated: 'pedalboard created',
	boardUpdated: 'pedalboard updated',
	boardDeleted: 'pedalboard deleted',
	boardNotFound: 'pedalboard not found',
	boardsImported: 'pedalboards imported',
	boardHiddenByOwner: 'the owner hid this pedalboard: its visibility cannot change',
	boardOfOwnerFound: 'pedalboard, as the owner sees it',
	boardHidden: 'pedalboard hidden',
	boardShown: 'pedalboard shown again',
	hiddenBoardsFound: 'hidden pedalboards',
	ownBoardUnchanged: 'make your own pedalboard private instead',
	favouritesFound: 'favourites of the member',
	favouriteAdded: 'favourite added',
	favouriteRemoved: 'favourite removed',
	favouritesImported: 'favourites imported',
	submissionsFound: 'plugins and proposals of the member',
	submissionCreated: 'proposal sent for review',
	submissionUpdated: 'proposal sent again for review',
	submissionDeleted: 'proposal deleted',
	submissionNotFound: 'proposal not found',
	submissionOpen: 'a proposal for this plugin is already in review',
	submissionClosed: 'this proposal can no longer change',
	pluginOfAnotherMember: 'you can only propose changes to your own plugins',
	reviewQueueFound: 'proposals to review',
	reviewCountsFound: 'counts of the proposals',
	reviewFound: 'proposal to review',
	submissionDecided: 'decision saved',
	submissionNotPending: 'this proposal is not waiting for a decision',
	submissionChanged: 'the author sent a new version of this proposal: open it again',
	authorSuspended: 'the author of this proposal is suspended: restore their account first',
	pluginGone: 'the plugin of this proposal is gone or credited to someone else',
	submissionImageMissing: 'the picture of this proposal is missing',
	membersFound: 'members',
	memberChanged: 'member updated',
	memberNotFound: 'member not found',
	ownerUnchanged: 'the account of the owner cannot change here',
	limitReached: 'this account holds as many as it can',
	signInToContinue: 'sign in to continue',
	roleRequired: 'your account cannot do this',
	accountSuspended: 'this account is suspended',
	accountsNotSetUp: 'accounts are not set up yet',
	otherSiteRefused: 'requests from other sites are refused',
	tooManySignInEmails: 'too many sign-in emails for this address, try again later',
	invalidInput: 'invalid parameters',
	databaseError: 'database connection error',
	routeNotFound: 'unknown route',
	internalError: 'internal server error'
};
