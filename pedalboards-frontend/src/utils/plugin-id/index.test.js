// Constants
import { MAX_PLUGIN_ID_COUNT, MAX_PLUGIN_ID_LENGTH } from './constants';

// Utils
import { isPluginId, toPluginIdList } from '.';

describe('isPluginId', () => {
  it.each(['abgate', 'mda-ambience', 'a'.repeat(MAX_PLUGIN_ID_LENGTH)])('reads %j as an id', (value) => {
    expect(isPluginId(value)).toBe(true);
  });

  it.each(['', '   ', 'a'.repeat(MAX_PLUGIN_ID_LENGTH + 1), 7, null, undefined, ['abgate'], { id: 'abgate' }])(
    'refuses %j',
    (value) => {
      expect(isPluginId(value)).toBe(false);
    }
  );
});

describe('toPluginIdList', () => {
  it('keeps each valid id once, in its order', () => {
    expect(toPluginIdList(['abgate', '', 'abgate', 7, 'mda-ambience'])).toEqual(['abgate', 'mda-ambience']);
  });

  it('keeps as many ids as the API takes', () => {
    const ids = Array.from({ length: MAX_PLUGIN_ID_COUNT + 5 }, (_, index) => `plugin-${index}`);

    expect(toPluginIdList(ids)).toEqual(ids.slice(0, MAX_PLUGIN_ID_COUNT));
  });

  it.each([undefined, null, 'abgate', { 0: 'abgate' }])('keeps no id from %j', (value) => {
    expect(toPluginIdList(value)).toEqual([]);
  });
});
