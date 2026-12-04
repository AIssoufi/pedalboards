// Constants
import { UNNAMED_PLUGIN_TITLE } from './constants';

// Utils
import { getCardCategories, getCardTitle } from './utils';

describe('getCardTitle', () => {
  it('takes the label first', () => {
    expect(getCardTitle({ label: 'Gate', name: 'abGate' })).toBe('Gate');
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '   '],
    ['not a text', 42],
    ['null', null]
  ])('falls back to the name when the label is %s', (_case, label) => {
    expect(getCardTitle({ label, name: 'abGate' })).toBe('abGate');
  });

  it.each([
    ['nothing', undefined],
    ['an empty object', {}],
    ['blank texts', { label: ' ', name: '  ' }],
    ['values that are not texts', { label: 1, name: ['abGate'] }]
  ])('gives the generic title for %s', (_case, plugin) => {
    expect(getCardTitle(plugin)).toBe(UNNAMED_PLUGIN_TITLE);
  });

  it('keeps markup as plain text', () => {
    expect(getCardTitle({ label: '<b>x</b>' })).toBe('<b>x</b>');
  });
});

describe('getCardCategories', () => {
  it('keeps the categories in their order', () => {
    expect(getCardCategories(['Reverb', 'Delay'])).toEqual(['Reverb', 'Delay']);
  });

  it('drops the blank values, the values that are not texts and the repeated ones', () => {
    expect(getCardCategories(['', '  ', 42, null, 'Delay', 'Delay', 'Reverb']))
      .toEqual(['Delay', 'Reverb']);
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['a text', 'Delay'],
    ['an object', { 0: 'Delay' }]
  ])('gives no category when they are %s', (_case, categories) => {
    expect(getCardCategories(categories)).toEqual([]);
  });

  it('gives no category for an empty list', () => {
    expect(getCardCategories([])).toEqual([]);
  });
});
