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
	category: 'EXISTS (SELECT 1 FROM json_each(plugins.categories) WHERE value = ? COLLATE NOCASE)'
};

/**
 * Most values of one facet parameter. The seed holds 16 brands and 18 categories, and two full
 * facets with the searched texts, the limit and the offset stay under the 100 bound parameters
 * that D1 takes in one query.
 */
export const MAX_FACET_VALUES = 32;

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
 * Orders of the plugin lists, by value of the `orderby` parameter. Each compares the texts whatever
 * the case of ASCII letters, and ends on the id, so that pages never overlap. Sorted by brand or by
 * first category, the plugins without one, or with an empty one, come last.
 */
export const PLUGIN_ORDERS = {
	label: 'ORDER BY label COLLATE NOCASE, id',
	'label-desc': 'ORDER BY label COLLATE NOCASE DESC, id DESC',
	brand: "ORDER BY brand = '', brand COLLATE NOCASE, label COLLATE NOCASE, id",
	category: `ORDER BY IFNULL(json_extract(categories, '$[0]'), '') = '',
		json_extract(categories, '$[0]') COLLATE NOCASE, label COLLATE NOCASE, id`
};

/** Query parameter that picks the order of a list, one of the keys of PLUGIN_ORDERS */
export const ORDER_PARAMETER = 'orderby';

/** Order of a list when the request names none: by the printed label */
export const DEFAULT_PLUGIN_ORDER = 'label';

/** Order of the plugin lists by default: by the printed label whatever the case, then by id */
export const PLUGIN_ORDER_BY = PLUGIN_ORDERS[DEFAULT_PLUGIN_ORDER];

/** Columns that the write routes may set: the id, the stability flag and the image size stay as they are */
export const PLUGIN_WRITABLE_COLUMNS = [
	'name',
	'label',
	'brand',
	'description',
	'uri',
	'version',
	'pedalboardCount',
	'screenshotUrl',
	'author',
	'categories',
	'controlPorts'
];

/** Columns that hold JSON text */
export const PLUGIN_JSON_COLUMNS = ['author', 'categories', 'controlPorts'];

/** Prefix of the keys of the plugin images in the R2 bucket of the local entry */
export const PLUGIN_IMAGE_KEY_PREFIX = 'plugins/';

/** Route, under /api, that serves the plugin images in the local entry */
export const PLUGIN_IMAGE_ROUTE = '/images';

/** Types of the images that the CMS may upload. SVG is left out: it can run scripts */
export const PLUGIN_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

/** Largest uploaded image: 5 MiB, below MAX_FORM_BYTES */
export const MAX_PLUGIN_IMAGE_BYTES = 5 * 1024 * 1024;

/** Largest multipart form that the write routes read: room for the largest image and the text fields */
export const MAX_FORM_BYTES = 6 * 1024 * 1024;

/** Lowest and highest HTTP statuses of a client error, which body-parser gives a bad body */
export const CLIENT_ERROR_STATUS = { min: 400, max: 499 };

/** Headers that let the CMS and the preview deployments of the frontend call the API */
export const CORS_HEADERS = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET',
	'Access-Control-Allow-Headers': 'Origin, X-Requested-With, Content-Type, Accept, Authorization'
};

/** Methods that the CMS may send to the local entry, which serves the write routes */
export const WRITE_CORS_METHODS = 'GET, POST, PUT, DELETE, OPTIONS';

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
	invalidInput: 'invalid parameters',
	databaseError: 'database connection error',
	routeNotFound: 'unknown route',
	internalError: 'internal server error'
};
