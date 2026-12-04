// Utils
import {
  buildCompareSubtitle, findIdsToFetch, pickFocusAfterRemoval, pickKnownPlugins, toKnownPlugins
} from './utils';

const ABGATE = { _id: 'abgate', label: 'abGate' };
const DISTORTION = { _id: 'rkr-distortion', label: 'Distortion' };

describe('buildCompareSubtitle', () => {
  it.each([
    [1, '1 plugin side by side, up to 4'],
    [2, '2 plugins side by side, up to 4'],
    [4, '4 plugins side by side, up to 4']
  ])('counts %j plugins', (count, text) => {
    expect(buildCompareSubtitle(count)).toBe(text);
  });
});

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

describe('pickFocusAfterRemoval', () => {
  const BUTTONS = ['first', 'second', 'third'];

  it('picks the button now at the place of the column removed', () => {
    expect(pickFocusAfterRemoval({ buttons: BUTTONS, index: 1, fallback: 'heading' })).toBe('second');
  });

  it('picks the last button once the last column is removed', () => {
    expect(pickFocusAfterRemoval({ buttons: BUTTONS, index: 3, fallback: 'heading' })).toBe('third');
  });

  it.each([
    ['no button is left', { buttons: [], index: 0, fallback: 'heading' }],
    ['the buttons are missing', { index: 2, fallback: 'heading' }]
  ])('picks the fallback when %s', (_case, params) => {
    expect(pickFocusAfterRemoval(params)).toBe('heading');
  });

  it('picks nothing without a button nor a fallback', () => {
    expect(pickFocusAfterRemoval({ index: 0 })).toBeNull();
  });
});
