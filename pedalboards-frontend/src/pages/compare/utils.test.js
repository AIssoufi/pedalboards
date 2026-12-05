// Utils
import { buildCompareSubtitle } from './utils';

describe('buildCompareSubtitle', () => {
  it.each([
    [1, '1 plugin side by side, up to 4'],
    [2, '2 plugins side by side, up to 4'],
    [4, '4 plugins side by side, up to 4']
  ])('counts %j plugins', (count, text) => {
    expect(buildCompareSubtitle(count)).toBe(text);
  });
});
