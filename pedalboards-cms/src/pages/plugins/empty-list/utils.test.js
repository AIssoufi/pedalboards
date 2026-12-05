// Utils
import { toNoResultTitle } from './utils';

describe('toNoResultTitle', () => {
  it('quotes the trimmed search', () => {
    expect(toNoResultTitle(' fuzz ')).toBe('No plugin matches “fuzz”');
  });

  it.each([undefined, null, 42])('gives empty quotes for %p', query => {
    expect(toNoResultTitle(query)).toBe('No plugin matches “”');
  });
});
