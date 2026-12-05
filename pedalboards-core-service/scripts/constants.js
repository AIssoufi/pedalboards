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
 * Code of the local entry, whose fixed identity opens the admin routes without Access: none of it
 * may ship in the deployed Worker
 */
export const LOCAL_ONLY_MARKERS = ['createLocalApp', 'useLocalIdentity', 'owner of the local API'];

/**
 * Code of the identity check of Cloudflare Access, which the deployed Worker must hold, since it
 * ships the admin routes (decision 0014)
 */
export const ACCESS_CHECK_MARKERS = ['createAccessCheck', 'Cf-Access-Jwt-Assertion', '/cdn-cgi/access/certs'];

/**
 * Code of the session and origin checks of the account routes, which the deployed Worker must hold,
 * since it ships the sign-in of the members (decision 0017)
 */
export const ACCOUNT_CHECK_MARKERS = ['createSessionCheck', 'createOriginCheck', 'requests from other sites are refused'];
