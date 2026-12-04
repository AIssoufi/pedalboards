// Utils
import { buildCompareCheckboxName, buildFavouriteButtonName } from './utils';

describe('buildFavouriteButtonName', () => {
  it('names the button after the plugin', () => {
    expect(buildFavouriteButtonName(' abGate ')).toBe('Favourite abGate');
  });

  it.each(['', '  ', null, undefined, 42])('names it "Favourite" alone for %j', (title) => {
    expect(buildFavouriteButtonName(title)).toBe('Favourite');
  });
});

describe('buildCompareCheckboxName', () => {
  it('names the checkbox after the plugin', () => {
    expect(buildCompareCheckboxName(' abGate ')).toBe('Compare abGate');
  });

  it.each(['', '  ', null, undefined, 42])('names it "Compare" alone for %j', (title) => {
    expect(buildCompareCheckboxName(title)).toBe('Compare');
  });
});
