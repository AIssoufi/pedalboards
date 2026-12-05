// Utils
import { isPluginObject, toDeletedMessage, toDeleteQuestion } from './utils';

describe('toDeleteQuestion', () => {
  it('asks about the title of the plugin', () => {
    expect(toDeleteQuestion({ name: 'C* AutoFilter', label: 'AutoFilter' }))
      .toBe('Delete AutoFilter?');
  });

  it.each([undefined, null, {}])('asks about an unnamed plugin for %p', plugin => {
    expect(toDeleteQuestion(plugin)).toBe('Delete Unnamed plugin?');
  });
});

describe('toDeletedMessage', () => {
  it('tells which plugin left', () => {
    expect(toDeletedMessage({ name: 'abGate', label: '' })).toBe('abGate deleted');
  });

  it('names an unnamed plugin without a plugin', () => {
    expect(toDeletedMessage()).toBe('Unnamed plugin deleted');
  });
});

describe('isPluginObject', () => {
  it('accepts a plugin', () => {
    expect(isPluginObject({ _id: 'gate' })).toBe(true);
  });

  it.each([null, undefined, 'gate', 42, [{ _id: 'gate' }]])('refuses %p', value => {
    expect(isPluginObject(value)).toBe(false);
  });
});
