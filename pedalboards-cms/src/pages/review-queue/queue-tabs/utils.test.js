// Utils
import { toTabPath } from './utils';

describe('toTabPath', () => {
  it('gives the queue alone for the pending proposals', () => {
    expect(toTabPath({ basePath: '/review', status: 'pending' })).toBe('/review');
  });

  it.each([
    ['changes_requested', '/review?status=changes_requested'],
    ['approved', '/review?status=approved'],
    ['a&b', '/review?status=a%26b']
  ])('puts the status %s in the query', (status, path) => {
    expect(toTabPath({ basePath: '/review', status })).toBe(path);
  });

  it('writes a missing status as a text', () => {
    expect(toTabPath({ basePath: '/review', status: undefined })).toBe('/review?status=undefined');
  });
});
