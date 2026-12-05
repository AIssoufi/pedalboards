// Utils
import {
  findIdsToFetch, pickKnownPlugins, pickMissingIds, toKnownPlugins
} from './utils';

const ABGATE = { _id: 'abgate', label: 'abGate' };
const DISTORTION = { _id: 'rkr-distortion', label: 'Distortion' };

describe('toKnownPlugins', () => {
  it('finds the plugin of each id, whatever the order of the answer', () => {
    expect(toKnownPlugins({ ids: ['rkr-distortion', 'abgate'], plugins: [ABGATE, DISTORTION] }))
      .toEqual({ 'rkr-distortion': DISTORTION, abgate: ABGATE });
  });

  it('keeps null for an id that the answer leaves out', () => {
    expect(toKnownPlugins({ ids: ['abgate', 'nope'], plugins: [ABGATE] })).toEqual({ abgate: ABGATE, nope: null });
  });

  it.each([null, undefined, 'abgate', { data: [ABGATE] }])('reads plugins that are %j as none', (plugins) => {
    expect(toKnownPlugins({ ids: ['abgate'], plugins })).toEqual({ abgate: null });
  });

  it('skips the entries of the answer that are not plugins', () => {
    expect(toKnownPlugins({ ids: ['abgate'], plugins: [null, 42, ABGATE] })).toEqual({ abgate: ABGATE });
  });
});

describe('findIdsToFetch', () => {
  it('lists the ids not asked for yet, an unknown id counting as asked for', () => {
    const known = { abgate: ABGATE, nope: null };

    expect(findIdsToFetch({ ids: ['abgate', 'nope', 'rkr-distortion'], known })).toEqual(['rkr-distortion']);
  });

  it('lists every id at first', () => {
    expect(findIdsToFetch({ ids: ['abgate', 'nope'], known: {} })).toEqual(['abgate', 'nope']);
  });
});

describe('pickKnownPlugins', () => {
  it('gives the plugins in the order of the ids, without the unknown and the awaited ones', () => {
    const known = { abgate: ABGATE, 'rkr-distortion': DISTORTION, nope: null };

    expect(pickKnownPlugins({ ids: ['rkr-distortion', 'nope', 'awaited', 'abgate'], known })).toEqual([DISTORTION, ABGATE]);
  });

  it('gives no plugin for no id', () => {
    expect(pickKnownPlugins({ ids: [], known: { abgate: ABGATE } })).toEqual([]);
  });
});

describe('pickMissingIds', () => {
  it('lists the ids answered without a plugin, without the awaited and the known ones', () => {
    const known = { abgate: ABGATE, nope: null, gone: null };

    expect(pickMissingIds({ ids: ['gone', 'abgate', 'awaited', 'nope'], known })).toEqual(['gone', 'nope']);
  });

  it('lists none before any answer', () => {
    expect(pickMissingIds({ ids: ['abgate'], known: {} })).toEqual([]);
  });
});
