import { describe, expect, it } from 'vitest';

import { countCharacters, isHttpsAddress, toComparableText, toSavedText } from './proposal-text.js';

describe('toSavedText', () => {
	it.each([
		['spaces around it', '  Tape Echo ', 'Tape Echo'],
		['the line breaks of a form', 'One\r\nTwo\r\n\r\nThree', 'One\nTwo\n\nThree'],
		['a lone carriage return', 'One\rTwo', 'One\nTwo'],
		['line breaks already as saved', 'One\nTwo', 'One\nTwo'],
		['a line break at its end', 'One\r\n', 'One'],
		['nothing but blanks', ' \r\n\t ', '']
	])('gives a text with %s as it is saved', (_, value, saved) => {
		expect(toSavedText(value)).toBe(saved);
	});

	it.each([undefined, null, 12, ['One'], { text: 'One' }])('gives an empty text for %j', value => {
		expect(toSavedText(value)).toBe('');
	});
});

describe('toComparableText', () => {
	it.each([
		['line breaks of a form', 'One\r\nTwo'],
		['blanks at the end of a line', 'One \t\nTwo'],
		['blanks at the end of a line of a form', 'One  \r\nTwo'],
		['blanks at the end of the text', 'One\nTwo \n ']
	])('gives the same text with %s', (_, value) => {
		expect(toComparableText(value)).toBe('One\nTwo');
	});

	it.each([
		['a blank line added', 'One\n\nTwo'],
		['a space at the start of a line', 'One\n Two'],
		['a space within a line', 'O ne\nTwo'],
		['a capital letter', 'one\nTwo']
	])('gives another text with %s', (_, value) => {
		expect(toComparableText(value)).toBe(value);
	});

	it.each([undefined, null, 12, ['One']])('gives an empty text for %j', value => {
		expect(toComparableText(value)).toBe('');
	});
});

describe('countCharacters', () => {
	it.each([
		['', 0],
		['Tape', 4],
		['One\nTwo', 7],
		['🎸🎸', 2]
	])('counts %j as %i', (text, count) => {
		expect(countCharacters(text)).toBe(count);
	});
});

describe('isHttpsAddress', () => {
	it('takes an https address', () => {
		expect(isHttpsAddress('https://example.org/lea.png')).toBe(true);
	});

	it.each(['', 'lea.png', '//example.org/lea.png', 'http://example.org/lea.png', 'https://', 'data:image/png;base64,AA'])('refuses %j', text => {
		expect(isHttpsAddress(text)).toBe(false);
	});
});
