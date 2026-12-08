// Writes the resized WebP copies of the seed screenshots to public/api/screenshots, which the Worker
// serves as static assets, and their list to data/screenshot-copies.json, which the API reads to
// give each plugin its copies (decision 0020). Run it after each change of data/plugins.json, then
// commit both: it downloads every screenshot, so it needs the network.
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

import { toPluginId } from '../src/utils/plugin-id.js';
import {
	NARROW_COPY_WIDTH, SCREENSHOT_COPIES_DIRECTORY_URL, SCREENSHOT_COPIES_LIST_URL, SCREENSHOT_COPY_QUALITY,
	SEED_DATA_URL
} from './constants.js';
import { toCopyFileName, toCopyWidths } from './screenshot-copies.js';

/** Extension of the copies, the only files that the script deletes before writing new ones */
const COPY_EXTENSION = '.webp';

/** Indentation of the list, as data/plugins.json has it */
const LIST_INDENT = 2;

/**
 * Downloads a screenshot.
 *
 * @param {string} url - Its address.
 * @returns {Promise<Buffer>} Its bytes.
 * @throws {Error} When its host does not answer 200.
 */
const downloadScreenshot = async url => {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`${url} answered ${response.status}`);
	}
	return Buffer.from(await response.arrayBuffer());
};

/**
 * Writes the copies of one screenshot.
 *
 * @param {Object} params
 * @param {string} params.id - Id of the plugin.
 * @param {Buffer} params.source - Bytes of the screenshot.
 * @returns {Promise<Array<{ file: string, width: number, size: number }>>} The copies, narrowest
 *   first, with the size of their file in bytes.
 */
const writeCopies = async ({ id, source }) => {
	const { width: sourceWidth } = await sharp(source).metadata();
	return Promise.all(toCopyWidths({ sourceWidth }).map(async width => {
		const copy = await sharp(source)
			.resize({ width, withoutEnlargement: true })
			.webp({ quality: SCREENSHOT_COPY_QUALITY })
			.toBuffer();
		const file = toCopyFileName({ id, width, hash: createHash('sha256').update(copy).digest('hex') });
		await writeFile(new URL(file, SCREENSHOT_COPIES_DIRECTORY_URL), copy);
		return { file, width, size: copy.byteLength };
	}));
};

const plugins = JSON.parse(await readFile(SEED_DATA_URL, 'utf8'));
await mkdir(SCREENSHOT_COPIES_DIRECTORY_URL, { recursive: true });
const formerCopies = (await readdir(SCREENSHOT_COPIES_DIRECTORY_URL)).filter(name => name.endsWith(COPY_EXTENSION));
await Promise.all(formerCopies.map(name => rm(new URL(name, SCREENSHOT_COPIES_DIRECTORY_URL))));

const copyList = {};
const narrowSizes = [];
// One screenshot after the other, to stay polite with their host
for (const plugin of plugins) {
	const hasScreenshot = typeof plugin.screenshotUrl === 'string' && plugin.screenshotUrl.trim() !== '';
	if (!hasScreenshot) {
		continue;
	}
	const copies = await writeCopies({ id: toPluginId(plugin.name), source: await downloadScreenshot(plugin.screenshotUrl) });
	copyList[plugin.screenshotUrl] = copies.map(({ file, width }) => ({ file, width }));
	narrowSizes.push(...copies.filter(({ width }) => width <= NARROW_COPY_WIDTH).map(({ size }) => size));
}

await writeFile(SCREENSHOT_COPIES_LIST_URL, `${JSON.stringify(copyList, null, LIST_INDENT)}\n`);
console.log(`Wrote the copies of ${Object.keys(copyList).length} screenshots to ${fileURLToPath(SCREENSHOT_COPIES_DIRECTORY_URL)}`);
console.log(`Copies of at most ${NARROW_COPY_WIDTH} pixels: ${Math.min(...narrowSizes)} to ${Math.max(...narrowSizes)} bytes`);
