// Utils
import { buildSelectedCount, joinItemNames, toNamedItems } from './utils';

describe('toNamedItems', () => {
  it('keeps the plugins with a name', () => {
    const items = [{ id: 'a', label: 'A' }, { id: 'b', label: '  ' }, { id: 'c' }, null, 'd', { id: 'e', label: 'E' }];

    expect(toNamedItems(items)).toEqual([{ id: 'a', label: 'A' }, { id: 'e', label: 'E' }]);
  });

  it.each([undefined, null, 'abgate', { id: 'a', label: 'A' }])('keeps no plugin from %j', (items) => {
    expect(toNamedItems(items)).toEqual([]);
  });
});

describe('buildSelectedCount', () => {
  it.each([[1, '1 selected'], [4, '4 selected']])('counts %j plugins', (count, text) => {
    expect(buildSelectedCount(count)).toBe(text);
  });
});

describe('joinItemNames', () => {
  it('joins the names in their order, without spaces around them', () => {
    expect(joinItemNames([{ label: ' abGate ' }, { label: 'Distortion' }])).toBe('abGate, Distortion');
  });

  it('gives an empty text for no plugin', () => {
    expect(joinItemNames([])).toBe('');
  });
});
