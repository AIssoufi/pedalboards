// Utils
import { toEditPluginPath } from '.';

describe('toEditPluginPath', () => {
  it('gives the edit address of a plugin', () => {
    expect(toEditPluginPath('mda-overdrive')).toBe('/plugins/mda-overdrive/edit');
  });

  it('encodes the id as one path step', () => {
    expect(toEditPluginPath('a/b c')).toBe('/plugins/a%2Fb%20c/edit');
  });

  it.each([
    ['an empty id', ''],
    ['a blank id', '   '],
    ['no id', undefined],
    ['null', null],
    ['a number', 42],
    ['an object', {}]
  ])('falls back to the list for %s', (_case, id) => {
    expect(toEditPluginPath(id)).toBe('/plugins');
  });
});
