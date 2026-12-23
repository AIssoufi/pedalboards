import { env, exports } from 'cloudflare:workers';
import { describe, expect, it, vi } from 'vitest';

import pluginFacts from '../data/plugin-facts.json';
import plugins from '../data/plugins.json';
import {
	MAX_FACET_VALUE_LENGTH, MAX_FACET_VALUES, MAX_PAGE_SIZE, MAX_PLUGIN_IDS, MESSAGES
} from './constants.js';
import { toPluginId } from './utils/plugin-id.js';
import { findScreenshotCopies } from './utils/screenshot-copies.js';

const API_URL = 'https://pedalboards.issoufi.fr/api';

/**
 * Calls the deployed entry of the Worker.
 *
 * @param {Object} params
 * @param {string} params.path - Path and query under /api, such as `/plugins?page=2`.
 * @param {string} [params.method] - Method of the request, `GET` by default.
 * @param {Record<string, string>} [params.headers] - Headers of the request.
 * @returns {Promise<{ status: number, headers: Headers, body: any }>} The status, the headers and the parsed JSON body.
 */
const callApi = async ({ path, method, headers }) => {
	const response = await exports.default.fetch(`${API_URL}${path}`, { method, headers });
	return { status: response.status, headers: response.headers, body: await response.json() };
};

const FIRST_THREE_LABELS = ['abGate', 'Ambience', 'AutoFilter'];

// The labels in the order of COLLATE NOCASE, which compares bytes with the ASCII letters in one case
const byLabel = (a, b) => {
	const [first, second] = [a.toLowerCase(), b.toLowerCase()];
	if (first === second) return 0;
	return first < second ? -1 : 1;
};
const sortedLabels = plugins.map(plugin => plugin.label).toSorted(byLabel);

