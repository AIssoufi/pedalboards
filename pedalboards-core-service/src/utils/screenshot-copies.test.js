import { describe, expect, it } from 'vitest';

import copyList from '../../data/screenshot-copies.json';
import plugins from '../../data/plugins.json';
import { addScreenshotCopies, findScreenshotCopies, toScreenshotCopyUrl } from './screenshot-copies.js';

const ORIGIN = 'https://pedalboards.issoufi.fr';
const SCREENSHOT_URL = 'https://api.moddevices.com/v2/lv2/plugins/abgate/screenshot/';
const TEST_LIST = {
	[SCREENSHOT_URL]: [
		{ file: 'abgate-200w-01234567.webp', width: 200 },
		{ file: 'abgate-261w-89abcdef.webp', width: 261 }
	]
};

describe('toScreenshotCopyUrl', () => {
	it('serves a copy under /api/screenshots of the origin', () => {
		expect(toScreenshotCopyUrl({ origin: ORIGIN, file: 'abgate-200w-01234567.webp' }))
			.toBe(`${ORIGIN}/api/screenshots/abgate-200w-01234567.webp`);
	});

	it('encodes a name that would leave the folder', () => {
		expect(toScreenshotCopyUrl({ origin: 'http://localhost:8080', file: '../a b.webp' }))
			.toBe('http://localhost:8080/api/screenshots/..%2Fa%20b.webp');
	});
});

describe('findScreenshotCopies', () => {
	it('gives the copies of a listed screenshot, with their address and width', () => {
		expect(findScreenshotCopies({ screenshotUrl: SCREENSHOT_URL, origin: ORIGIN, copyList: TEST_LIST })).toEqual([
			{ url: `${ORIGIN}/api/screenshots/abgate-200w-01234567.webp`, width: 200 },
			{ url: `${ORIGIN}/api/screenshots/abgate-261w-89abcdef.webp`, width: 261 }
		]);
	});

	it('gives no copy to a screenshot that the list lacks, such as one the owner uploaded', () => {
		const uploadedUrl = `${ORIGIN}/api/images/abgate?v=1`;

		expect(findScreenshotCopies({ screenshotUrl: uploadedUrl, origin: ORIGIN, copyList: TEST_LIST })).toEqual([]);
	});

	it('matches the address whole, not a part nor another case', () => {
		const variants = [`${SCREENSHOT_URL}?v=2`, SCREENSHOT_URL.slice(0, -1), SCREENSHOT_URL.toUpperCase()];

		variants.forEach(screenshotUrl => {
			expect(findScreenshotCopies({ screenshotUrl, origin: ORIGIN, copyList: TEST_LIST })).toEqual([]);
		});
	});

	it.each([['', ''], ['undefined', undefined], ['null', null], ['a number', 42], ['an object', {}]])(
		'gives no copy to a screenshot address that is %s',
		(_, screenshotUrl) => {
			expect(findScreenshotCopies({ screenshotUrl, origin: ORIGIN, copyList: TEST_LIST })).toEqual([]);
		}
	);

	it('gives no copy to the names that every object inherits', () => {
		['__proto__', 'constructor', 'toString', 'hasOwnProperty'].forEach(screenshotUrl => {
			expect(findScreenshotCopies({ screenshotUrl, origin: ORIGIN, copyList: TEST_LIST })).toEqual([]);
		});
	});

	it.each([['', ''], ['undefined', undefined], ['null', null]])(
		'gives no copy without an origin to serve them from, when it is %s',
		(_, origin) => {
			expect(findScreenshotCopies({ screenshotUrl: SCREENSHOT_URL, origin, copyList: TEST_LIST })).toEqual([]);
		}
	);

	it('reads data/screenshot-copies.json by default, which holds every seed screenshot', () => {
		plugins.forEach(({ screenshotUrl }) => {
			const copies = findScreenshotCopies({ screenshotUrl, origin: ORIGIN });

			expect(copies.map(({ width }) => width)).toEqual(copyList[screenshotUrl].map(({ width }) => width));
			copies.forEach(({ url }) => expect(url).toMatch(/^https:\/\/pedalboards\.issoufi\.fr\/api\/screenshots\/[a-z0-9-]+-\d+w-[0-9a-f]{8}\.webp$/));
		});
	});
});

describe('addScreenshotCopies', () => {
	it('adds the copies of its screenshot to a plugin, and keeps the rest', () => {
		const plugin = { _id: 'abgate', label: 'abGate', screenshotUrl: plugins[0].screenshotUrl };

		expect(addScreenshotCopies({ plugin, origin: ORIGIN })).toEqual({
			...plugin,
			screenshotCopies: findScreenshotCopies({ screenshotUrl: plugin.screenshotUrl, origin: ORIGIN })
		});
		expect(plugin).not.toHaveProperty('screenshotCopies');
	});

	it('gives an empty list to a plugin without a screenshot', () => {
		expect(addScreenshotCopies({ plugin: { _id: 'blank', screenshotUrl: '' }, origin: ORIGIN }))
			.toEqual({ _id: 'blank', screenshotUrl: '', screenshotCopies: [] });
		expect(addScreenshotCopies({ plugin: { _id: 'none' }, origin: ORIGIN }))
			.toEqual({ _id: 'none', screenshotCopies: [] });
	});

	it('keeps the copies that the database holds for an uploaded image', () => {
		const storedCopies = [{ url: `${ORIGIN}/api/images/gate/copies/200?v=1`, width: 200 }];
		const plugin = { _id: 'gate', screenshotUrl: `${ORIGIN}/api/images/gate?v=1`, screenshotCopies: storedCopies };

		expect(addScreenshotCopies({ plugin, origin: ORIGIN })).toEqual(plugin);
	});

	it('prefers the stored copies to those of the seed screenshot', () => {
		const storedCopies = [{ url: `${ORIGIN}/api/images/abgate/copies/200?v=1`, width: 200 }];
		const plugin = { _id: 'abgate', screenshotUrl: plugins[0].screenshotUrl, screenshotCopies: storedCopies };

		expect(addScreenshotCopies({ plugin, origin: ORIGIN }).screenshotCopies).toBe(storedCopies);
	});

	it.each([
		['an empty list', []],
		['no list', '[]'],
		['null', null]
	])('gives the seed copies to a plugin whose stored copies are %s', (_case, screenshotCopies) => {
		const plugin = { _id: 'abgate', screenshotUrl: plugins[0].screenshotUrl, screenshotCopies };

		expect(addScreenshotCopies({ plugin, origin: ORIGIN }).screenshotCopies)
			.toEqual(findScreenshotCopies({ screenshotUrl: plugins[0].screenshotUrl, origin: ORIGIN }));
	});
});
