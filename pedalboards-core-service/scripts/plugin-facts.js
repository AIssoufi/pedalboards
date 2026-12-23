// The rules of data/plugin-facts.json: one entry for each plugin of data/plugins.json, and for each
// of its values either the proofs that were read or the reason why it stays unknown.
import { FACT_FIELDS, FACT_FORMATS, FACT_PRICES, FACT_SYSTEMS } from './constants.js';

/**
 * Words of a page that prove a value.
 *
 * @typedef {Object} Proof
 * @property {string} url - Address of the page or of the file that was read.
 * @property {string} readOn - Day of the reading, as YYYY-MM-DD.
 * @property {string} quote - The words that prove the value, or the path of a file in an archive.
 */

/**
 * What is known of a plugin.
 *
 * @typedef {Object} PluginFacts
 * @property {string} name - Its name in data/plugins.json.
 * @property {string|null} officialUrl - Its official page, or the page of its collection.
 * @property {Object<string, string[]>|null} systems - The formats offered on each system.
 * @property {'free'|'paid'|null} price - Whether it asks for a payment.
 * @property {string|null} licence - SPDX identifier, or the name that the author gives it.
 * @property {string|null} package - The download that holds it with others, null when it is alone.
 * @property {Object} proofs - The proofs of each filled field; those of `systems` by system.
 * @property {Object<string, string>} unknown - The reason of each null field.
 */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const WEB_PROTOCOLS = ['http:', 'https:'];

/**
 * Tells whether a value is a text with something to read in it.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is one.
 */
const isFilledText = value => typeof value === 'string' && value.trim() !== '';

/**
 * Tells whether a value is an object with named keys, so neither null nor an array.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is one.
 */
const isRecord = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Tells whether a value is a web address.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is an http or https address.
 */
export const isWebAddress = value =>
	typeof value === 'string' && WEB_PROTOCOLS.includes(URL.parse(value)?.protocol);

/**
 * Tells whether a value is a day of the calendar, as YYYY-MM-DD.
 *
 * @param {unknown} value - Value to check.
 * @returns {boolean} Whether it is one: 2026-02-30 is not.
 */
export const isCalendarDay = value => {
	if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
		return false;
	}
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

/**
 * Tells whether a value is a complete proof.
 *
 * @param {unknown} proof - Value to check.
 * @returns {boolean} Whether it has a web address, a day and a quote.
 */
const isProof = proof =>
	isRecord(proof) && isWebAddress(proof.url) && isCalendarDay(proof.readOn) && isFilledText(proof.quote);

/**
 * Tells whether a value is a list of complete proofs, with one at least.
 *
 * @param {unknown} proofs - Value to check.
 * @returns {boolean} Whether it is one.
 */
const isProofList = proofs => Array.isArray(proofs) && proofs.length > 0 && proofs.every(isProof);

/**
 * Tells whether a value is a list of known formats, each once, with one at least.
 *
 * @param {unknown} formats - Value to check.
 * @returns {boolean} Whether it is one.
 */
const isFormatList = formats =>
	Array.isArray(formats) &&
	formats.length > 0 &&
	new Set(formats).size === formats.length &&
	formats.every(format => FACT_FORMATS.includes(format));

/**
 * Finds what is wrong with the systems of a plugin and with their proofs.
 *
 * @param {Object} params
 * @param {unknown} params.systems - The `systems` of the entry, not null.
 * @param {unknown} params.proofs - The proofs of its systems.
 * @returns {string[]} One line for each problem.
 */
const findSystemProblems = ({ systems, proofs }) => {
	if (!isRecord(systems) || Object.keys(systems).length === 0) {
		return ['systems is not a list of systems with their formats'];
	}
	const provenSystems = isRecord(proofs) ? proofs : {};
	const unlistedProofs = Object.keys(provenSystems).filter(system => !Object.hasOwn(systems, system));
	return [
		...Object.entries(systems).flatMap(([system, formats]) => [
			...(FACT_SYSTEMS.includes(system) ? [] : [`${system} is not a system of the list`]),
			...(isFormatList(formats) ? [] : [`the formats on ${system} are not formats of the list`]),
			...(isProofList(provenSystems[system]) ? [] : [`${system} has no complete proof`])
		]),
		...unlistedProofs.map(system => `${system} has a proof but is not listed`)
	];
};

/** Tells, for each field but `systems`, whether a filled value is allowed */
const VALUE_CHECKS = {
	officialUrl: isWebAddress,
	price: value => FACT_PRICES.includes(value),
	licence: isFilledText,
	package: isFilledText
};

/**
 * Finds what is wrong with one field of an entry.
 *
 * @param {Object} params
 * @param {Object} params.entry - The entry.
 * @param {string} params.field - One of FACT_FIELDS.
 * @returns {string[]} One line for each problem.
 */
const findFieldProblems = ({ entry, field }) => {
	const value = entry[field];
	const proofs = isRecord(entry.proofs) ? entry.proofs[field] : undefined;
	const reason = isRecord(entry.unknown) ? entry.unknown[field] : undefined;

	if (value === undefined) {
		return [`${field} is missing`];
	}
	if (value === null) {
		return [
			...(isFilledText(reason) ? [] : [`${field} is null without a reason`]),
			...(proofs === undefined ? [] : [`${field} is null but has a proof`])
		];
	}
	const valueProblems =
		field === 'systems'
			? findSystemProblems({ systems: value, proofs })
			: [
				...(VALUE_CHECKS[field](value) ? [] : [`${field} has a value that is not allowed`]),
				...(isProofList(proofs) ? [] : [`${field} has no complete proof`])
			];
	return [...valueProblems, ...(reason === undefined ? [] : [`${field} is filled but has a reason to be unknown`])];
};

/**
 * Finds what is wrong with the facts of the plugins: a plugin without an entry, an entry of no
 * plugin or that comes twice, and in each entry a value out of its list or without its proof.
 *
 * @param {Object} params
 * @param {PluginFacts[]} params.facts - The entries of data/plugin-facts.json.
 * @param {{ name: string }[]} params.plugins - The plugins of data/plugins.json.
 * @returns {string[]} One line for each problem, none when the facts are complete.
 */
export const findFactProblems = ({ facts, plugins }) => {
	const pluginNames = new Set(plugins.map(plugin => plugin.name));
	const entries = facts.filter(isRecord);
	const entryNames = entries.map(entry => entry.name);
	const missingNames = [...pluginNames].filter(name => !entryNames.includes(name));

	return [
		...(entries.length === facts.length ? [] : ['an entry is not an object']),
		...missingNames.map(name => `${name}: has no entry`),
		...entries.flatMap((entry, index) => [
			...(pluginNames.has(entry.name) ? [] : [`${entry.name}: is not a plugin of the catalogue`]),
			...(entryNames.indexOf(entry.name) === index ? [] : [`${entry.name}: comes twice`]),
			...FACT_FIELDS.flatMap(field => findFieldProblems({ entry, field })).map(problem => `${entry.name}: ${problem}`)
		])
	];
};
