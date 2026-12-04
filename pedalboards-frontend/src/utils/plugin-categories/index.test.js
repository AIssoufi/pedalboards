// Utils
import { toPluginCategories } from '.';

describe('toPluginCategories', () => {
  it('keeps the categories in their order', () => {
    expect(toPluginCategories(['Reverb', 'Delay'])).toEqual(['Reverb', 'Delay']);
  });

  it('drops the blank values, the values that are not texts and the repeated ones', () => {
    expect(toPluginCategories(['', '  ', 42, null, 'Delay', 'Delay', 'Reverb']))
      .toEqual(['Delay', 'Reverb']);
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['a text', 'Delay'],
    ['an object', { 0: 'Delay' }]
  ])('gives no category when they are %s', (_case, categories) => {
    expect(toPluginCategories(categories)).toEqual([]);
  });

  it('gives no category for an empty list', () => {
    expect(toPluginCategories([])).toEqual([]);
  });
});
