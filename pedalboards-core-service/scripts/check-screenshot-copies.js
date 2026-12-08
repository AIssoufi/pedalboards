// Fails when the folder of the screenshot copies does not match data/screenshot-copies.json: a
// listed copy without its file, a copy of 200 pixels above 30 KB, or a file that nothing lists
// (decision 0020). Run `pnpm run screenshots:generate` to write them again.
import { readdir, readFile, stat } from 'node:fs/promises';

import { SCREENSHOT_COPIES_DIRECTORY_URL, SCREENSHOT_COPIES_LIST_URL } from './constants.js';
import { findCopyProblems } from './screenshot-copies.js';

/**
 * Tells whether a file is hidden, such as the .DS_Store of macOS, which git never holds.
 *
 * @param {string} name - Name of the file.
 * @returns {boolean} Whether its name starts with a dot.
 */
const isHiddenFile = name => name.startsWith('.');

const copyList = JSON.parse(await readFile(SCREENSHOT_COPIES_LIST_URL, 'utf8'));
const names = (await readdir(SCREENSHOT_COPIES_DIRECTORY_URL)).filter(name => !isHiddenFile(name));
const files = await Promise.all(names.map(async name => ({
	name,
	size: (await stat(new URL(name, SCREENSHOT_COPIES_DIRECTORY_URL))).size
})));
const problems = findCopyProblems({ copyList, files });

if (problems.length) {
	problems.forEach(problem => console.error(problem));
	process.exit(1);
}
console.log(`The ${files.length} copies of the ${Object.keys(copyList).length} screenshots match their list`);
