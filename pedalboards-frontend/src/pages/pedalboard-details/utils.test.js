// Helpers
import { RequestError } from '../../helpers/request.helper';

// Utils
import { isPluginNotFound, pickRelatedPlugins } from './utils';

describe('isPluginNotFound', () => {
  it('is true for a request error with the 404 status', () => {
    expect(isPluginNotFound(new RequestError({ message: 'not found', status: 404 }))).toBe(true);
  });

  it('is true for any error that carries the 404 status', () => {
    expect(isPluginNotFound({ status: 404 })).toBe(true);
  });

  it.each([
    ['an error of the server', new RequestError({ message: 'server', status: 500 })],
    ['the status just below', new RequestError({ message: 'forbidden', status: 403 })],
    ['the status just above', new RequestError({ message: 'not allowed', status: 405 })],
    ['a network error, without a status', new RequestError({ message: 'offline' })],
    ['a chunk that fails to load', new TypeError('Failed to fetch dynamically imported module')],
    ['a status written as a string', { status: '404' }],
    ['a status that is not a number', { status: Number.NaN }],
    ['a null status', { status: null }]
  ])('is false for %s', (description, error) => {
    expect(isPluginNotFound(error)).toBe(false);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a string', '404'],
    ['a number', 404]
  ])('is false, without throwing, for %s', (description, error) => {
    expect(isPluginNotFound(error)).toBe(false);
  });
});

describe('pickRelatedPlugins', () => {
  const plugins = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ _id: id }));

  it('leaves out the plugin of the page and keeps four others', () => {
    expect(pickRelatedPlugins({ plugins, pluginId: 'b' }).map(plugin => plugin._id)).toEqual(['a', 'c', 'd', 'e']);
  });

  it('keeps fewer when the category holds fewer', () => {
    expect(pickRelatedPlugins({ plugins: plugins.slice(0, 2), pluginId: 'a' })).toEqual([{ _id: 'b' }]);
  });

  it('gives none when the plugin is alone in its category', () => {
    expect(pickRelatedPlugins({ plugins: [{ _id: 'a' }], pluginId: 'a' })).toEqual([]);
  });

  it('skips the entries without an id', () => {
    expect(pickRelatedPlugins({ plugins: [null, 'b', { _id: '  ' }, { label: 'x' }, { _id: 'c' }], pluginId: 'a' }))
      .toEqual([{ _id: 'c' }]);
  });

  it.each([undefined, null, 'plugins', { _id: 'b' }])('gives none for the answer %j', (answer) => {
    expect(pickRelatedPlugins({ plugins: answer, pluginId: 'a' })).toEqual([]);
  });
});
