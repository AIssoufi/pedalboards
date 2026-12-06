/** Plugins that seed the database */
export const SEED_DATA_URL = new URL('../data/plugins.json', import.meta.url);

/** Migration that inserts the seed plugins, written by generate-seed-migration.js */
export const SEED_MIGRATION_URL = new URL('../migrations/0002_seed_plugins.sql', import.meta.url);

/** Columns of the plugins table, in the order of the generated INSERT statements */
export const PLUGIN_COLUMNS = [
	'id',
	'name',
	'label',
	'brand',
	'description',
	'uri',
	'version',
	'stable',
	'pedalboardCount',
	'screenshotUrl',
	'thumbnailUrl',
	'imageWidth',
	'imageHeight',
	'author',
	'categories',
	'controlPorts'
];

/** Bundle of the Worker, written by `pnpm build` */
export const WORKER_BUNDLE_URL = new URL('../dist/index.js', import.meta.url);

/**
 * Code of the local entry, whose fixed member opens the admin and account routes without a
 * sign-in: none of it may ship in the deployed Worker
 */
export const LOCAL_ONLY_MARKERS = ['createLocalApp', 'createLocalMemberCheck', '@local.test'];

/**
 * Code of the role check, which the deployed Worker must hold, since it ships the admin routes of
 * the owner (decision 0017)
 */
export const ROLE_CHECK_MARKERS = ['createRoleCheck', 'your account cannot do this'];

/**
 * Code of the session and origin checks of the account routes, which the deployed Worker must hold,
 * since it ships the sign-in of the members (decision 0017)
 */
export const ACCOUNT_CHECK_MARKERS = ['createSessionCheck', 'createOriginCheck', 'requests from other sites are refused'];
