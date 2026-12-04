// Utils
import { buildRelatedMeta, buildSeeAllText, pickRelatedPicture } from './utils';

describe('buildRelatedMeta', () => {
  it('joins the brand and the category that sets the plugin apart', () => {
    expect(buildRelatedMeta({ brand: 'TAP', categories: ['Filter', 'Equaliser'], sharedCategory: 'Filter' }))
      .toBe('TAP, Equaliser');
  });

  it('compares the categories whatever their case', () => {
    expect(buildRelatedMeta({ brand: 'TAP', categories: ['filter', 'Equaliser'], sharedCategory: 'Filter' }))
      .toBe('TAP, Equaliser');
  });

  it('keeps the shared category when the plugin has no other', () => {
    expect(buildRelatedMeta({ brand: 'Guitarix', categories: ['Filter'], sharedCategory: 'Filter' }))
      .toBe('Guitarix, Filter');
  });

  it.each([
    [{ brand: '  ', categories: ['Filter', 'Chorus'], sharedCategory: 'Filter' }, 'Chorus'],
    [{ brand: 'FOMP', categories: [], sharedCategory: 'Filter' }, 'FOMP'],
    [{ brand: ' FOMP ', categories: 'Chorus' }, 'FOMP'],
    [{ brand: 3, categories: [null, ' ', 'Chorus'], sharedCategory: 'Filter' }, 'Chorus'],
    [{}, ''],
    [undefined, '']
  ])('leaves out what is not known, for %j', (params, expected) => {
    expect(buildRelatedMeta(params)).toBe(expected);
  });
});

describe('buildSeeAllText', () => {
  it('names the category', () => {
    expect(buildSeeAllText(' Pitch Shifter ')).toBe('See all Pitch Shifter plugins');
  });
});

describe('pickRelatedPicture', () => {
  it.each([
    [{ thumbnailUrl: 'https://a/thumb', screenshotUrl: 'https://a/shot' }, 'https://a/thumb'],
    [{ thumbnailUrl: '  ', screenshotUrl: 'https://a/shot' }, 'https://a/shot'],
    [{}, undefined],
    [null, undefined]
  ])('picks the picture of %j', (plugin, expected) => {
    expect(pickRelatedPicture(plugin)).toBe(expected);
  });
});