describe('GET /api/plugins', () => {
	it('serves the first page of 10 plugins by default', async () => {
		const { status, headers, body } = await callApi({ path: '/plugins' });

		expect(status).toBe(200);
		expect(headers.get('Access-Control-Allow-Origin')).toBe('*');
		expect(body).toMatchObject({ msg: MESSAGES.pluginsFound, count: 50, currentPage: 1, numberPages: 5 });
		expect(body.data.map(plugin => plugin.label)).toEqual(sortedLabels.slice(0, 10));
	});

	it('gives each plugin the copies of its screenshot, served by the site', async () => {
		const { body } = await callApi({ path: '/plugins' });

		body.data.forEach(plugin => {
			expect(plugin.screenshotCopies).toEqual(findScreenshotCopies({ screenshotUrl: plugin.screenshotUrl, origin: env.PUBLIC_ORIGIN }));
			expect(plugin.screenshotCopies[0].url).toMatch(/^https:\/\/pedalboards\.issoufi\.fr\/api\/screenshots\/.+\.webp$/);
		});
	});

	it('follows the printed labels whatever their case', async () => {
		const { body } = await callApi({ path: '/plugins' });

		expect(body.data.slice(0, FIRST_THREE_LABELS.length).map(plugin => plugin.label)).toEqual(FIRST_THREE_LABELS);
	});

	it('sorts by label before paging, so the pages follow each other without overlap', async () => {
		const pages = await Promise.all([1, 2, 3, 4, 5, 6, 7, 8, 9].map(page => callApi({ path: `/plugins?page=${page}&pagesize=7` })));
		const labels = pages.flatMap(({ body }) => body.data.map(plugin => plugin.label));

		expect(labels).toEqual(sortedLabels);
		expect(pages[8].body).toMatchObject({ data: [], count: 50, currentPage: 9, numberPages: 8 });
	});

	it('finds a word of the label that the name lacks, and a word of the name that the label lacks', async () => {
		const search = text => callApi({ path: `/plugins?pagesize=100&filterby[name]=${text}&filterby[label]=${text}` });
		const [{ body: byPrintedWord }, { body: byHiddenWord }] = await Promise.all([search('SPhaser'), search('Invada')]);

		expect(byPrintedWord.data.map(plugin => plugin.label)).toEqual(['SPhaser Stereo', 'SPhaser Sum']);
		expect(byHiddenWord.data.map(plugin => plugin.label)).toEqual(expect.arrayContaining(['SPhaser Stereo', 'SPhaser Sum']));
	});

	it('finds a plugin by a part of its id that its name, label and brand lack, as the admin searches', async () => {
		const search = ({ fields, text }) => callApi({
			path: `/plugins?pagesize=100&${fields.map(field => `filterby[${field}]=${text}`).join('&')}`
		});
		const shownFields = ['name', 'label', 'brand'];
		const [{ body: withoutId }, { body: withId }] = await Promise.all([
			search({ fields: shownFields, text: 'c-plate' }),
			search({ fields: [...shownFields, 'id'], text: 'c-plate' })
		]);

		expect(withoutId.count).toBe(0);
		expect(withId.data.map(plugin => plugin._id)).toEqual([
			'c-plate-versatile-plate-reverb',
			'c-platex2-stereo-in-out-versatile-plate-reverb'
		]);
	});

	it('falls back to the default page and caps the page size', async () => {
		const { status, body } = await callApi({ path: '/plugins?page=abc&pagesize=1000' });

		expect(status).toBe(200);
		expect(MAX_PAGE_SIZE).toBeGreaterThan(50);
		expect(body).toMatchObject({ count: 50, currentPage: 1, numberPages: 1 });
		expect(body.data).toHaveLength(50);
	});

	it('matches a plugin when one of the filtered fields holds the text, whatever the case', async () => {
		const { body } = await callApi({ path: '/plugins?pagesize=100&filterby[brand]=mda&filterby[categories]=delay' });
		const expected = plugins.filter(plugin => plugin.brand.toLowerCase().includes('mda')
			|| plugin.categories.some(category => category.toLowerCase().includes('delay')));

		expect(body.count).toBe(expected.length);
		expect(body.data.map(plugin => plugin.label)).toEqual(expected.map(plugin => plugin.label).toSorted(byLabel));
	});

	it.each(['%', '_', '\\'])('searches "%s" as a literal character', async text => {
		const { status, body } = await callApi({ path: `/plugins?filterby[name]=${encodeURIComponent(text)}` });

		expect(status).toBe(200);
		expect(body).toMatchObject({ data: [], count: 0, numberPages: 0 });
	});

	it.each([
		{ description: '48 ASCII letters', text: 'a'.repeat(48), expected: 200 },
		{ description: '49 ASCII letters', text: 'a'.repeat(49), expected: 400 },
		{ description: '46 letters and an escaped "%"', text: `${'a'.repeat(46)}%`, expected: 200 },
		{ description: '47 letters and an escaped "%"', text: `${'a'.repeat(47)}%`, expected: 400 },
		{ description: '46 letters and an escaped "_"', text: `${'a'.repeat(46)}_`, expected: 200 },
		{ description: '47 letters and an escaped "_"', text: `${'a'.repeat(47)}_`, expected: 400 },
		{ description: '46 letters and a two-byte "é"', text: `${'a'.repeat(46)}é`, expected: 200 },
		{ description: '47 letters and a two-byte "é"', text: `${'a'.repeat(47)}é`, expected: 400 }
	])('answers $expected, never a 503 of D1, to a search of $description', async ({ text, expected }) => {
		const { status, body } = await callApi({ path: `/plugins?filterby[brand]=${encodeURIComponent(text)}` });

		expect(status).toBe(expected);
		expect(body.msg).toBe(expected === 200 ? MESSAGES.pluginsFound : MESSAGES.invalidInput);
	});

	it('answers 400 with a short message to a field that cannot be searched', async () => {
		const { status, body } = await callApi({ path: '/plugins?filterby[description]=x' });

		expect(status).toBe(400);
		expect(body).toEqual({ msg: MESSAGES.invalidInput });
	});
});

/**
 * Labels of the seed plugins that pass a test, in the order of the default list.
 *
 * @param {(plugin: Object) => boolean} isKept - Tells whether a plugin is kept.
 * @returns {string[]} The labels.
 */
const keptLabels = isKept => plugins.filter(isKept).map(plugin => plugin.label).toSorted(byLabel);

/** Compares two texts as COLLATE NOCASE does, for ASCII texts */
const byText = (first, second) => byLabel(first ?? '', second ?? '');

