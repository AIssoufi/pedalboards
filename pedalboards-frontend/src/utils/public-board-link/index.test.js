// Utils
import { buildPublicBoardPathname } from '.';

describe('buildPublicBoardPathname', () => {
  it('builds the path of the page of a board', () => {
    expect(buildPublicBoardPathname('k7mq2x9pa4re')).toBe('/b/k7mq2x9pa4re');
  });

  it('trims the slug, and keeps a slug edited by hand in one segment', () => {
    expect(buildPublicBoardPathname(' k7mq2x9pa4re ')).toBe('/b/k7mq2x9pa4re');
    expect(buildPublicBoardPathname('a/b?c#d')).toBe('/b/a%2Fb%3Fc%23d');
  });

  it.each([[''], ['   '], [null], [undefined], [42]])('builds no path for %j', (slug) => {
    expect(buildPublicBoardPathname(slug)).toBeNull();
  });
});
