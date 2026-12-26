import { describe, expect, it } from 'vitest';

import { toImageFile } from '../../test/images.js';
import { MAX_PLUGIN_IMAGE_BYTES } from '../constants.js';
import { InvalidInputError } from '../errors.js';
import { MAX_PROPOSED_CATEGORIES, MAX_PROPOSED_CONTROLS, MAX_PROPOSED_TEXT_LENGTHS } from '../proposal-limits.js';
import {
	hasImageSignature,
	readProposedAuthor,
	readProposedCategories,
	readProposedControls,
	readProposedFields,
	readProposedImage,
	readProposedPlugin,
	toProposedChanges
} from './proposal-form.js';

// The fields of the plugin form of the admin, which sends every value as text
const FORM = {
	name: ' LM Tape Echo ',
	label: 'Tape Echo',
	brand: 'LM Audio',
	version: '1:1.2-0',
	uri: 'http://example.org/plugins/lm-tape-echo',
	description: 'A tape delay.\nWith wow and flutter.',
	categories: 'Delay, Modulator',
	author: '{"name":"Léa Martin","avatarUrl":"","team":"LM"}',
	controlPorts: '[{"name":"Time","default":350,"min":20,"max":2000,"symbol":"time"}]',
	pedalboardCount: '999'
};

// The plugin of FORM, as the API gives it
const PLUGIN = {
	_id: 'lm-tape-echo',
	name: 'LM Tape Echo',
	label: 'Tape Echo',
	brand: 'LM Audio',
	version: '1:1.2-0',
	uri: 'http://example.org/plugins/lm-tape-echo',
	description: 'A tape delay.\nWith wow and flutter.',
	categories: ['Delay', 'Modulator'],
	author: { avatarUrl: '', name: 'Léa Martin' },
	controlPorts: [{ default: 350, max: 2000, min: 20, name: 'Time', symbol: 'time' }],
	pedalboardCount: 12,
	stable: true
};

// The published facts, as the form sends them
const FACTS_FORM = {
	officialUrl: ' https://lm-audio.example/tape-echo ',
	systems: '{"macos":["au","vst3"],"linux":["lv2"],"windows":[]}',
	price: 'free',
	licence: ' MIT ',
	package: ' LM Audio '
};

// The same facts, as a plugin holds them
const FACTS = {
	officialUrl: 'https://lm-audio.example/tape-echo',
	systems: { linux: ['lv2'], windows: [], macos: ['vst3', 'au'] },
	price: 'free',
	licence: 'MIT',
	package: 'LM Audio'
};

// The facts of a plugin about which nothing is known, as the API gives them
const UNKNOWN_FACTS = { officialUrl: null, systems: null, price: null, licence: null, package: null };

// Control characters, built from their codes
const NUL = String.fromCharCode(0);
const BELL = String.fromCharCode(7);

/**
 * Builds the JSON of a list of controls.
 *
 * @param {number} count - Number of controls.
 * @returns {string} The JSON, each control valid.
 */
const toControlsJson = count => JSON.stringify(Array.from({ length: count }, (_, index) => ({
	name: `Control ${index}`, default: 0.5, min: 0, max: 1
})));

