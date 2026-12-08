import { describe, expect, it } from 'vitest';

import copyList from '../data/screenshot-copies.json';
import plugins from '../data/plugins.json';
import { MAX_NARROW_COPY_BYTES, NARROW_COPY_WIDTH } from './constants.js';
import { findCopyProblems, toCopyFileName, toCopyWidths } from './screenshot-copies.js';

const SCREENSHOT_URL = 'https://api.moddevices.com/v2/lv2/plugins/abgate/screenshot/';

describe('toCopyWidths', () => {
	it('gives 200 and 400 pixels to a screenshot wider than 400', () => {
		expect(toCopyWidths({ sourceWidth: 1200 })).toEqual([200, 400]);
	});

	it('keeps the width of a screenshot between both widths, never enlarged', () => {
		expect(toCopyWidths({ sourceWidth: 261 })).toEqual([200, 261]);
	});

	it('gives one copy, at its own width, to a screenshot of 200 pixels or less', () => {
		expect(toCopyWidths({ sourceWidth: 200 })).toEqual([200]);
		expect(toCopyWidths({ sourceWidth: 150 })).toEqual([150]);
		expect(toCopyWidths({ sourceWidth: 1 })).toEqual([1]);
	});

	it('gives two copies to a screenshot of exactly 400 pixels', () => {
		expect(toCopyWidths({ sourceWidth: 400 })).toEqual([200, 400]);
	});

	it.each([0, -261, 261.5, Number.NaN, Number.POSITIVE_INFINITY, '261', null, undefined])(
		'gives no copy to a screenshot whose width is %s',
		sourceWidth => {
			expect(toCopyWidths({ sourceWidth })).toEqual([]);
		}
	);

	it('sorts the aimed widths and skips those that are not widths', () => {
		expect(toCopyWidths({ sourceWidth: 1000, targetWidths: [800, 0, 300, -1, 300, 2.5] })).toEqual([300, 800]);
		expect(toCopyWidths({ sourceWidth: 1000, targetWidths: [] })).toEqual([]);
	});
});

describe('toCopyFileName', () => {
	it('names a copy after its plugin, its width and the start of its hash', () => {
		expect(toCopyFileName({ id: 'abgate', width: 200, hash: '0123456789abcdef' })).toBe('abgate-200w-01234567.webp');
	});

	it('keeps a hash shorter than its part of the name', () => {
		expect(toCopyFileName({ id: 'abgate', width: 261, hash: 'abc' })).toBe('abgate-261w-abc.webp');
	});
});

describe('findCopyProblems', () => {
	const narrowCopy = { file: 'abgate-200w-01234567.webp', width: NARROW_COPY_WIDTH };
	const wideCopy = { file: 'abgate-261w-89abcdef.webp', width: 261 };
	const list = { [SCREENSHOT_URL]: [narrowCopy, wideCopy] };

	it('finds nothing when each listed copy has its file and no other file is there', () => {
		const files = [{ name: narrowCopy.file, size: 9000 }, { name: wideCopy.file, size: 15000 }];

		expect(findCopyProblems({ copyList: list, files })).toEqual([]);
	});

	it('finds nothing in an empty list and an empty folder', () => {
		expect(findCopyProblems({ copyList: {}, files: [] })).toEqual([]);
	});

	it('names a listed copy whose file is missing', () => {
		const files = [{ name: wideCopy.file, size: 15000 }];

		expect(findCopyProblems({ copyList: list, files })).toEqual([`${narrowCopy.file} is listed, but its file is missing`]);
	});

	it('names a narrow copy above the limit, but accepts one at the limit and a heavy wide copy', () => {
		const atLimit = [{ name: narrowCopy.file, size: MAX_NARROW_COPY_BYTES }, { name: wideCopy.file, size: 3 * MAX_NARROW_COPY_BYTES }];
		const aboveLimit = [{ name: narrowCopy.file, size: MAX_NARROW_COPY_BYTES + 1 }, { name: wideCopy.file, size: 1 }];

		expect(findCopyProblems({ copyList: list, files: atLimit })).toEqual([]);
		expect(findCopyProblems({ copyList: list, files: aboveLimit })).toEqual([
			`${narrowCopy.file} weighs ${MAX_NARROW_COPY_BYTES + 1} bytes, above the ${MAX_NARROW_COPY_BYTES} of a copy of ${NARROW_COPY_WIDTH} pixels`
		]);
	});

	it('names a file that no screenshot lists', () => {
		const files = [
			{ name: narrowCopy.file, size: 9000 },
			{ name: wideCopy.file, size: 15000 },
			{ name: 'abgate-200w-former00.webp', size: 9000 }
		];

		expect(findCopyProblems({ copyList: list, files })).toEqual(['abgate-200w-former00.webp is listed for no screenshot']);
	});
});

describe('data/screenshot-copies.json', () => {
	it('lists the copies of every seed screenshot, narrowest first, the first one at most 200 pixels wide', () => {
		const screenshotUrls = plugins.map(plugin => plugin.screenshotUrl);

		expect(Object.keys(copyList).toSorted()).toEqual(screenshotUrls.toSorted());
		Object.values(copyList).forEach(copies => {
			const widths = copies.map(({ width }) => width);
			expect(widths).toEqual(widths.toSorted((first, second) => first - second));
			expect(widths[0]).toBeLessThanOrEqual(NARROW_COPY_WIDTH);
		});
	});
});
