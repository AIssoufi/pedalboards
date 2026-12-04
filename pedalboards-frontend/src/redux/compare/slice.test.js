// Redux
import reducer, {
  clearCompare, readStoredCompare, removeCompared, selectComparedIds, selectCompareItems, toggleCompare
} from './slice';

// Constants
import { COMPARE_SLICE_NAME, COMPARE_STORAGE_KEY, MAX_COMPARE_COUNT } from './constants';

const ABGATE = { id: 'abgate', label: 'abGate' };
const AMBIENCE = { id: 'mda-ambience', label: 'Ambience' };

/** Plugins `plugin-0`, `plugin-1`... of the selection. */
const createItems = count => Array.from({ length: count }, (_, index) => ({ id: `plugin-${index}`, label: `Plugin ${index}` }));

const storeValue = value => window.localStorage.setItem(COMPARE_STORAGE_KEY, value);

describe('readStoredCompare', () => {
  it('reads the selection that the browser keeps', () => {
    storeValue(JSON.stringify([ABGATE, AMBIENCE]));

    expect(readStoredCompare()).toEqual({ items: [ABGATE, AMBIENCE] });
  });

  it('reads each plugin once, with its id and its name only', () => {
    storeValue(JSON.stringify([{ ...ABGATE, brand: 'Antanas' }, { id: 'abgate', label: 'Other' }]));

    expect(readStoredCompare()).toEqual({ items: [ABGATE] });
  });

  it.each([
    ['a missing value', null],
    ['a corrupted value', '[{"id":'],
    ['a value too long', JSON.stringify(createItems(MAX_COMPARE_COUNT + 1))],
    ['a plugin without a name', JSON.stringify([{ id: 'abgate' }])],
    ['a plugin with a blank id', JSON.stringify([{ id: ' ', label: 'abGate' }])],
    ['a name too long', JSON.stringify([{ id: 'abgate', label: 'a'.repeat(201) }])],
    ['a list of ids', JSON.stringify(['abgate'])],
    ['null in the list', JSON.stringify([null])]
  ])('starts with no plugin from %s', (_case, value) => {
    if (value !== null) storeValue(value);

    expect(readStoredCompare()).toEqual({ items: [] });
  });
});

describe('the compare reducer', () => {
  it('starts with the selection that the browser keeps', () => {
    storeValue(JSON.stringify([ABGATE]));

    expect(reducer(undefined, { type: 'unknown' })).toEqual({ items: [ABGATE] });
  });

  it('adds a plugin, with its id and its name only, then removes it by its id', () => {
    const added = reducer({ items: [] }, toggleCompare({ ...ABGATE, brand: 'Antanas' }));

    expect(added.items).toEqual([ABGATE]);
    expect(reducer(added, toggleCompare({ id: 'abgate', label: 'Renamed' })).items).toEqual([]);
  });

  it('keeps as many plugins as allowed, then drops the oldest one', () => {
    const full = reducer({ items: createItems(MAX_COMPARE_COUNT - 1) }, toggleCompare(ABGATE));
    const past = reducer(full, toggleCompare(AMBIENCE));

    expect(full.items).toHaveLength(MAX_COMPARE_COUNT);
    expect(past.items.map(item => item.id)).toEqual(['plugin-1', 'plugin-2', 'abgate', 'mda-ambience']);
  });

  it('empties the selection', () => {
    expect(reducer({ items: [ABGATE, AMBIENCE] }, clearCompare())).toEqual({ items: [] });
  });

  it.each([
    ['an id alone', 'abgate'],
    ['a plugin without a name', { id: 'abgate' }],
    ['a plugin without an id', { label: 'abGate' }],
    ['nothing', undefined]
  ])('changes nothing for %s', (_case, payload) => {
    const state = { items: [AMBIENCE] };

    expect(reducer(state, toggleCompare(payload))).toEqual(state);
  });
});

describe('removeCompared', () => {
  it('removes the plugin of an id, keeping the order of the others', () => {
    const state = { items: createItems(3) };

    expect(reducer(state, removeCompared('plugin-1')).items.map(item => item.id)).toEqual(['plugin-0', 'plugin-2']);
  });

  it.each([
    ['an id that the selection lacks', 'abgate'],
    ['a plugin rather than an id', AMBIENCE],
    ['nothing', undefined]
  ])('changes nothing for %s', (_case, payload) => {
    const state = { items: [AMBIENCE] };

    expect(reducer(state, removeCompared(payload))).toEqual(state);
  });
});

describe('selectCompareItems', () => {
  it('reads the plugins of the store', () => {
    expect(selectCompareItems({ [COMPARE_SLICE_NAME]: { items: [ABGATE] } })).toEqual([ABGATE]);
  });
});

describe('selectComparedIds', () => {
  it('reads the ids of the plugins of the store, in their order', () => {
    expect(selectComparedIds({ [COMPARE_SLICE_NAME]: { items: [AMBIENCE, ABGATE] } })).toEqual(['mda-ambience', 'abgate']);
  });

  it('gives the same list while the selection stays the same', () => {
    const rootState = { [COMPARE_SLICE_NAME]: { items: [ABGATE] } };

    expect(selectComparedIds(rootState)).toBe(selectComparedIds({ ...rootState }));
  });

  it('reads no id from an empty selection', () => {
    expect(selectComparedIds({ [COMPARE_SLICE_NAME]: { items: [] } })).toEqual([]);
  });
});
