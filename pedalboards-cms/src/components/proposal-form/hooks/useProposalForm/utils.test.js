// Utils
import { toFormValues, validatePluginForm } from '../../../plugin-form/utils';
import { hasProposedChanges, validateProposalForm } from './utils';

// Constants
import { CHECKED_FIELDS } from '../../../plugin-form/constants';

const TAPE_ECHO = {
  _id: 'lm-tape-echo',
  name: 'LM Tape Echo',
  label: 'Tape Echo',
  brand: 'LM Audio',
  version: '1.2',
  categories: ['Delay', 'Reverb'],
  description: 'A tape delay.\nWith wow.',
  author: { name: 'Léa Martin', avatarUrl: 'https://lm-audio.example/lea.png' },
  officialUrl: 'https://lm-audio.example/tape-echo',
  systems: { macos: ['vst3', 'au'] },
  price: 'paid',
  licence: 'MIT',
  package: 'LM Audio',
  controlPorts: [{
    name: 'Wow', default: 0.2, min: 0, max: 1, symbol: 'wow'
  }]
};
const VALUES = toFormValues({ plugin: TAPE_ECHO });
const PICTURE = new File(['png'], 'echo.png', { type: 'image/png' });
const NO_ERRORS = {
  ...Object.fromEntries(CHECKED_FIELDS.map(field => [field, ''])), picture: '', controlPorts: ['']
};
const NAME_REQUIRED = 'The name is required: it gives the id of the plugin.';
const ADDRESS_START = 'https://a.example/';

const toText = length => 'x'.repeat(length);
const toAddress = length => ADDRESS_START.padEnd(length, 'x');
const toCategories = count => Array.from({ length: count }, (item, index) => `Category ${index}`);
const checkValues = changes => validateProposalForm({ values: { ...VALUES, ...changes } });
const checkPort = changes => checkValues({
  controlPorts: [{ ...VALUES.controlPorts[0], ...changes }]
}).controlPorts;