describe('readProposedFields', () => {
	it('reads the fields of the form, trimmed, without the count of pedalboards', () => {
		expect(readProposedFields(FORM)).toEqual({
			name: 'LM Tape Echo',
			label: 'Tape Echo',
			brand: 'LM Audio',
			version: '1:1.2-0',
			uri: 'http://example.org/plugins/lm-tape-echo',
			description: 'A tape delay.\nWith wow and flutter.',
			categories: ['Delay', 'Modulator'],
			author: { name: 'Léa Martin', avatarUrl: '' },
			controlPorts: [{ name: 'Time', default: 350, min: 20, max: 2000 }]
		});
	});

	it.each([undefined, null, {}, { other: 'x' }, { name: ['a', 'b'] }])('gives no field for the body %j', body => {
		expect(readProposedFields(body)).toEqual({});
	});

	it('reads the published facts, trimmed, with the systems in the order of the site', () => {
		expect(readProposedFields(FACTS_FORM)).toEqual(FACTS);
	});

	it('reads the empty facts as unknown ones', () => {
		const emptyFacts = { officialUrl: ' ', systems: '{}', price: '', licence: '  ', package: '' };

		expect(readProposedFields(emptyFacts)).toEqual(UNKNOWN_FACTS);
	});

	it('leaves out the facts that the form leaves out', () => {
		expect(readProposedFields({ label: 'Echo', price: 'paid' })).toEqual({ label: 'Echo', price: 'paid' });
	});

	it.each([
		['officialUrl', 'javascript:alert(1)'],
		['officialUrl', 'ftp://lm-audio.example/tape-echo'],
		['officialUrl', 'lm-audio.example/tape-echo'],
		['officialUrl', 'https://'],
		['officialUrl', 'https://lm-audio.example/tape\necho'],
		['systems', '{"beos":["lv2"]}'],
		['systems', '{"windows":["au"]}'],
		['systems', '{"linux":"lv2"}'],
		['systems', '["linux"]'],
		['systems', 'linux'],
		['price', '9.99'],
		['price', 'Free'],
		['licence', 'GPL\nMIT'],
		['package', `LM${NUL}Audio`]
	])('refuses the %s %j', (field, value) => {
		expect(() => readProposedFields({ [field]: value })).toThrow(InvalidInputError);
	});

	it('takes an official page of the longest length, and refuses one more', () => {
		const start = 'https://lm-audio.example/';
		const officialUrl = start.padEnd(MAX_PROPOSED_TEXT_LENGTHS.officialUrl, 'a');

		expect(readProposedFields({ officialUrl })).toEqual({ officialUrl });
		expect(() => readProposedFields({ officialUrl: `${officialUrl}a` })).toThrow(InvalidInputError);
	});

	it.each(['name', 'brand'])('refuses an empty %s', field => {
		expect(() => readProposedFields({ [field]: '  ' })).toThrow(InvalidInputError);
	});

	it('accepts empty optional texts', () => {
		expect(readProposedFields({ label: ' ', version: '', uri: '', description: '' })).toEqual({
			label: '', version: '', uri: '', description: ''
		});
	});

	it.each(['***', '- -'])('refuses the name %j, which gives no id', name => {
		expect(() => readProposedFields({ name })).toThrow(InvalidInputError);
	});

	it.each(['name', 'label', 'brand', 'version', 'uri', 'licence', 'package'])('takes a %s of the longest length, and refuses one more', field => {
		const maxLength = MAX_PROPOSED_TEXT_LENGTHS[field];

		expect(readProposedFields({ [field]: 'a'.repeat(maxLength) })[field]).toHaveLength(maxLength);
		expect(() => readProposedFields({ [field]: 'a'.repeat(maxLength + 1) })).toThrow(InvalidInputError);
	});

	it('counts an emoji as one character', () => {
		const name = `a${'🎸'.repeat(MAX_PROPOSED_TEXT_LENGTHS.name - 1)}`;

		expect(readProposedFields({ name }).name).toBe(name);
	});

	it.each(['Tape\nEcho', 'Tape\tEcho', `Tape${NUL}Echo`])('refuses a control character in a line: %j', name => {
		expect(() => readProposedFields({ name })).toThrow(InvalidInputError);
	});

	it('keeps the line breaks and the tabs of the description, and refuses other control characters', () => {
		expect(readProposedFields({ description: 'One\r\nTwo\tthree' }).description).toBe('One\nTwo\tthree');
		expect(() => readProposedFields({ description: `One${BELL}` })).toThrow(InvalidInputError);
	});

	it('takes a description of the longest length, and refuses one more', () => {
		const description = 'a'.repeat(MAX_PROPOSED_TEXT_LENGTHS.description);

		expect(readProposedFields({ description }).description).toBe(description);
		expect(() => readProposedFields({ description: `${description}a` })).toThrow(InvalidInputError);
	});

	it('counts each line break of a form as one character of the description', () => {
		const lines = 'a\n'.repeat(MAX_PROPOSED_TEXT_LENGTHS.description / 2 - 1);
		const longest = `${lines}🎸a`;
		const toFormText = text => text.replaceAll('\n', '\r\n');

		expect(readProposedFields({ description: toFormText(longest) }).description).toBe(longest);
		expect(() => readProposedFields({ description: toFormText(`${longest}a`) })).toThrow(InvalidInputError);
	});

	it('does not count the spaces around a text', () => {
		const name = 'a'.repeat(MAX_PROPOSED_TEXT_LENGTHS.name);

		expect(readProposedFields({ name: `  ${name}  ` }).name).toBe(name);
	});
});