/**
 * Labels of the seed plugins sorted by a text of theirs, then by label.
 *
 * @param {(plugin: Object) => (string | undefined)} toText - Gives the sorted text of a plugin.
 * @returns {string[]} The labels.
 */
const labelsSortedBy = toText => plugins
	.toSorted((first, second) => byText(toText(first), toText(second)) || byLabel(first.label, second.label))
	.map(plugin => plugin.label);

/**
 * Tells whether a seed plugin is known to run on a system.
 *
 * @param {string} system - Key of the system, such as `windows`.
 * @returns {(plugin: Object) => boolean} The test of a plugin, false when its systems are not known.
 */
const runsOn = system => ({ name }) => Object.hasOwn(
	pluginFacts.find(facts => facts.name === name)?.systems ?? {},
	system
);

/** Pages of the whole seed, 10 plugins each */
const SEED_PAGES = [1, 2, 3, 4, 5];

/** Categories of the generators and instruments of the seed */
const SOUND_SOURCE_CATEGORIES = ['Generator', 'Instrument'];

/**
 * Builds the query of a repeated facet parameter.
 *
 * @param {Object} params
 * @param {string} params.facet - Name of the parameter, such as `brand`.
 * @param {string[]} params.values - Its values.
 * @returns {string} The query, such as `brand=MDA&brand=TAP`.
 */
const toFacetQuery = ({ facet, values }) => values.map(value => `${facet}=${encodeURIComponent(value)}`).join('&');

