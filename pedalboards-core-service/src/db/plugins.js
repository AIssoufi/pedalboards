import {
	PLUGIN_FACET_CONDITIONS,
	PLUGIN_FACET_QUERIES,
	PLUGIN_FILTER_CONDITIONS,
	PLUGIN_ID_CONDITION,
	PLUGIN_ORDER_BY,
	PLUGIN_ORDERS
} from '../constants.js';
import { DatabaseError } from '../errors.js';
import { createLikePattern } from '../utils/filters.js';
import { isPluginOrder } from '../utils/plugin-order.js';

/**
 * Builds the condition of a plugin search: a plugin matches when one of the filtered fields
 * contains its searched text, whatever the case of ASCII letters.
 *
 * @param {Record<string, string>} filters - Searched text of each field, read by parseFilters.
 * @returns {{ condition: string, params: string[] } | null} The condition and its bound LIKE
 * patterns, null without filters.
 */
const buildSearchCondition = filters => {
	const entries = Object.entries(filters);
	if (!entries.length) {
		return null;
	}
	return {
		condition: entries.map(([field]) => PLUGIN_FILTER_CONDITIONS[field]).join(' OR '),
		params: entries.map(([, text]) => createLikePattern(text))
	};
};

/**
 * Builds the condition of one facet: a plugin matches when it has one of the values.
 *
 * @param {Object} params
 * @param {string} params.facet - Key of PLUGIN_FACET_CONDITIONS, such as `brand`.
 * @param {string[]} params.values - Values of the facet, read by parseFacetFilters.
 * @returns {{ condition: string, params: string[] }} The condition and its bound values.
 */
const buildFacetCondition = ({ facet, values }) => ({
	condition: values.map(() => PLUGIN_FACET_CONDITIONS[facet]).join(' OR '),
	params: values
});

/**
 * Tells whether an entry of the facets keeps some plugins: a known facet with at least one value.
 *
 * @param {[string, unknown]} entry - Facet and its values.
 * @returns {boolean} True when the entry gives a condition.
 */
const isUsableFacet = ([facet, values]) => (
	Object.hasOwn(PLUGIN_FACET_CONDITIONS, facet) && Array.isArray(values) && values.length > 0
);

/**
 * Builds the condition of the ids: a plugin matches when it has one of them. The ids are bound as
 * one JSON array, whatever their number.
 *
 * @param {unknown} ids - Ids of the plugins, read by parsePluginIds.
 * @returns {{ condition: string, params: string[] } | null} The condition and its bound JSON
 * array, null without ids.
 */
const buildIdCondition = ids => {
	if (!Array.isArray(ids) || !ids.length) {
		return null;
	}
	return { condition: PLUGIN_ID_CONDITION, params: [JSON.stringify(ids)] };
};

/**
 * Builds the WHERE clause of a plugin list: the plugins that match the search, if any, each
 * facet, if any, and the ids, if any. The search matches when one of its fields holds its text; a
 * facet matches when the plugin has one of its values, and the ids when the plugin has one of
 * them; they must all match.
 *
 * @param {Object} params
 * @param {Record<string, string>} [params.filters] - Searched text of each field, read by parseFilters.
 * @param {Record<string, string[]>} [params.facets] - Values of each facet, read by parseFacetFilters.
 * @param {string[]} [params.ids] - Ids of the plugins to keep, read by parsePluginIds.
 * @returns {{ clause: string, params: string[] }} The clause, empty without filters, facets nor
 * ids, and its bound values.
 * @example
 * buildPluginWhere({ filters: { name: 'gate' }, facets: { brand: ['MDA', 'TAP'] } });
 * // { clause: "WHERE (name LIKE ? ESCAPE '\\') AND (brand = ? COLLATE NOCASE OR brand = ? COLLATE NOCASE)",
 * //   params: ['%gate%', 'MDA', 'TAP'] }
 */
export const buildPluginWhere = ({ filters = {}, facets = {}, ids = [] } = {}) => {
	const facetConditions = Object.entries(facets)
		.filter(isUsableFacet)
		.map(([facet, values]) => buildFacetCondition({ facet, values }));
	const parts = [buildSearchCondition(filters), ...facetConditions, buildIdCondition(ids)].filter(Boolean);
	if (!parts.length) {
		return { clause: '', params: [] };
	}
	return {
		clause: `WHERE ${parts.map(({ condition }) => `(${condition})`).join(' AND ')}`,
		params: parts.flatMap(part => part.params)
	};
};

/**
 * Gives the ORDER BY clause of an order of the plugin lists.
 *
 * @param {unknown} order - Key of PLUGIN_ORDERS, read by parsePluginOrder.
 * @returns {string} Its clause, or the default one for any other value: a text of the request
 * never reaches the SQL.
 */
export const toOrderByClause = order => (isPluginOrder(order) ? PLUGIN_ORDERS[order] : PLUGIN_ORDER_BY);

/** Columns of the plugins table that the API never gives: the member credited with a plugin */
const PRIVATE_PLUGIN_COLUMNS = ['memberId'];

