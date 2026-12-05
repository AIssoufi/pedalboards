// Utils
import { readPlugin } from './utils';

describe('readPlugin', () => {
  it('reads the plugin of the answer', () => {
    expect(readPlugin({ data: { _id: 'gate' } })).toEqual({ _id: 'gate' });
  });

  it.each([
    ['no answer', undefined],
    ['an empty body', null],
    ['no data', {}],
    ['a null plugin', { data: null }],
    ['a text', { data: 'Gate' }],
    ['a number', { data: 42 }],
    ['a list', { data: [{ _id: 'gate' }] }]
  ])('reads no plugin from %s', (label, response) => {
    expect(readPlugin(response)).toBeNull();
  });
});
