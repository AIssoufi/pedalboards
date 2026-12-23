// Utils
import {
  buildActiveFilters,
  buildEmptyStatus,
  buildSearchHelpText,
  buildSearchTitle,
  hasActiveFilter,
  listOtherSearchFields,
  pickEmptyKind,
  pickSuggestedCategories
} from './utils';

const FUZZ_SEARCH = { field: 'name', text: 'fuzz' };

describe('pickEmptyKind', () => {
  it('picks the search before the filters', () => {
    expect(pickEmptyKind({ search: FUZZ_SEARCH, category: 'Delay', favouritesOnly: true })).toBe('search');
  });

  it('picks the filters for a system, a category or a brand, even with the favourites only', () => {
    expect(pickEmptyKind({ system: 'windows' })).toBe('filters');
    expect(pickEmptyKind({ system: 'macos', favouritesOnly: true })).toBe('filters');
    expect(pickEmptyKind({ category: 'Delay' })).toBe('filters');
    expect(pickEmptyKind({ brands: ['MDA'], favouritesOnly: true })).toBe('filters');
  });

  it('picks the favourites for the favourites only alone', () => {
    expect(pickEmptyKind({ favouritesOnly: true })).toBe('favourites');
  });

  it.each([
    undefined,
    null,
    {},
    { search: { field: 'name', text: '   ' }, category: '  ', brands: [''] },
    { system: 'beos' },
    { favouritesOnly: 'true' }
  ])('picks none for %j', (query) => {
    expect(pickEmptyKind(query)).toBeNull();
  });
});

describe('hasActiveFilter', () => {
  it.each([
    [{ system: 'linux' }, true],
    [{ system: 'beos' }, false],
    [{ category: 'Delay' }, true],
    [{ brands: ['MDA'] }, true],
    [{ favouritesOnly: true }, true],
    [{ search: FUZZ_SEARCH }, false],
    [{ brands: 'MDA' }, false],
    [null, false]
  ])('reads %j as %j', (query, expected) => {
    expect(hasActiveFilter(query)).toBe(expected);
  });
});

describe('buildSearchTitle', () => {
  it.each([
    [FUZZ_SEARCH, 'No plugin called “fuzz”'],
    [{ field: 'brand', text: 'Boss' }, 'No plugin from a brand called “Boss”'],
    [{ field: 'category', text: 'Wah' }, 'No plugin in a category called “Wah”'],
    [{ field: 'colour', text: ' Wah ' }, 'No plugin called “Wah”']
  ])('names the field and the text of %j', (search, expected) => {
    expect(buildSearchTitle(search)).toBe(expected);
  });

  it.each([undefined, null, { field: 'name', text: '' }, { text: 3 }])('is empty for %j', (search) => {
    expect(buildSearchTitle(search)).toBe('');
  });
});

describe('buildSearchHelpText', () => {
  it('adds the note of the filters when one narrows the search', () => {
    expect(buildSearchHelpText({ hasFilter: true }))
      .toBe('Check the spelling, or look for it in another field. Your filters are also narrowing the list.');
  });

  it.each([undefined, {}, { hasFilter: false }, { hasFilter: 'true' }])('leaves it out for %j', (params) => {
    expect(buildSearchHelpText(params)).toBe('Check the spelling, or look for it in another field.');
  });
});

describe('listOtherSearchFields', () => {
  it('lists the two other fields, in the order of the menu', () => {
    expect(listOtherSearchFields(FUZZ_SEARCH)).toEqual([
      { field: 'brand', text: 'Search “fuzz” in brand' },
      { field: 'category', text: 'Search “fuzz” in category' }
    ]);
  });

  it('leaves out the field searched', () => {
    expect(listOtherSearchFields({ field: 'brand', text: 'Boss' }).map(item => item.field)).toEqual(['name', 'category']);
  });

  it.each([undefined, null, { field: 'name', text: ' ' }])('lists none for %j', (search) => {
    expect(listOtherSearchFields(search)).toEqual([]);
  });
});

describe('pickSuggestedCategories', () => {
  it('keeps the suggested categories of the library, in their order and its spelling', () => {
    const categories = [
      { name: 'reverb', count: 3 }, { name: 'Gate', count: 1 }, { name: 'Delay', count: 2 }, { name: 'Distortion', count: 5 }
    ];

    expect(pickSuggestedCategories(categories)).toEqual(['Distortion', 'Delay', 'reverb']);
  });

  it.each([undefined, null, 'Delay', [null, { name: '' }, { count: 2 }]])('suggests none for %j', (categories) => {
    expect(pickSuggestedCategories(categories)).toEqual([]);
  });
});

describe('buildActiveFilters', () => {
  it('lists the system by its name, the category, each brand and the favourites, each with its removal', () => {
    expect(buildActiveFilters({
      favouritesOnly: true, brands: ['Guitarix', 'MDA'], category: 'Reverb', system: 'macos'
    })).toEqual([
      { key: 'system', label: 'macOS', changes: { system: null } },
      { key: 'category', label: 'Reverb', changes: { category: null } },
      { key: 'brand-Guitarix', label: 'Guitarix', changes: { brands: ['MDA'] } },
      { key: 'brand-MDA', label: 'MDA', changes: { brands: ['Guitarix'] } },
      { key: 'favourites', label: 'Favourites', changes: { favouritesOnly: false } }
    ]);
  });

  it('leaves out the search, an unknown system, a blank category and the brands that are not texts', () => {
    expect(buildActiveFilters({
      search: FUZZ_SEARCH, system: 'beos', category: ' ', brands: ['', 3, 'TAP']
    })).toEqual([
      { key: 'brand-TAP', label: 'TAP', changes: { brands: [] } }
    ]);
  });

  it.each([undefined, null, {}])('lists none for %j', (query) => {
    expect(buildActiveFilters(query)).toEqual([]);
  });
});

describe('buildEmptyStatus', () => {
  it('reads the heading and the help of each state', () => {
    expect(buildEmptyStatus({ search: FUZZ_SEARCH }))
      .toBe('No plugin called “fuzz”. Check the spelling, or look for it in another field.');
    expect(buildEmptyStatus({ search: FUZZ_SEARCH, brands: ['MDA'] }))
      .toBe('No plugin called “fuzz”. Check the spelling, or look for it in another field. Your filters are also narrowing the list.');
    expect(buildEmptyStatus({ search: FUZZ_SEARCH, system: 'windows' })).toMatch(/Your filters are also narrowing the list\.$/);
    expect(buildEmptyStatus({ system: 'windows' })).toMatch(/^Nothing matches these filters\./);
    expect(buildEmptyStatus({ category: 'Reverb' }))
      .toBe('Nothing matches these filters. No plugin ticks every box. Remove a filter to widen the search.');
    expect(buildEmptyStatus({ favouritesOnly: true }))
      .toBe('No favourites yet. Tap the heart on any pedal to keep it here, ready for your next board.');
  });

  it.each([undefined, null, {}])('reads none for %j', (query) => {
    expect(buildEmptyStatus(query)).toBeNull();
  });
});
