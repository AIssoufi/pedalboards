import { PLUGIN_FORMATS, PLUGIN_PRICES } from '../src/constants.js';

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

/**
 * Folder of the resized copies of the seed screenshots, which the Worker serves as static assets
 * under /api/screenshots (decision 0020)
 */
export const SCREENSHOT_COPIES_DIRECTORY_URL = new URL('../public/api/screenshots/', import.meta.url);

/** List of the copies of each seed screenshot, by its address, which the API reads */
export const SCREENSHOT_COPIES_LIST_URL = new URL('../data/screenshot-copies.json', import.meta.url);

/**
 * Widths of the copies of each screenshot, in pixels: the cards show the pedals about 200 pixels
 * wide at most, and twice as many pixels serve the screens of twice the density. A screenshot
 * narrower than a width gets its own width instead, never an enlarged copy
 */
export const SCREENSHOT_COPY_WIDTHS = [200, 400];

/**
 * Quality of the WebP copies, from 0 to 100: every copy of 200 pixels stays well under
 * MAX_NARROW_COPY_BYTES, and the edges of the knobs and the printed names look as on the PNG files
 */
export const SCREENSHOT_COPY_QUALITY = 85;

/** Widest copy that must weigh under MAX_NARROW_COPY_BYTES: the one that the cards show at 1x */
export const NARROW_COPY_WIDTH = 200;

/** Heaviest copy of at most NARROW_COPY_WIDTH pixels: 30 KB, the aim of PEDAL-69 */
export const MAX_NARROW_COPY_BYTES = 30 * 1024;

/** Characters of the SHA-256 of a copy in its file name, so that a new copy gets a new address */
export const COPY_HASH_LENGTH = 8;

/** Values that data/plugin-facts.json gives for each plugin, each with its proof or its reason */
export const FACT_FIELDS = ['officialUrl', 'systems', 'price', 'licence', 'package'];

/** Systems that data/plugin-facts.json may name */
export const FACT_SYSTEMS = Object.keys(PLUGIN_FORMATS);

/** Formats that data/plugin-facts.json may give for a system */
export const FACT_FORMATS = [...new Set(Object.values(PLUGIN_FORMATS).flat())];

/** Prices that data/plugin-facts.json may give, never an amount */
export const FACT_PRICES = PLUGIN_PRICES;
