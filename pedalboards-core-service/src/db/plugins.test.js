import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
	PLUGIN_FACET_CONDITIONS,
	PLUGIN_FILTER_CONDITIONS,
	PLUGIN_ID_CONDITION,
	PLUGIN_ORDER_BY,
	PLUGIN_ORDERS
} from '../constants.js';
import { insertPlugin } from './plugin-writes.js';
import {
	buildPluginWhere,
	countMemberPlugins,
	findPluginFacets,
	findPluginPage,
	toOrderByClause,
	toPlugin
} from './plugins.js';

const { DB: db } = env;

// Same label whatever the case, and no ASCII order between the ids and the case. The tests share the
// local D1, so they remove these plugins afterwards
const TIED_PLUGINS = [
	{ id: 'tied-c', name: 'Tied C', label: 'Tied Label' },
	{ id: 'tied-a', name: 'Tied A', label: 'TIED LABEL' },
	{ id: 'tied-b', name: 'Tied B', label: 'tied label' }
];
const TIED_IDS_IN_ORDER = ['tied-a', 'tied-b', 'tied-c'];
const TIED_FILTERS = { label: 'tied label' };

// Plugins that their cards title by another text than a plain label: the name when the label is
// empty or made of spaces, the generic title when both are blank. A name with a label sorts nowhere
const NO_LABEL_PLUGIN = { id: 'untitled-1', name: 'Zebra Drive' };
const SPACES_LABEL_PLUGIN = { id: 'untitled-2', name: 'middle Drive', label: '   ' };
const UNNAMED_PLUGIN = { id: 'untitled-3', name: '  ', label: '' };
const LABELLED_PLUGIN = { id: 'untitled-4', name: 'AAA Drive', label: 'Zebra Eater' };
const SPACED_LABEL_PLUGIN = { id: 'untitled-5', name: 'Spaced Drive', label: '  Nectar' };
const UNTITLED_PLUGINS = [
	NO_LABEL_PLUGIN, SPACES_LABEL_PLUGIN, UNNAMED_PLUGIN, LABELLED_PLUGIN, SPACED_LABEL_PLUGIN
];
const UNTITLED_FILTERS = { id: 'untitled-' };
// middle Drive, Nectar, Unnamed plugin, Zebra Drive, Zebra Eater
const UNTITLED_IDS_IN_ORDER = ['untitled-2', 'untitled-5', 'untitled-3', 'untitled-1', 'untitled-4'];
const WHOLE_LIST_PAGE_SIZE = 10;
const TEST_PLUGINS = [...TIED_PLUGINS, ...UNTITLED_PLUGINS];

/**
 * Reads the whole list page by page, as a visitor who loads each page does.
 *
 * @param {string} order - Key of PLUGIN_ORDERS.
 * @returns {Promise<Object[]>} The plugins, in the order of the pages.
 */
const readWholeList = async order => {
	const readPage = page => findPluginPage({ db, page, pageSize: WHOLE_LIST_PAGE_SIZE, filters: {}, order });
	const first = await readPage(1);
	const pageCount = Math.ceil(first.count / WHOLE_LIST_PAGE_SIZE);
	const others = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) => readPage(index + 2)));
	return [first, ...others].flatMap(({ data }) => data);
};

/** Gives the title that the card of a plugin shows, in one case as COLLATE NOCASE compares it */
const toSortedTitle = ({ label, name }) => (label.trim() || name.trim() || 'Unnamed plugin').toLowerCase();

