// Reads the plugins that members propose (#297). The forms of the owner are trusted; these come from
// any member, so each field is checked for its length and its shape, and the picture for its first
// bytes. The fields are those of the plugin form of the admin, without the count of pedalboards,
// which the owner keeps.
import {
	MAX_PLUGIN_ID_LENGTH,
	MAX_PROPOSED_CATEGORIES,
	MAX_PROPOSED_CONTROLS,
	MAX_PROPOSED_DESCRIPTION_LENGTH,
	MAX_PROPOSED_TEXT_LENGTHS,
	PLUGIN_FORMATS
} from '../constants.js';
import { InvalidInputError } from '../errors.js';
import { parseAuthor, parseCategories, parseControlPorts, readPluginImage } from './plugin-form.js';
import { parseOfficialUrl, parseOptionalText, parsePrice, parseSystems } from './plugin-facts.js';
import { toPluginId } from './plugin-id.js';

/** Control characters, which a text of one line may not hold */
const CONTROL_CHARACTERS = /\p{Cc}/u;

/** Control characters other than the line breaks and the tab, which a description may not hold */
const DESCRIPTION_CONTROL_CHARACTERS = /(?![\n\r\t])\p{Cc}/u;

/** Fields of a proposal, in the order of the form */
const PROPOSED_FIELDS = [
	'name', 'label', 'brand', 'version', 'uri', 'description', 'categories', 'author',
	'officialUrl', 'systems', 'price', 'licence', 'package', 'controlPorts'
];

/** Fields that a proposal may not leave empty once it gives them */
const REQUIRED_FIELDS = ['name', 'brand'];

/** Protocol of the address of the picture of an author */
const AVATAR_PROTOCOL = 'https:';

/** Number of first bytes that tell the type of a picture */
const SIGNATURE_LENGTH = 12;

/**
 * First bytes of each type of picture that a proposal may hold: each part, at its offset, must
 * match. A GIF starts with `GIF8`, a WebP with `RIFF`, then `WEBP` after its length.
 */
const IMAGE_SIGNATURES = {
	'image/png': [{ offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
	'image/jpeg': [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }],
	'image/gif': [{ offset: 0, bytes: [0x47, 0x49, 0x46, 0x38] }],
	'image/webp': [{ offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] }, { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] }]
};

/**
 * The plugin that a member proposes, or the changes they propose: each field is checked, and the
 * author and the controls hold only the keys that the site shows.
 *
 * @typedef {Object} ProposedFields
 * @property {string} [name] - Name, from which the id of a new plugin comes.
 * @property {string} [label] - Short name printed on the pedal, perhaps empty.
 * @property {string} [brand] - Brand.
 * @property {string} [version] - Version, perhaps empty.
 * @property {string} [uri] - LV2 identifier, perhaps empty.
 * @property {string} [description] - Description, perhaps empty.
 * @property {string[]} [categories] - Categories, the first one setting the color of the pedal.
 * @property {{ name: string, avatarUrl: string }} [author] - Author, whose picture address is an
 *   https address or empty.
 * @property {string | null} [officialUrl] - Official page, an http or https address, or null when it
 *   is not known, as each of the next facts.
 * @property {Record<string, string[]> | null} [systems] - Formats of each system that the plugin runs on.
 * @property {string | null} [price] - One of PLUGIN_PRICES.
 * @property {string | null} [licence] - Licence.
 * @property {string | null} [package] - Name of the download that holds the plugin with others.
 * @property {Array<{ name: string, default: number, min: number, max: number }>} [controlPorts]
 *   Controls, each with its default value between its lowest and its highest.
 */

/**
 * Counts the characters of a text, an emoji as one.
 *
 * @param {string} text - Text.
 * @returns {number} Its number of characters.
 */
const countCharacters = text => [...text].length;

/**
 * Checks a text of a proposal: its length, and that it holds no control character.
 *
 * @param {Object} params
 * @param {string} params.text - Text, already trimmed.
 * @param {number} params.maxLength - Most characters.
 * @param {string} params.field - Field, which the error names.
 * @param {boolean} [params.isMultiline] - Whether line breaks and tabs are allowed.
 * @returns {string} The text.
 * @throws {InvalidInputError} When it is too long or holds a control character.
 */
