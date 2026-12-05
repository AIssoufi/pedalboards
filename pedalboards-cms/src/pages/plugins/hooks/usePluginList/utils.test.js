// Utils
import { readListAnswer } from './utils';

const GATE = { _id: 'gate' };

describe('readListAnswer', () => {
  it('reads the plugins, the count, the pages and the loaded page', () => {
    const response = {
      data: [GATE], count: 25, currentPage: 2, numberPages: 3
    };

    expect(readListAnswer({ response, page: 2 })).toEqual({
      plugins: [GATE], count: 25, pageCount: 3, currentPage: 2, isPastLastPage: false
    });
  });

  it('tells a page past the last one', () => {
    const response = {
      data: [], count: 20, currentPage: 3, numberPages: 2
    };

    expect(readListAnswer({ response, page: 3 }).isPastLastPage).toBe(true);
  });

  it('never tells a page past the last one for a list without pages', () => {
    const response = {
      data: [], count: 0, currentPage: 2, numberPages: 0
    };

    expect(readListAnswer({ response, page: 2 }).isPastLastPage).toBe(false);
  });

  it('keeps the page asked for when the answer gives none', () => {
    expect(readListAnswer({ response: { data: [GATE] }, page: 2 }).currentPage).toBe(2);
  });

  it.each([
    ['no answer', undefined],
    ['null', null],
    ['a text', 'plugins'],
    ['an answer without a list', { data: { _id: 'gate' }, count: '3' }]
  ])('gives an empty page for %s', (label, response) => {
    expect(readListAnswer({ response, page: 1 })).toEqual({
      plugins: [], count: 0, pageCount: 0, currentPage: 1, isPastLastPage: false
    });
  });

  it('gives an empty page without parameters', () => {
    expect(readListAnswer()).toMatchObject({ plugins: [], count: 0, pageCount: 0 });
  });
});