describe('buildPluginWhere', () => {
	it('gives no clause without filters nor facets', () => {
		expect(buildPluginWhere({})).toEqual({ clause: '', params: [] });
		expect(buildPluginWhere()).toEqual({ clause: '', params: [] });
		expect(buildPluginWhere({ filters: {}, facets: {} })).toEqual({ clause: '', params: [] });
	});

	it('joins the conditions of the filtered fields with OR, in the order of their patterns', () => {
		expect(buildPluginWhere({ filters: { brand: 'mda', categories: 'Delay' } })).toEqual({
			clause: `WHERE (${PLUGIN_FILTER_CONDITIONS.brand} OR ${PLUGIN_FILTER_CONDITIONS.categories})`,
			params: ['%mda%', '%Delay%']
		});
	});

	it('binds the searched text as an escaped pattern, never in the SQL', () => {
		const { clause, params } = buildPluginWhere({ filters: { name: "50%' OR 1=1 --" } });

		expect(clause).not.toContain('OR 1=1');
		expect(params).toEqual(["%50\\%' OR 1=1 --%"]);
	});

	it('joins the values of one facet with OR', () => {
		expect(buildPluginWhere({ facets: { brand: ['MDA', 'TAP'] } })).toEqual({
			clause: `WHERE (${PLUGIN_FACET_CONDITIONS.brand} OR ${PLUGIN_FACET_CONDITIONS.brand})`,
			params: ['MDA', 'TAP']
		});
	});

	it('requires the search and every facet, with their values in the order of the clause', () => {
		const { clause, params } = buildPluginWhere({
			filters: { name: 'gate' },
			facets: { brand: ['MDA'], category: ['Dynamics', 'Gate'] }
		});

		expect(clause).toBe(`WHERE (${PLUGIN_FILTER_CONDITIONS.name}) AND (${PLUGIN_FACET_CONDITIONS.brand}) AND (`
			+ `${PLUGIN_FACET_CONDITIONS.category} OR ${PLUGIN_FACET_CONDITIONS.category})`);
		expect(params).toEqual(['%gate%', 'MDA', 'Dynamics', 'Gate']);
	});

	it('binds the values of a facet as they are, never in the SQL', () => {
		const { clause, params } = buildPluginWhere({ facets: { brand: ["MDA' OR 1=1 --"] } });

		expect(clause).not.toContain('OR 1=1');
		expect(params).toEqual(["MDA' OR 1=1 --"]);
	});

	it.each([
		['an unknown facet', { categories: ['Delay'] }],
		['a facet without a value', { brand: [] }],
		['a facet whose values are not a list', { brand: 'MDA' }],
		['the name of the Object prototype', { constructor: ['x'] }]
	])('leaves out %s', (_, facets) => {
		expect(buildPluginWhere({ facets })).toEqual({ clause: '', params: [] });
	});

	it('binds every id as one JSON array, after the search and the facets', () => {
		expect(buildPluginWhere({
			filters: { name: 'gate' },
			facets: { brand: ['MDA'] },
			ids: ['abgate', "x' OR 1=1 --"]
		})).toEqual({
			clause: `WHERE (${PLUGIN_FILTER_CONDITIONS.name}) AND (${PLUGIN_FACET_CONDITIONS.brand}) AND (${PLUGIN_ID_CONDITION})`,
			params: ['%gate%', 'MDA', '["abgate","x\' OR 1=1 --"]']
		});
	});

	it.each([
		['no id', []],
		['ids that are not a list', 'abgate'],
		['null', null]
	])('leaves out %s', (_, ids) => {
		expect(buildPluginWhere({ ids })).toEqual({ clause: '', params: [] });
	});
});

describe('countMemberPlugins', () => {
	it.each([['a member without plugins', 'no-such-member'], ['an empty id', '']])('counts none for %s', async (description, memberId) => {
		await expect(countMemberPlugins({ db, memberId })).resolves.toBe(0);
	});

	it('rejects with a database error when D1 fails', async () => {
		const brokenDb = { prepare: () => { throw new Error('D1 down'); } };

		await expect(countMemberPlugins({ db: brokenDb, memberId: 'member-1' })).rejects.toThrow();
	});
});

describe('toOrderByClause', () => {
	it.each(Object.entries(PLUGIN_ORDERS))('gives the clause of the order "%s"', (order, clause) => {
		expect(toOrderByClause(order)).toBe(clause);
	});

	it.each([undefined, '', 'LABEL', 'name; DROP TABLE plugins', '__proto__', null, ['brand']])(
		'gives the order by label for %j',
		order => {
			expect(toOrderByClause(order)).toBe(PLUGIN_ORDER_BY);
		}
	);

	it('ends every order on the id, so that pages never overlap', () => {
		Object.values(PLUGIN_ORDERS).forEach(clause => expect(clause).toMatch(/\bid( DESC)?$/));
	});
});