const checkText = ({ text, maxLength, field, isMultiline = false }) => {
	const controlCharacters = isMultiline ? DESCRIPTION_CONTROL_CHARACTERS : CONTROL_CHARACTERS;
	const isValidText = countCharacters(text) <= maxLength && !controlCharacters.test(text);
	if (!isValidText) {
		throw new InvalidInputError(`The ${field} must hold up to ${maxLength} characters, on one line`);
	}
	return text;
};

/**
 * Reads a text of a JSON field: a string, trimmed, or an empty text for any other value.
 *
 * @param {unknown} value - Value of the JSON field.
 * @returns {string} The text.
 */
const toText = value => (typeof value === 'string' ? value.trim() : '');

/**
 * Tells whether a text is an https address, the only one that the picture of an author may have.
 *
 * @param {string} text - Text.
 * @returns {boolean} Whether it is one.
 */
const isHttpsAddress = text => URL.canParse(text) && new URL(text).protocol === AVATAR_PROTOCOL;

/**
 * Reads the categories of a proposal, from the text of the form: a list separated by commas.
 *
 * @param {string} value - Text of the field.
 * @returns {string[]} The categories, at most MAX_PROPOSED_CATEGORIES.
 * @throws {InvalidInputError} When there are too many, or one is too long.
 */
export const readProposedCategories = value => {
	const categories = parseCategories(value);
	if (categories.length > MAX_PROPOSED_CATEGORIES) {
		throw new InvalidInputError(`A plugin has up to ${MAX_PROPOSED_CATEGORIES} categories`);
	}
	return categories.map(text => checkText({ text, maxLength: MAX_PROPOSED_TEXT_LENGTHS.category, field: 'category' }));
};

/**
 * Reads the author of a proposal, from the JSON of the form: their name, and the https address of
 * their picture or an empty text. Any other key is left out.
 *
 * @param {string} value - JSON of the field, such as `{"name":"Léa Martin","avatarUrl":""}`.
 * @returns {{ name: string, avatarUrl: string }} The author.
 * @throws {InvalidInputError} When it is not an object, or a part is too long or not an https address.
 */
export const readProposedAuthor = value => {
	const author = parseAuthor(value);
	const name = checkText({ text: toText(author.name), maxLength: MAX_PROPOSED_TEXT_LENGTHS.authorName, field: 'author' });
	const avatarUrl = checkText({
		text: toText(author.avatarUrl), maxLength: MAX_PROPOSED_TEXT_LENGTHS.authorAvatarUrl, field: 'author picture'
	});
	const isValidAvatar = avatarUrl === '' || isHttpsAddress(avatarUrl);
	if (!isValidAvatar) {
		throw new InvalidInputError('The picture of the author must be an https address');
	}
	return { name, avatarUrl };
};

/**
 * Reads one control of a proposal: a name, and three numbers whose default lies between the lowest
 * and the highest.
 *
 * @param {Object} control - Control, as the JSON of the form gives it.
 * @returns {{ name: string, default: number, min: number, max: number }} The control, without any other key.
 * @throws {InvalidInputError} When its name is empty or too long, or its numbers do not fit.
 */
const readProposedControl = control => {
	const name = checkText({ text: toText(control.name), maxLength: MAX_PROPOSED_TEXT_LENGTHS.controlName, field: 'control name' });
	const { default: defaultValue, min, max } = control;
	const areNumbers = [defaultValue, min, max].every(Number.isFinite);
	const isValidControl = name !== '' && areNumbers && min <= defaultValue && defaultValue <= max;
	if (!isValidControl) {
		throw new InvalidInputError('Each control needs a name, and a default between its min and its max');
	}
	return { name, default: defaultValue, min, max };
};

/**
 * Reads the controls of a proposal, from the JSON of the form.
 *
 * @param {string} value - JSON of the field: a list of controls.
 * @returns {Array<{ name: string, default: number, min: number, max: number }>} The controls.
 * @throws {InvalidInputError} When it is not a list of valid controls, or holds too many.
 */
