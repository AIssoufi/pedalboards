// Utils
import { readPageSpan, toPageStatus } from './utils';

describe('readPageSpan', () => {
  it.each([
    [{ page: 2, pageCount: 5 }, { page: 2, pageCount: 5 }],
    [{ page: 1, pageCount: 1 }, { page: 1, pageCount: 1 }],
    [{ page: 5, pageCount: 5 }, { page: 5, pageCount: 5 }]
  ])('keeps %o', (params, expected) => {
    expect(readPageSpan(params)).toEqual(expected);
  });

  it('keeps a page past the last one on the last one', () => {
    expect(readPageSpan({ page: 7, pageCount: 5 })).toEqual({ page: 5, pageCount: 5 });
  });

  it.each([0, -1, 1.5, '2', null, undefined])('shows the first page for the page %p', page => {
    expect(readPageSpan({ page, pageCount: 5 }).page).toBe(1);
  });

  it.each([-1, 2.5, '5', null, undefined])('counts no page for %p', pageCount => {
    expect(readPageSpan({ page: 3, pageCount })).toEqual({ page: 1, pageCount: 0 });
  });

  it('shows the first page of none without parameters', () => {
    expect(readPageSpan()).toEqual({ page: 1, pageCount: 0 });
  });
});

describe('toPageStatus', () => {
  it('tells the page and the number of pages', () => {
    expect(toPageStatus({ page: 2, pageCount: 5 })).toBe('Page 2 of 5');
  });
});
