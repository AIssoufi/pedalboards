// Utils
import { formatPictureSize, toCheckLines } from './utils';

describe('formatPictureSize', () => {
  it.each([
    [626688, '612 KB'],
    [100, '1 KB'],
    [0, '1 KB'],
    [1024 * 1024, '1.0 MB'],
    [1.45 * 1024 * 1024, '1.4 MB']
  ])('writes %i bytes as %s', (bytes, text) => {
    expect(formatPictureSize(bytes)).toBe(text);
  });

  it.each([null, undefined, -1, Number.NaN, '612'])('writes nothing for %j', (bytes) => {
    expect(formatPictureSize(bytes)).toBe('');
  });
});

describe('toCheckLines', () => {
  it('writes the checks of an update', () => {
    expect(toCheckLines({
      kind: 'update',
      checks: [
        { id: 'controls', status: 'pass' },
        { id: 'id', status: 'pass', pluginId: 'lm-bitcrusher' },
        { id: 'author', status: 'pass' },
        {
          id: 'picture', status: 'none', type: null, size: null
        }
      ]
    })).toEqual([
      { id: 'controls', status: 'pass', text: 'Every control has a name and a default between its min and max' },
      { id: 'id', status: 'pass', text: 'The id stays the same: lm-bitcrusher' },
      { id: 'author', status: 'pass', text: 'The author is the one who proposed the plugin' },
      { id: 'picture', status: 'none', text: 'The picture does not change' }
    ]);
  });

  it('writes the failed checks of an update', () => {
    expect(toCheckLines({
      kind: 'update',
      checks: [
        { id: 'controls', status: 'fail' },
        { id: 'id', status: 'fail', pluginId: 'lm-bitcrusher' },
        { id: 'author', status: 'fail' },
        {
          id: 'picture', status: 'fail', type: 'image/tiff', size: 9e6
        }
      ]
    }).map(({ text }) => text)).toEqual([
      'A control has no name, or a default outside its min and max',
      'The plugin lm-bitcrusher is no longer on the site',
      'The plugin is credited to another member',
      'The picture is missing, too large, or of a type that the site refuses'
    ]);
  });

  it('writes the id and the picture of a new plugin', () => {
    expect(toCheckLines({
      kind: 'new',
      checks: [
        { id: 'id', status: 'pass', pluginId: 'tb-fuzz' },
        {
          id: 'picture', status: 'pass', type: 'image/png', size: 626688
        }
      ]
    }).map(({ text }) => text)).toEqual(['The id is free on the site: tb-fuzz', 'The picture is a PNG of 612 KB']);

    expect(toCheckLines({ kind: 'new', checks: [{ id: 'id', status: 'fail', pluginId: 'tb-fuzz' }] })[0].text)
      .toBe('The id tb-fuzz is already taken on the site');
  });

  it('names a picture of an unknown type', () => {
    expect(toCheckLines({
      kind: 'new',
      checks: [{
        id: 'picture', status: 'pass', type: 'image/avif', size: 2048
      }]
    })[0].text).toBe('The picture is a picture of 2 KB');
  });

  it('leaves out the checks it does not know', () => {
    expect(toCheckLines({
      kind: 'update',
      checks: [
        null,
        { id: 'licence', status: 'pass' },
        { id: 'controls', status: 'maybe' },
        { id: 'controls', status: 'none' },
        { id: 'toString', status: 'pass' },
        { id: 'author', status: 'pass' }
      ]
    }).map(({ id }) => id)).toEqual(['author']);
  });

  it.each([undefined, null, 'checks', {}])('gives no line for %j', (checks) => {
    expect(toCheckLines({ checks, kind: 'new' })).toEqual([]);
  });
});