describe('GET /api/plugins with facets and an order', () => {
	it('keeps the plugins of one of the brands', async () => {
		const { status, body } = await callApi({ path: '/plugins?pagesize=100&brand=MDA&brand=Guitarix' });
		const expected = keptLabels(plugin => ['MDA', 'Guitarix'].includes(plugin.brand));

		expect(status).toBe(200);
		expect(body.count).toBe(16);
		expect(body.data.map(plugin => plugin.label)).toEqual(expected);
	});

	it('compares the brand whatever the case, but whole', async () => {
		const [{ body: lowerCase }, { body: part }] = await Promise.all([
			callApi({ path: '/plugins?brand=mda' }),
			callApi({ path: '/plugins?brand=MD' })
		]);

		expect(lowerCase.count).toBe(7);
		expect(part.count).toBe(0);
	});

	it('requires the category, the brands and the searched text together', async () => {
		const { body } = await callApi({
			path: '/plugins?pagesize=100&category=Reverb&brand=MDA&brand=TAP&brand=Guitarix&filterby[name]=r'
		});
		const expected = keptLabels(plugin => plugin.categories.includes('Reverb')
			&& ['MDA', 'TAP', 'Guitarix'].includes(plugin.brand)
			&& plugin.name.toLowerCase().includes('r'));

		expect(body.data.map(plugin => plugin.label)).toEqual(expected);
		expect(body.count).toBe(expected.length);
	});

	it('keeps the plugins of one of the categories, and pages them', async () => {
		const facetQuery = toFacetQuery({ facet: 'category', values: SOUND_SOURCE_CATEGORIES });
		const { body } = await callApi({ path: `/plugins?pagesize=5&page=2&${facetQuery}` });
		const isSoundSource = plugin => plugin.categories.some(category => SOUND_SOURCE_CATEGORIES.includes(category));
		const expected = keptLabels(isSoundSource);

		expect(body).toMatchObject({ count: expected.length, currentPage: 2, numberPages: Math.ceil(expected.length / 5) });
		expect(body.data.map(plugin => plugin.label)).toEqual(expected.slice(5, 10));
	});

	it.each(['linux', 'windows', 'macos'])('keeps the plugins known to run on %s, whatever their formats', async system => {
		const { status, body } = await callApi({ path: `/plugins?pagesize=100&system=${system}` });
		const expected = keptLabels(runsOn(system));

		expect(status).toBe(200);
		expect(expected.length).toBeGreaterThan(0);
		expect(body.data.map(plugin => plugin.label)).toEqual(expected);
		expect(body.count).toBe(expected.length);
	});

	it('leaves the plugins of unknown systems out of every system, and in the whole list', async () => {
		const everySystem = toFacetQuery({ facet: 'system', values: ['linux', 'windows', 'macos'] });
		const [{ body: known }, { body: all }] = await Promise.all([
			callApi({ path: `/plugins?pagesize=100&${everySystem}` }),
			callApi({ path: '/plugins?pagesize=100' })
		]);
		const unknown = all.data.filter(plugin => plugin.systems === null);

		expect(unknown.length).toBeGreaterThan(0);
		expect(known.data.filter(plugin => plugin.systems === null)).toEqual([]);
		expect(known.count).toBe(all.count - unknown.length);
	});

	it('requires the system, the brand and the searched text together', async () => {
		const { body } = await callApi({ path: '/plugins?pagesize=100&system=windows&brand=MDA&filterby[name]=a' });
		const expected = keptLabels(plugin => runsOn('windows')(plugin)
			&& plugin.brand === 'MDA'
			&& plugin.name.toLowerCase().includes('a'));

		expect(expected.length).toBeGreaterThan(0);
		expect(body.data.map(plugin => plugin.label)).toEqual(expected);
	});

	it('answers an empty list to an unknown system, and ignores an empty one', async () => {
		const [{ status, body: unknown }, { body: empty }] = await Promise.all([
			callApi({ path: '/plugins?system=amiga' }),
			callApi({ path: '/plugins?system=' })
		]);

		expect(status).toBe(200);
		expect(unknown).toMatchObject({ data: [], count: 0, numberPages: 0 });
		expect(empty.count).toBe(50);
	});

	it('answers an empty list to an unknown brand', async () => {
		const { status, body } = await callApi({ path: '/plugins?brand=Unknown' });

		expect(status).toBe(200);
		expect(body).toMatchObject({ data: [], count: 0, numberPages: 0 });
	});

	it('ignores an empty brand', async () => {
		const { body } = await callApi({ path: '/plugins?brand=&category=' });

		expect(body.count).toBe(50);
	});

	it.each([
		['label', sortedLabels],
		['label-desc', sortedLabels.toReversed()],
		['brand', labelsSortedBy(plugin => plugin.brand)],
		['category', labelsSortedBy(plugin => plugin.categories[0])]
	])('sorts the whole list by %s before paging', async (order, expected) => {
		const readPage = page => callApi({ path: `/plugins?pagesize=10&page=${page}&orderby=${order}` });
		const pages = await Promise.all(SEED_PAGES.map(readPage));

		expect(pages.flatMap(({ body }) => body.data.map(plugin => plugin.label))).toEqual(expected);
	});

	it.each([
		['an unknown order', 'orderby=name'],
		['an order in another case', 'orderby=Brand'],
		['a repeated order', 'orderby=label&orderby=brand'],
		['a brand too long', `brand=${'a'.repeat(MAX_FACET_VALUE_LENGTH + 1)}`],
		['too many brands', toFacetQuery({
			facet: 'brand',
			values: Array.from({ length: MAX_FACET_VALUES.brand + 1 }, (_, index) => `b${index}`)
		})],
		['too many systems', toFacetQuery({ facet: 'system', values: ['linux', 'windows', 'macos', 'haiku'] })]
	])('answers 400 with a short message to %s', async (_, query) => {
		const { status, body } = await callApi({ path: `/plugins?${query}` });

		expect(status).toBe(400);
		expect(body).toEqual({ msg: MESSAGES.invalidInput });
	});

	it('takes as many brands as allowed, each as long as allowed', async () => {
		const toLongestBrand = (_, index) => `${index}`.padStart(MAX_FACET_VALUE_LENGTH, 'a');
		const brands = Array.from({ length: MAX_FACET_VALUES.brand }, toLongestBrand);
		const { status } = await callApi({ path: `/plugins?${toFacetQuery({ facet: 'brand', values: brands })}&category=Reverb` });

		expect(status).toBe(200);
	});
});

