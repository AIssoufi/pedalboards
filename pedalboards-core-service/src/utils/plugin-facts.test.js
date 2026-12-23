import { describe, expect, it } from 'vitest';

import { InvalidInputError } from '../errors.js';
import { parseOfficialUrl, parseOptionalText, parsePrice, parseSystems } from './plugin-facts.js';

const EMPTY_VALUES = ['', '  ', '\n'];

describe('parseOptionalText', () => {
	it('trims the text', () => {
		expect(parseOptionalText(' GPL-3.0-or-later ')).toBe('GPL-3.0-or-later');
	});

	it.each(EMPTY_VALUES)('gives null for %j', value => {
		expect(parseOptionalText(value)).toBeNull();
	});
});

describe('parseOfficialUrl', () => {
	it.each([
		'https://example.com/',
		'http://quitte.de/dsp/caps.html#AutoFilter',
		'HTTPS://Example.com/a?b=c'
	])('keeps the address %s as it is typed', address => {
		expect(parseOfficialUrl(` ${address} `)).toBe(address);
	});

	it.each(EMPTY_VALUES)('gives null for %j', value => {
		expect(parseOfficialUrl(value)).toBeNull();
	});

	it.each([
		'example.com',
		'www.example.com/page',
		'//example.com',
		'https:example.com',
		'https:/example.com',
		'https://',
		'https://exa mple.com',
		'https://exa%20mple.com',
		'javascript:alert(1)',
		'javascript://example.com/%0Aalert(1)',
		'java\nscript:alert(1)',
		'data:text/html,<script>alert(1)</script>',
		'ftp://example.com',
		'mailto:me@example.com',
		'see https://example.com'
	])('refuses %j', value => {
		expect(() => parseOfficialUrl(value)).toThrow(InvalidInputError);
	});
});

describe('parseSystems', () => {
	it('gives the formats of each system, a system without a format included', () => {
		expect(parseSystems('{"linux":["lv2","ladspa"],"windows":[],"macos":["au"]}')).toEqual({
			linux: ['lv2', 'ladspa'],
			windows: [],
			macos: ['au']
		});
	});

	it('gives the systems and the formats in the order of the lists, each format once', () => {
		expect(JSON.stringify(parseSystems('{"macos":["standalone","au","au"],"linux":["vst3","lv2"]}')))
			.toBe('{"linux":["lv2","vst3"],"macos":["au","standalone"]}');
	});

	it.each([...EMPTY_VALUES, '{}'])('gives null for %j, which names no system', value => {
		expect(parseSystems(value)).toBeNull();
	});

	it.each([
		['a system out of the list', '{"linux":["lv2"],"haiku":[]}'],
		['the name of a system in place of its id', '{"Linux":["lv2"]}'],
		['a key that every object has', '{"constructor":[]}'],
		['the key __proto__', '{"__proto__":["lv2"]}'],
		['a format out of the list', '{"linux":["lv2","aax"]}'],
		['AU on Linux', '{"linux":["au"]}'],
		['AU on Windows', '{"windows":["au"]}'],
		['a format that is not a text', '{"linux":[["lv2"]]}'],
		['formats that are not a list', '{"linux":"lv2"}'],
		['no formats', '{"linux":null}'],
		['a list', '["linux"]'],
		['null', 'null'],
		['a text', '"linux"'],
		['a broken JSON', '{"linux":']
	])('refuses %s', (title, value) => {
		expect(() => parseSystems(value)).toThrow(InvalidInputError);
	});
});

describe('parsePrice', () => {
	it.each(['free', 'paid'])('accepts %s', price => {
		expect(parsePrice(price)).toBe(price);
	});

	it.each(EMPTY_VALUES)('gives null for %j', value => {
		expect(parsePrice(value)).toBeNull();
	});

	it.each(['Free', 'unknown', 'null', '10', '0'])('refuses %j', value => {
		expect(() => parsePrice(value)).toThrow(InvalidInputError);
	});
});