describe('toPlugin', () => {
	it('gives the id as _id, parses the JSON columns, turns stable into a boolean, and gives neither copies nor systems to a row without', () => {
		const row = {
			id: 'mda-overdrive',
			name: 'MDA Overdrive',
			stable: 1,
			author: '{"name":"MDA"}',
			categories: '["Distortion"]',
			controlPorts: '[{"name":"Drive","min":0,"max":1,"default":0}]'
		};

		expect(toPlugin(row)).toEqual({
			_id: 'mda-overdrive',
			name: 'MDA Overdrive',
			stable: true,
			screenshotCopies: [],
			systems: null,
			author: { name: 'MDA' },
			categories: ['Distortion'],
			controlPorts: [{ name: 'Drive', min: 0, max: 1, default: 0 }]
		});
	});

	it('parses the copies of an uploaded image that the row holds', () => {
		const copies = [{ url: 'https://pedalboards.issoufi.fr/api/images/a/copies/200?v=1', width: 200 }];
		const row = {
			id: 'a', screenshotCopies: JSON.stringify(copies), author: '{}', categories: '[]', controlPorts: '[]'
		};

		expect(toPlugin(row).screenshotCopies).toEqual(copies);
	});

	it('gives the published facts that the row holds, with the systems parsed', () => {
		const facts = { officialUrl: 'https://example.com/a', price: 'free', licence: 'ISC', package: 'A Suite' };
		const systems = { linux: ['lv2', 'vst3'], macos: [] };
		const row = {
			id: 'a', ...facts, systems: JSON.stringify(systems), author: '{}', categories: '[]', controlPorts: '[]'
		};

		expect(toPlugin(row)).toMatchObject({ ...facts, systems });
	});

	it('gives null for each fact that is not known', () => {
		const facts = { officialUrl: null, systems: null, price: null, licence: null, package: null };
		const row = { id: 'a', ...facts, author: '{}', categories: '[]', controlPorts: '[]' };

		expect(toPlugin(row)).toMatchObject(facts);
	});

	it('turns a stable column of 0 into false', () => {
		const row = { id: 'a', stable: 0, author: '{}', categories: '[]', controlPorts: '[]' };

		expect(toPlugin(row).stable).toBe(false);
	});

	it.each(['member-1', null])('never gives the member credited with the plugin: %s', memberId => {
		const row = { id: 'a', name: 'A', stable: 1, author: '{}', categories: '[]', controlPorts: '[]', memberId };

		expect(toPlugin(row)).not.toHaveProperty('memberId');
		expect(toPlugin(row).name).toBe('A');
	});
});

describe('findPluginPage', () => {
	beforeEach(async () => {
		await Promise.all(TEST_PLUGINS.map(plugin => insertPlugin({ db, plugin })));
	});

	afterEach(async () => {
		const ids = TEST_PLUGINS.map(plugin => plugin.id);
		await db.prepare(`DELETE FROM plugins WHERE id IN (${ids.map(() => '?').join(', ')})`).bind(...ids).run();
	});

	it('orders labels that only differ by their case by id, so the pages neither overlap nor skip one', async () => {
		const pages = await Promise.all(TIED_IDS_IN_ORDER.map((_, index) => findPluginPage({
			db,
			page: index + 1,
			pageSize: 1,
			filters: TIED_FILTERS
		})));

		expect(pages.flatMap(({ data }) => data.map(plugin => plugin._id))).toEqual(TIED_IDS_IN_ORDER);
		pages.forEach(({ count }) => expect(count).toBe(TIED_IDS_IN_ORDER.length));
	});

	it('answers an empty page after the last one', async () => {
		const { data, count } = await findPluginPage({
			db,
			page: TIED_IDS_IN_ORDER.length + 1,
			pageSize: 1,
			filters: TIED_FILTERS
		});

		expect(data).toEqual([]);
		expect(count).toBe(TIED_IDS_IN_ORDER.length);
	});

	it.each([
		['label', UNTITLED_IDS_IN_ORDER],
		['label-desc', UNTITLED_IDS_IN_ORDER.toReversed()],
		// The five have neither a brand nor a category, so their titles alone sort them
		['brand', UNTITLED_IDS_IN_ORDER],
		['category', UNTITLED_IDS_IN_ORDER]
	])('sorts by %s a plugin without a label at its name', async (order, expectedIds) => {
		const { data } = await findPluginPage({ db, page: 1, pageSize: 10, filters: UNTITLED_FILTERS, order });

		expect(data.map(plugin => plugin._id)).toEqual(expectedIds);
	});

	it.each(['label', 'label-desc'])('puts each plugin once at its title across the pages of the order %s', async order => {
		const list = await readWholeList(order);
		const titles = list.map(toSortedTitle);
		const ascendingTitles = order === 'label' ? titles : titles.toReversed();
		const { count } = await findPluginPage({ db, page: 1, pageSize: 1, filters: {} });

		expect(ascendingTitles).toEqual(titles.toSorted());
		expect(new Set(list.map(plugin => plugin._id)).size).toBe(count);
		expect(list).toHaveLength(count);
	});

	it('gives the label as it is stored, without the title that sorts the plugin', async () => {
		const { data: [plugin] } = await findPluginPage({ db, page: 1, pageSize: 1, filters: { name: NO_LABEL_PLUGIN.name } });

		expect(plugin).toMatchObject({ name: NO_LABEL_PLUGIN.name, label: '' });
		expect(plugin).not.toHaveProperty('title');
	});
});