describe('GET /api/plugins with ids', () => {
	// Ids of the seed, whatever the order the visitor saved them in
	const FAVOURITE_IDS = plugins.slice(0, 6).map(plugin => toPluginId(plugin.name)).toReversed();
	const isFavourite = plugin => FAVOURITE_IDS.includes(toPluginId(plugin.name));

	it('keeps the plugins of the ids, in the order of the list', async () => {
		const { status, body } = await callApi({ path: `/plugins?pagesize=100&${toFacetQuery({ facet: 'id', values: FAVOURITE_IDS })}` });

		expect(status).toBe(200);
		expect(body.count).toBe(FAVOURITE_IDS.length);
		expect(body.data.map(plugin => plugin.label)).toEqual(keptLabels(isFavourite));
	});

	it('requires the ids with the search, the facets and the order', async () => {
		const [first] = plugins.filter(isFavourite);
		const { body } = await callApi({
			path: `/plugins?${toFacetQuery({ facet: 'id', values: FAVOURITE_IDS })}&brand=${encodeURIComponent(first.brand)}`
				+ '&orderby=label-desc'
		});
		const expected = keptLabels(plugin => isFavourite(plugin) && plugin.brand === first.brand).toReversed();

		expect(body.data.map(plugin => plugin.label)).toEqual(expected);
	});

	it('answers an empty list to an unknown id, and ignores an empty one', async () => {
		const [{ body: unknown }, { body: empty }] = await Promise.all([
			callApi({ path: '/plugins?id=unknown-plugin' }),
			callApi({ path: '/plugins?id=' })
		]);

		expect(unknown).toMatchObject({ data: [], count: 0, numberPages: 0 });
		expect(empty.count).toBe(50);
	});

	it('takes as many ids as allowed beside full facets and four searched fields, and refuses one more', async () => {
		const toId = (_, index) => `plugin-${index}`;
		const facets = Object.entries(MAX_FACET_VALUES)
			.map(([facet, length]) => toFacetQuery({ facet, values: Array.from({ length }, toId) }))
			.join('&');
		const search = ['name', 'label', 'brand', 'categories'].map(field => `filterby[${field}]=a`).join('&');
		const readIds = count => callApi({
			path: `/plugins?${toFacetQuery({ facet: 'id', values: Array.from({ length: count }, toId) })}`
				+ `&${facets}&${search}`
		});
		const [allowed, tooMany] = await Promise.all([readIds(MAX_PLUGIN_IDS), readIds(MAX_PLUGIN_IDS + 1)]);

		expect(allowed.status).toBe(200);
		expect(tooMany).toMatchObject({ status: 400, body: { msg: MESSAGES.invalidInput } });
	});
});

/**
 * Counts the seed plugins of each name, sorted by name as COLLATE NOCASE does. A plugin that lists
 * a name twice counts once.
 *
 * @param {string[][]} namesOfPlugins - Names of each plugin, such as its categories.
 * @returns {{ name: string, count: number }[]} The facets.
 */
const countFacets = namesOfPlugins => {
	const counts = new Map();
	const countName = name => counts.set(name, (counts.get(name) ?? 0) + 1);
	namesOfPlugins.forEach(names => new Set(names).forEach(countName));
	return [...counts].map(([name, count]) => ({ name, count })).toSorted((first, second) => byLabel(first.name, second.name));
};

describe('GET /api/facets', () => {
	it('lists each brand and each category of the seed with its number of plugins', async () => {
		const { status, body } = await callApi({ path: '/facets' });

		expect(status).toBe(200);
		expect(body).toEqual({
			msg: MESSAGES.facetsFound,
			data: {
				brands: countFacets(plugins.map(plugin => [plugin.brand])),
				categories: countFacets(plugins.map(plugin => plugin.categories))
			}
		});
		expect(body.data.brands).toHaveLength(16);
		expect(body.data.categories).toHaveLength(18);
	});

	it('gives each brand the count that its filter finds', async () => {
		const { body: { data: { brands } } } = await callApi({ path: '/facets' });
		const readBrand = ({ name }) => callApi({ path: `/plugins?${toFacetQuery({ facet: 'brand', values: [name] })}` });
		const lists = await Promise.all(brands.map(readBrand));

		expect(lists.map(({ body }) => body.count)).toEqual(brands.map(({ count }) => count));
	});
});