describe('readProposedPlugin', () => {
	it('gives the id that the name makes, with the fields', () => {
		const { pluginId, fields } = readProposedPlugin(FORM);

		expect(pluginId).toBe('lm-tape-echo');
		expect(fields.name).toBe('LM Tape Echo');
	});

	it.each(['name', 'brand'])('refuses a plugin without a %s', field => {
		const form = { ...FORM };
		delete form[field];

		expect(() => readProposedPlugin(form)).toThrow(InvalidInputError);
	});
});

describe('readProposedCategories', () => {
	it('reads a list separated by commas', () => {
		expect(readProposedCategories(' Delay ,, Reverb ')).toEqual(['Delay', 'Reverb']);
		expect(readProposedCategories('')).toEqual([]);
	});

	it('takes the most categories, and refuses one more', () => {
		const categories = Array.from({ length: MAX_PROPOSED_CATEGORIES }, (_, index) => `C${index}`);

		expect(readProposedCategories(categories.join(','))).toHaveLength(MAX_PROPOSED_CATEGORIES);
		expect(() => readProposedCategories([...categories, 'More'].join(','))).toThrow(InvalidInputError);
	});

	it('refuses a category that is too long', () => {
		expect(() => readProposedCategories('a'.repeat(MAX_PROPOSED_TEXT_LENGTHS.category + 1))).toThrow(InvalidInputError);
	});
});

describe('readProposedAuthor', () => {
	it('keeps the name and the https address of the picture alone', () => {
		const author = readProposedAuthor('{"name":" Léa ","avatarUrl":"https://example.org/lea.png","id":7}');

		expect(author).toEqual({ name: 'Léa', avatarUrl: 'https://example.org/lea.png' });
	});

	it('gives empty texts for missing or other values', () => {
		expect(readProposedAuthor('{"name":7}')).toEqual({ name: '', avatarUrl: '' });
	});

	it.each(['"Léa"', '[]', 'null', 'not json'])('refuses the author %s', value => {
		expect(() => readProposedAuthor(value)).toThrow(InvalidInputError);
	});

	it.each(['http://example.org/lea.png', 'javascript:alert(1)', 'lea.png', 'data:image/png;base64,AA'])(
		'refuses the picture address %s',
		avatarUrl => {
			expect(() => readProposedAuthor(JSON.stringify({ name: 'Léa', avatarUrl }))).toThrow(InvalidInputError);
		}
	);

	it('refuses a name that is too long', () => {
		const name = 'a'.repeat(MAX_PROPOSED_TEXT_LENGTHS.authorName + 1);

		expect(() => readProposedAuthor(JSON.stringify({ name }))).toThrow(InvalidInputError);
	});
});