describe('validateProposalForm', () => {
  it('finds no problem in a valid plugin', () => {
    expect(checkValues({})).toEqual(NO_ERRORS);
  });

  it.each([
    ['name', 60, toText],
    ['label', 40, toText],
    ['brand', 40, toText],
    ['version', 30, toText],
    ['uri', 300, toText],
    ['description', 2000, toText],
    ['authorName', 60, toText],
    ['authorAvatarUrl', 300, toAddress],
    ['officialUrl', 300, toAddress],
    ['licence', 80, toText],
    ['package', 60, toText]
  ])('limits the field %s to %i characters', (field, maxLength, toValue) => {
    expect(checkValues({ [field]: toValue(maxLength) })).toEqual(NO_ERRORS);
    expect(checkValues({ [field]: toValue(maxLength + 1) })).toEqual({
      ...NO_ERRORS, [field]: `Use ${maxLength.toLocaleString('en')} characters at most.`
    });
  });

  it('counts the text as it is saved: trimmed, an emoji and a line break as one character', () => {
    expect(checkValues({ name: `  ${toText(60)}  ` }).name).toBe('');
    expect(checkValues({ description: `😀\r\n${toText(1998)}` }).description).toBe('');
    expect(checkValues({ description: `😀\r\n${toText(1999)}` }).description).toBe('Use 2,000 characters at most.');
  });

  it('gives a field one message, the length last', () => {
    expect(checkValues({ name: ' '.repeat(61) }).name).toBe(NAME_REQUIRED);
    expect(checkValues({ officialUrl: toText(301) }).officialUrl)
      .toBe('Enter a full address that starts with https:// or http://.');
    expect(checkValues({ authorAvatarUrl: toText(301) }).authorAvatarUrl)
      .toBe('Enter a full address that starts with https://.');
  });

  it.each(['http://a.example/me.png', 'a.example/me.png', 'https://', 'javascript:alert(1)'])('refuses %p as the picture of the author', authorAvatarUrl => {
    expect(checkValues({ authorAvatarUrl }).authorAvatarUrl)
      .toBe('Enter a full address that starts with https://.');
  });

  it.each(['', '   ', ' https://a.example/me.png ', undefined, null, 42])('takes %p as the picture of the author', authorAvatarUrl => {
    expect(checkValues({ authorAvatarUrl }).authorAvatarUrl).toBe('');
  });

  it.each([
    ['8 categories', toCategories(8), ''],
    ['9 categories', toCategories(9), 'Use 8 categories at most.'],
    ['a repeated category, saved once', [...toCategories(8), 'category 0'], ''],
    ['a category of 30 characters', [toText(30)], ''],
    ['a category of 31 characters', ['Delay', toText(31)], 'Use 30 characters at most for each category.'],
    ['too many categories, one of them too long', [...toCategories(8), toText(31)], 'Use 8 categories at most.'],
    ['no category', [], ''],
    ['a value that is no list', 'Delay', ''],
    ['a missing list', undefined, '']
  ])('checks %s', (label, categories, expected) => {
    expect(checkValues({ categories }).categories).toBe(expected);
  });

  it.each([
    ['a name of 40 characters', { name: toText(40) }, ''],
    ['a name of 41 characters', { name: toText(41) }, 'Use 40 characters at most.'],
    ['a long name before a wrong value', { name: toText(41), default: '9' }, 'Use 40 characters at most.'],
    ['a name of 40 characters between spaces', { name: ` ${toText(40)} ` }, '']
  ])('checks a control with %s', (label, changes, expected) => {
    expect(checkPort(changes)).toEqual([expected]);
  });

  it.each([{ name: ' ' }, { default: '9' }, { min: 'low' }])('keeps the message of the form of the owner for a control with %j', changes => {
    const values = { ...VALUES, controlPorts: [{ ...VALUES.controlPorts[0], ...changes }] };
    const [message] = validatePluginForm({ values }).controlPorts;

    expect(message).not.toBe('');
    expect(checkPort(changes)).toEqual([message]);
  });

  it('asks for the picture of a new plugin only', () => {
    expect(validateProposalForm({ values: VALUES, isNew: true }).picture).not.toBe('');
    expect(validateProposalForm({ values: VALUES }).picture).toBe('');
  });

  it.each([undefined, {}, { values: null }, { values: { controlPorts: 'none' } }])('asks for the required fields alone without values: %j', params => {
    expect(validateProposalForm(params)).toEqual({
      ...NO_ERRORS, name: NAME_REQUIRED, brand: 'The brand is required.', controlPorts: []
    });
  });
});

describe('hasProposedChanges', () => {
  it('finds no change in the values of the plugin', () => {
    expect(hasProposedChanges({ values: VALUES, livePlugin: TAPE_ECHO })).toBe(false);
  });

  it.each([
    ['a text', { brand: 'LM' }],
    ['a blank line within a text', { description: 'A tape delay.\n\nWith wow.' }],
    ['a removed text', { licence: '' }],
    ['a category', { categories: ['Delay'] }],
    ['the main category', { categories: ['Reverb', 'Delay'] }],
    ['the author', { authorName: 'Léa' }],
    ['the price', { price: 'free' }],
    ['a system', { systems: {} }],
    ['a control', { controlPorts: [] }],
    ['the picture', { picture: PICTURE }]
  ])('finds the change of %s', (label, changes) => {
    expect(hasProposedChanges({ values: { ...VALUES, ...changes }, livePlugin: TAPE_ECHO }))
      .toBe(true);
  });

  it.each([
    ['spaces around a text', { name: ' LM Tape Echo ' }],
    ['another kind of line break', { description: 'A tape delay.\r\nWith wow.' }],
    ['spaces at the end of a line', { description: 'A tape delay.  \nWith wow.' }],
    ['a number written in another way', { controlPorts: [{ ...VALUES.controlPorts[0], default: '0.20' }] }]
  ])('finds no change in %s', (label, changes) => {
    expect(hasProposedChanges({ values: { ...VALUES, ...changes }, livePlugin: TAPE_ECHO }))
      .toBe(false);
  });

  it.each([undefined, null, 'lm-tape-echo', []])('leaves the answer to the API without a plugin of the site: %p', livePlugin => {
    expect(hasProposedChanges({ values: VALUES, livePlugin })).toBe(true);
  });

  it('leaves the answer to the API without parameters', () => {
    expect(hasProposedChanges()).toBe(true);
  });
});
