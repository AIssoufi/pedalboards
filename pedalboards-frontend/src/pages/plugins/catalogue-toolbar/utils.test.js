// Utils
import { buildCountLine } from './utils';

describe('buildCountLine', () => {
  it.each([
    [{ pluginCount: 50, page: 1, pageCount: 5 }, { count: '50', text: 'plugins in the library, page 1 of 5' }],
    [{ pluginCount: 8, page: 1, pageCount: 1 }, { count: '8', text: 'plugins in the library' }],
    [{ pluginCount: 1, page: 1, pageCount: 1 }, { count: '1', text: 'plugin in the library' }],
    [{ pluginCount: 12, page: 2, pageCount: 2, isNarrowed: true }, { count: '12', text: 'results, page 2 of 2' }],
    [{ pluginCount: 3, page: 1, pageCount: 1, isNarrowed: true }, { count: '3', text: 'results' }],
    [{ pluginCount: 1, page: 1, pageCount: 1, isNarrowed: true }, { count: '1', text: 'result' }],
    [{ pluginCount: 0, page: 1, pageCount: 0, isNarrowed: true }, { count: '0', text: 'results' }]
  ])('reads %j as %j', (params, expected) => {
    expect(buildCountLine(params)).toEqual(expected);
  });

  it('reads a page past the last one as the last page', () => {
    expect(buildCountLine({ pluginCount: 50, page: 9, pageCount: 5 }).text).toBe('plugins in the library, page 5 of 5');
  });

  it.each([-1, 2.5, NaN, '12', null, undefined])('reads the count %j as 0', (pluginCount) => {
    expect(buildCountLine({ pluginCount, page: 1, pageCount: 1 }).count).toBe('0');
  });

  it.each([
    ['an invalid page', { page: 0, pageCount: 5 }],
    ['an invalid page count', { page: 1, pageCount: '5' }],
    ['no page count', { page: 1 }]
  ])('leaves out the page for %s', (_case, params) => {
    expect(buildCountLine({ pluginCount: 50, ...params }).text).toBe('plugins in the library');
  });

  it('reads no plugin without params', () => {
    expect(buildCountLine()).toEqual({ count: '0', text: 'plugins in the library' });
  });
});