export const readProposedControls = value => {
	const controls = parseControlPorts(value);
	if (controls.length > MAX_PROPOSED_CONTROLS) {
		throw new InvalidInputError(`A plugin has up to ${MAX_PROPOSED_CONTROLS} controls`);
	}
	return controls.map(readProposedControl);
};

/**
 * Reads one text field of a proposal.
 *
 * @param {Object} params
 * @param {string} params.field - Field, such as `brand`.
 * @param {string} params.value - Its value in the form.
 * @returns {string} The text, trimmed.
 * @throws {InvalidInputError} When it is too long or holds a control character.
 */
const readProposedText = ({ field, value }) => {
	const isDescription = field === 'description';
	const maxLength = isDescription ? MAX_PROPOSED_DESCRIPTION_LENGTH : MAX_PROPOSED_TEXT_LENGTHS[field];
	return checkText({ text: value.trim(), maxLength, field, isMultiline: isDescription });
};

/**
 * Reads the official page of a proposal: an http or https address, on one line.
 *
 * @param {string} value - Value of the field.
 * @returns {string | null} The address, or null when the field is empty.
 * @throws {InvalidInputError} When it is another address, or one that is too long.
 */
const readProposedOfficialUrl = value => parseOfficialUrl(
	checkText({ text: value.trim(), maxLength: MAX_PROPOSED_TEXT_LENGTHS.officialUrl, field: 'official page' })
);

/**
 * Reads the licence of a proposal.
 *
 * @param {string} value - Value of the field.
 * @returns {string | null} The licence, or null when the field is empty.
 * @throws {InvalidInputError} When it is too long or holds a control character.
 */
const readProposedLicence = value => parseOptionalText(readProposedText({ field: 'licence', value }));

/**
 * Reads the name of the download of a proposal.
 *
 * @param {string} value - Value of the field.
 * @returns {string | null} The name, or null when the field is empty.
 * @throws {InvalidInputError} When it is too long or holds a control character.
 */
const readProposedPackage = value => parseOptionalText(
	checkText({ text: value.trim(), maxLength: MAX_PROPOSED_TEXT_LENGTHS.package, field: 'download name' })
);

/** Readers of the fields of a proposal that are not plain texts, or whose empty text means unknown */
const FIELD_READERS = {
	categories: readProposedCategories,
	author: readProposedAuthor,
	officialUrl: readProposedOfficialUrl,
	systems: parseSystems,
	price: parsePrice,
	licence: readProposedLicence,
	package: readProposedPackage,
	controlPorts: readProposedControls
};

/**
 * Reads the fields that a proposal gives, from the text fields of its form. A field that the form
 * leaves out is left out; the name and the brand, once given, may not be empty.
 *
 * @param {Record<string, unknown>} body - Text fields of the multipart form.
 * @returns {ProposedFields} The fields given.
 * @throws {InvalidInputError} When a field is invalid, or the name gives no id.
 */
export const readProposedFields = body => {
	const givenFields = PROPOSED_FIELDS.filter(field => typeof body?.[field] === 'string');
	const fields = Object.fromEntries(givenFields.map(field => {
		const value = body[field];
		const readField = FIELD_READERS[field];
		return [field, readField ? readField(value) : readProposedText({ field, value })];
	}));
	const emptyField = REQUIRED_FIELDS.find(field => fields[field] === '');
	if (emptyField) {
		throw new InvalidInputError(`The ${emptyField} may not be empty`);
	}
	const id = fields.name === undefined ? null : toPluginId(fields.name);
	const hasUnusableName = id !== null && (id === '' || id.length > MAX_PLUGIN_ID_LENGTH);
	if (hasUnusableName) {
		throw new InvalidInputError('The name needs a letter or a digit');
	}
	return fields;
};

/**
 * Reads a proposed new plugin: its fields, of which the name and the brand are required, and the
 * id that its name gives.
 *
 * @param {Record<string, unknown>} body - Text fields of the multipart form.
 * @returns {{ pluginId: string, fields: ProposedFields }} The id of the plugin and its fields.
 * @throws {InvalidInputError} When a field is invalid or a required one is missing.
 */