/**
 * Tells whether a column of the plugins table may reach a response of the API.
 *
 * @param {[string, unknown]} entry - Column and its value.
 * @returns {boolean} Whether it is not one of PRIVATE_PLUGIN_COLUMNS.
 */
const isPublicColumn = ([column]) => !PRIVATE_PLUGIN_COLUMNS.includes(column);

/**
 * Turns a row of the plugins table into the plugin that the API returns.
 *
 * @param {Record<string, unknown>} row - Row read from D1.
 * @returns {Record<string, unknown>} The plugin, with its id in `_id`, its JSON columns parsed, and
 *   without the member credited with it. A row without stored copies of its image gives none, and
 *   one whose systems are not known gives null.
 */
export const toPlugin = ({
	id, screenshotCopies = '[]', systems = null, author, categories, controlPorts, stable, ...fields
}) => ({
	_id: id,
	...Object.fromEntries(Object.entries(fields).filter(isPublicColumn)),
	screenshotCopies: JSON.parse(screenshotCopies),
	systems: systems === null ? null : JSON.parse(systems),
	author: JSON.parse(author),
	categories: JSON.parse(categories),
	controlPorts: JSON.parse(controlPorts),
	stable: Boolean(stable)
});

/**
 * Runs D1 queries, turning their failure into a DatabaseError.
 *
 * @template T
 * @param {() => Promise<T>} runQueries - Function that queries D1.
 * @returns {Promise<T>} The result of the queries.
 * @throws {DatabaseError} When D1 fails.
 */
export const queryDatabase = async runQueries => {
	try {
		return await runQueries();
	} catch (error) {
		throw new DatabaseError('D1 query failed', { cause: error });
	}
};

/**
 * Reads one page of the plugins matching the filters, the facets and the ids, in the given order
 * across all the pages.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {number} params.page - Page, from 1.
 * @param {number} params.pageSize - Number of plugins per page.
 * @param {Record<string, string>} params.filters - Searched text of each field.
 * @param {Record<string, string[]>} [params.facets] - Values of each facet. @default {}
 * @param {string[]} [params.ids] - Ids of the plugins to keep. @default []
 * @param {string} [params.order] - Key of PLUGIN_ORDERS. @default DEFAULT_PLUGIN_ORDER
 * @returns {Promise<{ data: Object[], count: number }>} The plugins of the page and the number of matching plugins.
 */
export const findPluginPage = ({ db, page, pageSize, filters, facets, ids, order }) => queryDatabase(async () => {
	const { clause, params } = buildPluginWhere({ filters, facets, ids });
	const [countResult, pageResult] = await db.batch([
		db.prepare(`SELECT COUNT(*) AS count FROM plugins ${clause}`).bind(...params),
		db.prepare(`SELECT * FROM plugins ${clause} ${toOrderByClause(order)} LIMIT ? OFFSET ?`)
			.bind(...params, pageSize, (page - 1) * pageSize)
	]);
	return { data: pageResult.results.map(toPlugin), count: countResult.results[0].count };
});

/**
 * Counts the plugins matching the filters.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {Record<string, string>} params.filters - Searched text of each field.
 * @returns {Promise<number>} The number of matching plugins.
 */
export const countPlugins = ({ db, filters }) => queryDatabase(async () => {
	const { clause, params } = buildPluginWhere({ filters });
	return db.prepare(`SELECT COUNT(*) AS count FROM plugins ${clause}`).bind(...params).first('count');
});

/**
 * Counts the plugins of the library credited to a member, which the account settings give an
 * author.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {string} params.memberId - Id of the member.
 * @returns {Promise<number>} The number of their plugins, 0 without any.
 * @throws {DatabaseError} When D1 fails.
 */
export const countMemberPlugins = ({ db, memberId }) => queryDatabase(async () => (
	db.prepare('SELECT COUNT(*) AS count FROM plugins WHERE memberId = ?').bind(memberId).first('count')
));

/**
 * Reads the facets of the plugins: each brand and each category, with the number of plugins that
 * have it, sorted by name whatever the case of ASCII letters. An empty brand or category is left
 * out.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @returns {Promise<{ brands: { name: string, count: number }[], categories: { name: string, count: number }[] }>}
 * The facets.
 */
export const findPluginFacets = ({ db }) => queryDatabase(async () => {
	const [brandResult, categoryResult] = await db.batch([
		db.prepare(PLUGIN_FACET_QUERIES.brands),
		db.prepare(PLUGIN_FACET_QUERIES.categories)
	]);
	return { brands: brandResult.results, categories: categoryResult.results };
});

/**
 * Reads one plugin.
 *
 * @param {Object} params
 * @param {D1Database} params.db - Database of the plugins.
 * @param {string} params.id - Id of the plugin.
 * @returns {Promise<Object | null>} The plugin, or null when no plugin has this id.
 */
export const findPluginById = ({ db, id }) => queryDatabase(async () => {
	const row = await db.prepare('SELECT * FROM plugins WHERE id = ?').bind(id).first();
	return row && toPlugin(row);
});
