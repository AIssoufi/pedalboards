// Constants
import { UNNAMED_PLUGIN_TITLE } from './constants';

// Utils
import { getPluginOwnTitle, getPluginTitle } from '.';

describe('getPluginOwnTitle', () => {
  it('takes the label first', () => {
    expect(getPluginOwnTitle({ label: 'Gate', name: 'abGate' })).toBe('Gate');
  });

  it.each([undefined, null, '', '   ', 42])('falls back to the name for a label of %j', (label) => {
    expect(getPluginOwnTitle({ label, name: 'abGate' })).toBe('abGate');
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['an empty object', {}],
    ['blank texts', { label: ' ', name: '  ' }],
    ['values that are not texts', { label: 1, name: ['abGate'] }]
  ])('gives an empty text for %s', (_case, plugin) => {
    expect(getPluginOwnTitle(plugin)).toBe('');
  });
});

describe('getPluginTitle', () => {
  it('takes the label first', () => {
    expect(getPluginTitle({ label: 'Gate', name: 'abGate' })).toBe('Gate');
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '   '],
    ['not a text', 42],
    ['null', null]
  ])('falls back to the name when the label is %s', (_case, label) => {
    expect(getPluginTitle({ label, name: 'abGate' })).toBe('abGate');
  });

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['an empty object', {}],
    ['blank texts', { label: ' ', name: '  ' }],
    ['values that are not texts', { label: 1, name: ['abGate'] }]
  ])('gives the generic title for %s', (_case, plugin) => {
    expect(getPluginTitle(plugin)).toBe(UNNAMED_PLUGIN_TITLE);
  });

  it('keeps markup as plain text', () => {
    expect(getPluginTitle({ label: '<b>x</b>' })).toBe('<b>x</b>');
  });
});
