import {
  buildTriggerName, getMovedIndex, getSelectedIndex, toOptionList
} from './utils';

const OPTIONS = [
  { value: 'name', label: 'Name' },
  { value: 'brand', label: 'Brand' },
  { value: 'categories', label: 'Category' }
];

describe('toOptionList', () => {
  it('keeps the usable options in their order', () => {
    expect(toOptionList(OPTIONS)).toEqual(OPTIONS);
  });

  it('keeps the first option of a value given twice', () => {
    expect(toOptionList([...OPTIONS, { value: 'name', label: 'Again' }])).toEqual(OPTIONS);
  });

  it.each([
    ['null', null],
    ['a text', 'name'],
    ['a value that is not a text', { value: 1, label: 'One' }],
    ['a missing label', { value: 'a' }],
    ['a blank label', { value: 'a', label: '  ' }]
  ])('leaves out %s', (description, option) => {
    expect(toOptionList([option, OPTIONS[0]])).toEqual([OPTIONS[0]]);
  });

  it.each([undefined, null, 'name', {}])('gives no option for %j', (options) => {
    expect(toOptionList(options)).toEqual([]);
  });
});

describe('getSelectedIndex', () => {
  it('finds the option of the value', () => {
    expect(getSelectedIndex({ options: OPTIONS, value: 'categories' })).toBe(2);
  });

  it.each(['label', undefined, null, ''])('selects the first option for %j', (value) => {
    expect(getSelectedIndex({ options: OPTIONS, value })).toBe(0);
  });

  it('selects the first slot of an empty menu', () => {
    expect(getSelectedIndex({ options: [], value: 'name' })).toBe(0);
  });
});

describe('getMovedIndex', () => {
  it.each([
    ['ArrowDown', 0, 1],
    ['ArrowDown', 2, 2],
    ['ArrowUp', 2, 1],
    ['ArrowUp', 0, 0],
    ['Home', 2, 0],
    ['End', 0, 2]
  ])('moves %s from %i to %i', (key, activeIndex, expected) => {
    expect(getMovedIndex({ key, activeIndex, optionCount: 3 })).toBe(expected);
  });

  it.each(['Enter', ' ', 'Escape', 'a', undefined])('moves nothing on %j', (key) => {
    expect(getMovedIndex({ key, activeIndex: 1, optionCount: 3 })).toBeNull();
  });

  it.each([0, -1, 1.5, undefined])('moves nothing in a menu of %j options', (optionCount) => {
    expect(getMovedIndex({ key: 'ArrowDown', activeIndex: 0, optionCount })).toBeNull();
  });

  it.each([
    [-3, 1],
    [9, 2],
    [undefined, 1],
    [Number.NaN, 1]
  ])('starts from a valid option when the active one is %j', (activeIndex, expected) => {
    expect(getMovedIndex({ key: 'ArrowDown', activeIndex, optionCount: 3 })).toBe(expected);
  });
});

describe('buildTriggerName', () => {
  it('reads the label, then the selected option', () => {
    expect(buildTriggerName({ label: 'Search in', selectedText: 'name' })).toBe('Search in name');
  });

  it('reads the label alone without a selected text', () => {
    expect(buildTriggerName({ label: 'Search in', selectedText: '' })).toBe('Search in');
  });

  it.each(['', '  ', undefined, 3])('gives no name for the label %j, so the text names the trigger', (label) => {
    expect(buildTriggerName({ label, selectedText: 'name' })).toBeUndefined();
  });
});