describe('the order of the plugin lists', () => {
	it.each(['label', 'label-desc'])('reads the index of the titles for the order "%s" instead of sorting the table', async order => {
		const { results } = await db.prepare(`EXPLAIN QUERY PLAN SELECT * FROM plugins ${PLUGIN_ORDERS[order]} LIMIT 10`).all();
		const plan = results.map(step => step.detail).join('\n');

		expect(plan).toContain('plugins_by_title');
		expect(plan).not.toContain('TEMP B-TREE');
	});
});

// Brands and categories that the seed lacks, with a brand in two cases, an empty brand, a category
// listed twice, an empty first category and no category. The tests share the local D1, so they
// remove these plugins afterwards
const ORDERED_PLUGINS = [
	{ id: 'zzorder-1', name: 'Zzorder 1', label: 'Bravo', brand: 'Yankee', categories: ['zulu'] },
	{ id: 'zzorder-2', name: 'Zzorder 2', label: 'echo', brand: '', categories: ['Alpha', 'Alpha'] },
	{ id: 'zzorder-3', name: 'Zzorder 3', label: 'Charlie', brand: 'xray', categories: [] },
	{ id: 'zzorder-4', name: 'Zzorder 4', label: 'delta', brand: 'YANKEE', categories: ['', 'Mike'] }
];
// A category that is not a text, which the CMS never writes
const NUMBER_CATEGORY_PLUGIN = { id: 'zznumber', name: 'Zznumber', label: 'Zznumber', categories: [7] };
const ORDER_FILTERS = { name: 'Zzorder' };
const FACET_TEST_PLUGINS = [...ORDERED_PLUGINS, NUMBER_CATEGORY_PLUGIN];

// Published systems of the ordered test plugins, which the writes of the admin leave out: several
// systems, a system without a known format, no system at all. The last plugin keeps NULL: unknown
const TEST_SYSTEMS = {
	'zzorder-1': { linux: ['lv2'], windows: ['vst2', 'vst3'] },
	'zzorder-2': { windows: [], macos: ['au'] },
	'zzorder-3': {}
};

/** Publishes the systems of the ordered test plugins */
const publishTestSystems = () => db.batch(Object.entries(TEST_SYSTEMS).map(([id, systems]) => db
	.prepare('UPDATE plugins SET systems = ? WHERE id = ?')
	.bind(JSON.stringify(systems), id)));

/**
 * Reads the ids of the ordered test plugins, in the given order.
 *
 * @param {string} [order] - Key of PLUGIN_ORDERS.
 * @returns {Promise<string[]>} The ids.
 */
const readOrderedIds = async order => {
	const { data } = await findPluginPage({ db, page: 1, pageSize: 10, filters: ORDER_FILTERS, order });
	return data.map(plugin => plugin._id);
};