describe('GET /api/plugins/count', () => {
	it('counts all the plugins', async () => {
		const { body } = await callApi({ path: '/plugins/count' });

		expect(body).toEqual({ msg: MESSAGES.pluginsCount, data: 50 });
	});

	it('counts the plugins whose name holds the text', async () => {
		const { body } = await callApi({ path: '/plugins/count?name=GX' });
		const expected = plugins.filter(plugin => plugin.name.toLowerCase().includes('gx'));

		expect(body.data).toBe(expected.length);
	});

	it.each([
		[200, 48],
		[400, 49]
	])('answers %i to a name of %i letters', async (expected, length) => {
		const { status } = await callApi({ path: `/plugins/count?name=${'a'.repeat(length)}` });

		expect(status).toBe(expected);
	});

	it('answers 400 to a repeated name', async () => {
		const { status } = await callApi({ path: '/plugins/count?name=a&name=b' });

		expect(status).toBe(400);
	});
});

describe('GET /api/plugin/:id', () => {
	/** Finds the values of a plugin in data/plugin-facts.json, without their proofs */
	const findPublishedFacts = pluginName => {
		const { officialUrl, systems, price, licence, package: packageName } = pluginFacts
			.find(({ name }) => name === pluginName);
		return { officialUrl, systems, price, licence, package: packageName };
	};

	it('serves each seed plugin as data/plugins.json holds it, with its published facts and the copies of its screenshot', async () => {
		const responses = await Promise.all(plugins.map(plugin => callApi({ path: `/plugin/${toPluginId(plugin.name)}` })));

		responses.forEach(({ status, body }, index) => {
			const screenshotCopies = findScreenshotCopies({ screenshotUrl: plugins[index].screenshotUrl, origin: env.PUBLIC_ORIGIN });
			expect(status).toBe(200);
			expect(screenshotCopies.length).toBeGreaterThan(0);
			expect(body).toEqual({
				msg: MESSAGES.pluginFound,
				data: {
					_id: toPluginId(plugins[index].name),
					...plugins[index],
					...findPublishedFacts(plugins[index].name),
					screenshotCopies
				}
			});
		});
	});

	it('answers 404 to an unknown id', async () => {
		const { status, body } = await callApi({ path: '/plugin/unknown' });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.pluginNotFound });
	});

	it('answers 400 to a malformed id', async () => {
		const { status, body } = await callApi({ path: '/plugin/%E0' });

		expect(status).toBe(400);
		expect(body).toEqual({ msg: MESSAGES.invalidInput });
	});
});

describe('response headers', () => {
	it.each(['/plugins', '/plugins/count', '/plugin/abgate', '/facets'])('lets a browser cache %s for a minute', async path => {
		const { status, headers } = await callApi({ path });

		expect(status).toBe(200);
		expect(headers.get('Cache-Control')).toBe('public, max-age=60');
		expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
	});

	it.each([
		['GET', '/plugin/unknown', 404],
		['GET', '/plugin/%E0', 400],
		['GET', '/plugins?filterby[nope]=x', 400],
		['GET', '/boards/k7mq2x9pa4re', 404],
		['GET', '/unknown', 404],
		['POST', '/plugin', 404]
	])('forbids caching %s %s, answered %i', async (method, path, expectedStatus) => {
		const { status, headers } = await callApi({ path, method });

		expect(status).toBe(expectedStatus);
		expect(headers.get('Cache-Control')).toBe('no-store');
		expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
		expect(headers.get('Access-Control-Allow-Origin')).toBe('*');
	});

	it('forbids caching the private routes too', async () => {
		const { status, headers } = await callApi({ path: '/me' });

		expect(status).toBe(401);
		expect(headers.get('Cache-Control')).toBe('no-store');
		expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
	});
});