describe('readProposedControls', () => {
	it('keeps the name and the three numbers of each control', () => {
		expect(readProposedControls('[{"name":" Mix ","default":0,"min":0,"max":1,"symbol":"mix"}]')).toEqual([
			{ name: 'Mix', default: 0, min: 0, max: 1 }
		]);
		expect(readProposedControls('[]')).toEqual([]);
	});

	it('takes the most controls, and refuses one more', () => {
		expect(readProposedControls(toControlsJson(MAX_PROPOSED_CONTROLS))).toHaveLength(MAX_PROPOSED_CONTROLS);
		expect(() => readProposedControls(toControlsJson(MAX_PROPOSED_CONTROLS + 1))).toThrow(InvalidInputError);
	});

	it.each([
		['no name', { name: ' ', default: 0, min: 0, max: 1 }],
		['a name too long', { name: 'a'.repeat(MAX_PROPOSED_TEXT_LENGTHS.controlName + 1), default: 0, min: 0, max: 1 }],
		['a number as text', { name: 'Mix', default: '0.5', min: 0, max: 1 }],
		['a missing number', { name: 'Mix', default: 0.5, min: 0 }],
		['a null number', { name: 'Mix', default: null, min: 0, max: 1 }],
		['a min above the max', { name: 'Mix', default: 0.5, min: 1, max: 0 }],
		['a default below the min', { name: 'Mix', default: -1, min: 0, max: 1 }],
		['a default above the max', { name: 'Mix', default: 2, min: 0, max: 1 }]
	])('refuses a control with %s', (_, control) => {
		expect(() => readProposedControls(JSON.stringify([control]))).toThrow(InvalidInputError);
	});

	it.each(['{}', '[1]', '[null]', 'not json'])('refuses the controls %s', value => {
		expect(() => readProposedControls(value)).toThrow(InvalidInputError);
	});
});

describe('toProposedChanges', () => {
	it('keeps nothing when the form repeats the plugin, whatever the order of the keys', () => {
		expect(toProposedChanges({ plugin: PLUGIN, fields: readProposedFields(FORM) })).toEqual({});
	});

	it('keeps the fields that change', () => {
		const fields = readProposedFields({
			...FORM,
			description: 'A tape delay, explained.',
			controlPorts: '[{"name":"Time","default":400,"min":20,"max":2000}]'
		});

		expect(toProposedChanges({ plugin: PLUGIN, fields })).toEqual({
			description: 'A tape delay, explained.',
			controlPorts: [{ name: 'Time', default: 400, min: 20, max: 2000 }]
		});
	});

	it.each([
		['a form', 'One\r\nTwo'],
		['a file of data', 'One\nTwo']
	])('sees no change between the same lines, saved from %s', (_, description) => {
		const fields = readProposedFields({ description: 'One\r\nTwo' });

		expect(toProposedChanges({ plugin: { ...PLUGIN, description }, fields })).toEqual({});
	});

	it.each([
		['line', 'One  \r\nTwo'],
		['text', 'One\r\nTwo \r\n']
	])('sees no change in blanks at the end of a %s, on either side', (_, text) => {
		const plugin = { ...PLUGIN, description: 'One\nTwo' };

		expect(toProposedChanges({ plugin, fields: readProposedFields({ description: text }) })).toEqual({});
		expect(toProposedChanges({ plugin: { ...PLUGIN, description: text }, fields: { description: 'One\nTwo' } })).toEqual({});
	});

	it('sees a blank line within a description as a change', () => {
		const fields = readProposedFields({ description: 'One\r\n\r\nTwo' });

		expect(toProposedChanges({ plugin: { ...PLUGIN, description: 'One\nTwo' }, fields })).toEqual({ description: 'One\n\nTwo' });
	});

	it('sees a new order of the categories as a change', () => {
		const fields = readProposedFields({ categories: 'Modulator, Delay' });

		expect(toProposedChanges({ plugin: PLUGIN, fields })).toEqual({ categories: ['Modulator', 'Delay'] });
	});

	it('compares with empty values when the plugin lacks a field', () => {
		const fields = readProposedFields({ label: '', categories: '', author: '{"name":""}', controlPorts: '[]', uri: 'x' });

		expect(toProposedChanges({ plugin: { _id: 'x' }, fields })).toEqual({ uri: 'x' });
		expect(toProposedChanges({ plugin: null, fields: { brand: 'MDA' } })).toEqual({ brand: 'MDA' });
	});

	it('keeps no fact that the plugin has already, whatever the order of its systems and formats', () => {
		const systems = { macos: ['au', 'vst3'], windows: [], linux: ['lv2'] };
		const plugin = { ...PLUGIN, ...FACTS, systems };

		expect(toProposedChanges({ plugin, fields: readProposedFields(FACTS_FORM) })).toEqual({});
	});

	it.each([
		['null facts', UNKNOWN_FACTS],
		['no fact', {}],
		['facts of another type', { officialUrl: 7, systems: 'linux', price: [], licence: {}, package: false }]
	])('sees no change between empty facts and a plugin with %s', (_, facts) => {
		expect(toProposedChanges({ plugin: { ...PLUGIN, ...facts }, fields: UNKNOWN_FACTS })).toEqual({});
	});

	it('keeps the facts that a plugin lacks, and the ones that the proposal removes', () => {
		const emptyPlugin = { ...PLUGIN, ...UNKNOWN_FACTS };

		expect(toProposedChanges({ plugin: emptyPlugin, fields: FACTS })).toEqual(FACTS);
		expect(toProposedChanges({ plugin: { ...PLUGIN, ...FACTS }, fields: UNKNOWN_FACTS })).toEqual(UNKNOWN_FACTS);
	});

	it.each([
		['a format more', { linux: ['lv2', 'vst3'], windows: [], macos: ['vst3', 'au'] }],
		['a system less', { linux: ['lv2'], macos: ['vst3', 'au'] }],
		['another system without a format', { linux: [], windows: [], macos: ['vst3', 'au'] }]
	])('sees %s as a change of the systems', (_, systems) => {
		expect(toProposedChanges({ plugin: FACTS, fields: { ...FACTS, systems } })).toEqual({ systems });
	});
});