export const readProposedPlugin = body => {
	const fields = readProposedFields(body);
	const missingField = REQUIRED_FIELDS.find(field => fields[field] === undefined);
	if (missingField) {
		throw new InvalidInputError(`Missing ${missingField}`);
	}
	return { pluginId: toPluginId(fields.name), fields };
};

/**
 * Gives the systems of a plugin as a list, so that two of them compare whatever the order in which
 * they were written.
 *
 * @param {unknown} systems - Formats of each system, or null when they are not known.
 * @returns {Array<[string, string[]]>} Each known system with its formats, in the order of
 *   PLUGIN_FORMATS, and none for another value.
 */
const toComparableSystems = systems => Object.entries(PLUGIN_FORMATS)
	.filter(([system]) => Array.isArray(systems?.[system]))
	.map(([system, systemFormats]) => [system, systemFormats.filter(format => systems[system].includes(format))]);

/**
 * Gives a value of a plugin in the shape that a proposal gives it, so that the two compare: a text
 * trimmed, a fact that is not known as an empty text, the author and the controls with their keys
 * of a proposal only.
 *
 * @param {Object} params
 * @param {string} params.field - Field, such as `author`.
 * @param {unknown} params.value - Its value in the plugin or in the proposal.
 * @returns {unknown} The value to compare.
 */
const toComparableValue = ({ field, value }) => {
	if (field === 'categories') {
		return Array.isArray(value) ? value : [];
	}
	if (field === 'author') {
		return { name: toText(value?.name), avatarUrl: toText(value?.avatarUrl) };
	}
	if (field === 'systems') {
		return toComparableSystems(value);
	}
	if (field === 'controlPorts') {
		const controls = Array.isArray(value) ? value : [];
		return controls.map(control => ({ name: toText(control?.name), default: control?.default, min: control?.min, max: control?.max }));
	}
	return toText(value);
};

/**
 * Keeps the proposed fields that change a plugin, so that approving the proposal later writes them
 * alone, over whatever the owner changed in the meantime.
 *
 * @param {Object} params
 * @param {Record<string, unknown>} params.plugin - Plugin as the API gives it.
 * @param {ProposedFields} params.fields - Proposed fields, as readProposedFields gives them.
 * @returns {ProposedFields} The fields whose value differs from the one of the plugin.
 */
export const toProposedChanges = ({ plugin, fields }) => Object.fromEntries(Object.entries(fields).filter(([field, value]) => {
	const current = JSON.stringify(toComparableValue({ field, value: plugin?.[field] }));
	return current !== JSON.stringify(toComparableValue({ field, value }));
}));

/**
 * Tells whether the first bytes of a picture match its type.
 *
 * @param {Object} params
 * @param {Uint8Array} params.bytes - First bytes of the picture.
 * @param {string} params.type - Its type, such as `image/png`.
 * @returns {boolean} Whether they match one of IMAGE_SIGNATURES.
 */
export const hasImageSignature = ({ bytes, type }) => {
	const parts = IMAGE_SIGNATURES[type];
	if (!parts) {
		return false;
	}
	return parts.every(({ offset, bytes: expected }) => expected.every((byte, index) => bytes[offset + index] === byte));
};

/**
 * Reads the picture of a proposal: a picture of an accepted type and size, as for the owner, whose
 * first bytes also match its type, so that no other file hides behind an image type.
 *
 * @param {File | undefined} file - File of the `image` field, if any.
 * @returns {Promise<File | null>} The picture, or null when the form holds none.
 * @throws {InvalidInputError} When the file is not such a picture.
 */
export const readProposedImage = async file => {
	const image = readPluginImage(file);
	if (!image) {
		return null;
	}
	const bytes = new Uint8Array(await image.slice(0, SIGNATURE_LENGTH).arrayBuffer());
	if (!hasImageSignature({ bytes, type: image.type })) {
		throw new InvalidInputError('The picture is not a PNG, JPEG, GIF or WebP image');
	}
	return image;
};