describe('the admin routes', () => {
	// Every admin route, the unknown ones included
	const ADMIN_ROUTES = [
		['GET', '/admin/me'],
		['POST', '/admin/plugins'],
		['PUT', '/admin/plugins/abgate'],
		['DELETE', '/admin/plugins/abgate'],
		['GET', '/admin/unknown']
	];

	// A page of the admin, which the browser names in the Origin header of a change
	const ADMIN_PAGE = { Origin: 'https://admin.pedalboards.issoufi.fr' };

	it.each(ADMIN_ROUTES)('answer %s %s with 401 and no CORS header without a session', async (method, path) => {
		const { status, headers, body } = await callApi({ path, method, headers: ADMIN_PAGE });

		expect(status).toBe(401);
		expect(body).toEqual({ msg: MESSAGES.signInToContinue });
		expect(headers.get('Access-Control-Allow-Origin')).toBeNull();
	});

	it.each(ADMIN_ROUTES.filter(([method]) => method !== 'GET'))(
		'answer %s %s with 403 from a page of another site',
		async (method, path) => {
			const { status, body } = await callApi({ path, method, headers: { Origin: 'https://other.example' } });

			expect(status).toBe(403);
			expect(body).toEqual({ msg: MESSAGES.otherSiteRefused });
		}
	);

	it('keeps the plugin that a refused delete names', async () => {
		await callApi({ path: '/admin/plugins/abgate', method: 'DELETE', headers: ADMIN_PAGE });
		const { status } = await callApi({ path: '/plugin/abgate' });

		expect(status).toBe(200);
	});
});

describe('the accounts, before the owner sets their secrets', () => {
	it('answers 503 to the sign-in, without a CORS header', async () => {
		const { status, headers, body } = await callApi({ path: '/auth/get-session' });

		expect(status).toBe(503);
		expect(body).toEqual({ msg: MESSAGES.accountsNotSetUp });
		expect(headers.get('Access-Control-Allow-Origin')).toBeNull();
	});

	it('answers 401 to the account routes, without a CORS header', async () => {
		const { status, headers, body } = await callApi({ path: '/me' });

		expect(status).toBe(401);
		expect(body).toEqual({ msg: MESSAGES.signInToContinue });
		expect(headers.get('Access-Control-Allow-Origin')).toBeNull();
	});
});

describe('GET /api/images/:id', () => {
	it('answers 404 to a plugin without an uploaded image', async () => {
		const { status, body } = await callApi({ path: '/images/abgate' });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.imageNotFound });
	});
});

describe('routes outside the API', () => {
	it.each([
		['POST', '/plugin'],
		['PUT', '/plugin/abgate'],
		['DELETE', '/plugin/abgate'],
		['GET', '/unknown']
	])('answers %s %s with a JSON 404, since the writes live under /api/admin', async (method, path) => {
		const { status, body } = await callApi({ path, method });

		expect(status).toBe(404);
		expect(body).toEqual({ msg: MESSAGES.routeNotFound });
	});
});

describe('the pages of the public pedalboards', () => {
	it('serves /b/* itself, from the page of the site that Pages serves at the root', async () => {
		// The page is made during the request, whose I/O the Workers runtime keeps to it
		const readPage = vi.spyOn(globalThis, 'fetch')
			.mockImplementation(async () => new Response('<html><head><title>Pedalboards</title></head></html>'));

		const response = await exports.default.fetch('https://pedalboards.issoufi.fr/b/unknownunkno');

		expect(response.status).toBe(404);
		expect(await response.text()).toBe('<html><head><title>Pedalboards</title></head></html>');
		expect(readPage).toHaveBeenCalledTimes(1);
		expect(String(readPage.mock.calls[0][0])).toBe('https://pedalboards.issoufi.fr/');
	});
});

describe('the daily Cron Trigger', () => {
	it('purges the expired sign-in data and keeps the rest', async () => {
		const { DB: db } = env;
		const now = Date.now();
		const toIso = time => new Date(time).toISOString();
		await db.batch([
			db.prepare('DELETE FROM verifications'),
			db.prepare(`INSERT INTO verifications (id, identifier, value, expiresAt, createdAt, updatedAt)
				VALUES ('expired', 'hash-expired', '{}', ?1, ?1, ?1), ('usable', 'hash-usable', '{}', ?2, ?2, ?2)`)
				.bind(toIso(now - 60 * 60 * 1000), toIso(now + 60 * 60 * 1000))
		]);

		// The loopback of the tests runs the handler, and answers nothing of its outcome
		await exports.default.scheduled({ scheduledTime: new Date(now), cron: '0 3 * * *' });
		const { results } = await db.prepare('SELECT id FROM verifications').all();
		await db.prepare('DELETE FROM verifications').run();

		expect(results).toEqual([{ id: 'usable' }]);
	});
});