describe('hasImageSignature', () => {
	it.each(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])('knows the first bytes of %s', async type => {
		const bytes = new Uint8Array(await toImageFile({ type }).arrayBuffer());

		expect(hasImageSignature({ bytes, type })).toBe(true);
	});

	it('refuses bytes of another type', async () => {
		const bytes = new Uint8Array(await toImageFile({ type: 'image/gif' }).arrayBuffer());

		expect(hasImageSignature({ bytes, type: 'image/png' })).toBe(false);
	});

	it.each([
		['image/svg+xml', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>')],
		['image/png', new Uint8Array(0)],
		['image/webp', new TextEncoder().encode('RIFF')]
	])('refuses %s with too few or unknown bytes', (type, bytes) => {
		expect(hasImageSignature({ bytes, type })).toBe(false);
	});
});

describe('readProposedImage', () => {
	it('gives a picture whose first bytes match its type', async () => {
		const image = toImageFile({ type: 'image/webp', name: 'pedal.webp' });

		await expect(readProposedImage(image)).resolves.toBe(image);
	});

	it.each([undefined, null, new File([], 'empty.png', { type: 'image/png' })])('gives null without a picture: %s', async file => {
		await expect(readProposedImage(file)).resolves.toBeNull();
	});

	it('refuses a file whose bytes do not match its type', async () => {
		const page = new File(['<html><script>alert(1)</script></html>'], 'pedal.png', { type: 'image/png' });

		await expect(readProposedImage(page)).rejects.toThrow(InvalidInputError);
	});

	it.each([
		['a type that is not accepted', toImageFile({ type: 'image/svg+xml' })],
		['a picture too large', toImageFile({ size: MAX_PLUGIN_IMAGE_BYTES + 1 })]
	])('refuses %s', async (_, file) => {
		await expect(readProposedImage(file)).rejects.toThrow(InvalidInputError);
	});
});