describe('orders and facets of the plugin lists', () => {
	beforeEach(async () => {
		await Promise.all(FACET_TEST_PLUGINS.map(plugin => insertPlugin({ db, plugin })));
	});

	afterEach(async () => {
		const ids = FACET_TEST_PLUGINS.map(plugin => plugin.id);
		await db.prepare(`DELETE FROM plugins WHERE id IN (${ids.map(() => '?').join(', ')})`).bind(...ids).run();
	});

	it.each([
		['label', ['zzorder-1', 'zzorder-3', 'zzorder-4', 'zzorder-2']],
		['label-desc', ['zzorder-2', 'zzorder-4', 'zzorder-3', 'zzorder-1']],
		// xray, then Yankee and YANKEE by label, then the empty brand
		['brand', ['zzorder-3', 'zzorder-1', 'zzorder-4', 'zzorder-2']],
		// Alpha, zulu, then no category and an empty first category, by label
		['category', ['zzorder-2', 'zzorder-1', 'zzorder-3', 'zzorder-4']]
	])('sorts by %s', async (order, expectedIds) => {
		expect(await readOrderedIds(order)).toEqual(expectedIds);
	});

	it('sorts by label without an order, or with an unknown one', async () => {
		const byLabel = await readOrderedIds('label');

		expect(await readOrderedIds(undefined)).toEqual(byLabel);
		expect(await readOrderedIds('label; DROP TABLE plugins')).toEqual(byLabel);
	});

	it('keeps the plugins of one of the brands, whatever the case', async () => {
		const { data, count } = await findPluginPage({
			db, page: 1, pageSize: 10, filters: {}, facets: { brand: ['yankee', 'XRAY'] }, order: 'label'
		});

		expect(data.map(plugin => plugin._id)).toEqual(['zzorder-1', 'zzorder-3', 'zzorder-4']);
		expect(count).toBe(3);
	});

	it('keeps the plugins of a whole brand only, not of a brand holding the text', async () => {
		const { count } = await findPluginPage({ db, page: 1, pageSize: 10, filters: {}, facets: { brand: ['Yank'] } });

		expect(count).toBe(0);
	});

	it('requires the brand and the category, and the search', async () => {
		const read = facets => findPluginPage({ db, page: 1, pageSize: 10, filters: ORDER_FILTERS, facets });
		const [both, brandOnly] = await Promise.all([
			read({ brand: ['Yankee'], category: ['mike'] }),
			read({ brand: ['Yankee'] })
		]);

		expect(both.data.map(plugin => plugin._id)).toEqual(['zzorder-4']);
		expect(brandOnly.count).toBe(2);
	});

	it.each([
		['of a system, whatever its formats there', ['windows'], ['zzorder-1', 'zzorder-2']],
		['of a system, whatever the case', ['MacOS'], ['zzorder-2']],
		['of one of the systems', ['linux', 'macos'], ['zzorder-1', 'zzorder-2']],
		['of a whole system only', ['win'], []],
		['of no system for the name of a format', ['vst2'], []]
	])('keeps the plugins %s', async (_, system, expectedIds) => {
		await publishTestSystems();
		const { data, count } = await findPluginPage({
			db, page: 1, pageSize: 10, filters: ORDER_FILTERS, facets: { system }, order: 'label'
		});

		expect(data.map(plugin => plugin._id)).toEqual(expectedIds);
		expect(count).toBe(expectedIds.length);
	});

	it('requires the system with the brand, the ids and the search', async () => {
		await publishTestSystems();
		const { data } = await findPluginPage({
			db,
			page: 1,
			pageSize: 10,
			filters: ORDER_FILTERS,
			facets: { brand: ['yankee'], system: ['windows'] },
			ids: ['zzorder-1', 'zzorder-2', 'zzorder-4']
		});

		expect(data.map(plugin => plugin._id)).toEqual(['zzorder-1']);
	});

	it('keeps the plugins of the ids, in the order asked for, whatever the order of the ids', async () => {
		const { data, count } = await findPluginPage({
			db, page: 1, pageSize: 10, filters: {}, ids: ['zzorder-4', 'zzorder-1', 'unknown-id'], order: 'label'
		});

		expect(data.map(plugin => plugin._id)).toEqual(['zzorder-1', 'zzorder-4']);
		expect(count).toBe(2);
	});

	it('requires the ids with the facets and the search', async () => {
		const { data } = await findPluginPage({
			db,
			page: 1,
			pageSize: 10,
			filters: ORDER_FILTERS,
			facets: { brand: ['yankee'] },
			ids: ['zzorder-2', 'zzorder-4']
		});

		expect(data.map(plugin => plugin._id)).toEqual(['zzorder-4']);
	});

	it('counts each brand and category once per plugin, whatever the case, and leaves out empty ones', async () => {
		const { brands, categories } = await findPluginFacets({ db });
		const findFacet = ({ list, name }) => list.find(facet => facet.name.toLowerCase() === name.toLowerCase());

		expect(findFacet({ list: brands, name: 'yankee' })).toEqual({ name: 'YANKEE', count: 2 });
		expect(findFacet({ list: brands, name: 'xray' })).toEqual({ name: 'xray', count: 1 });
		expect(brands.some(facet => facet.name === '')).toBe(false);
		expect(findFacet({ list: categories, name: 'alpha' })).toEqual({ name: 'Alpha', count: 1 });
		expect(findFacet({ list: categories, name: 'mike' })).toEqual({ name: 'Mike', count: 1 });
		expect(categories.some(facet => facet.name === '' || typeof facet.name !== 'string')).toBe(false);
	});

	it('sorts the facets by name, whatever the case', async () => {
		const { brands, categories } = await findPluginFacets({ db });
		const names = list => list.map(facet => facet.name.toLowerCase());

		expect(names(brands)).toEqual(names(brands).toSorted());
		expect(names(categories)).toEqual(names(categories).toSorted());
	});
});
