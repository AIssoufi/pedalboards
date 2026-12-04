// Constants
import { MAX_SHOWN_PATH_LENGTH } from './constants';

// Utils
import {
  buildSearchLink, buildShownPath, isPluginPath, pickHelpEnd
} from './utils';

describe('buildShownPath', () => {
  it('decodes the path', () => {
    expect(buildShownPath('/plugin/big%20muff')).toBe('/plugin/big muff');
  });

  it('keeps a path that is not a valid encoding', () => {
    expect(buildShownPath('/plugin/100%')).toBe('/plugin/100%');
  });

  it('cuts a long path with an ellipsis', () => {
    const shown = buildShownPath(`/${'a'.repeat(100)}`);

    expect([...shown]).toHaveLength(MAX_SHOWN_PATH_LENGTH + 1);
    expect(shown.endsWith('…')).toBe(true);
  });

  it('keeps a path of the longest length', () => {
    const path = `/${'a'.repeat(MAX_SHOWN_PATH_LENGTH - 1)}`;

    expect(buildShownPath(path)).toBe(path);
  });

  it.each([undefined, null, '', 3])('shows the root for %j', (pathname) => {
    expect(buildShownPath(pathname)).toBe('/');
  });
});

describe('isPluginPath', () => {
  it.each([
    ['/plugin/big-muff', true],
    ['/plugin/a/b', true],
    ['/plugin/', false],
    ['/plugin', false],
    ['/plugins', false],
    ['/unknown', false],
    [null, false]
  ])('reads %j as %j', (pathname, expected) => {
    expect(isPluginPath(pathname)).toBe(expected);
  });
});

describe('pickHelpEnd', () => {
  it('says that a plugin may have left the library', () => {
    expect(pickHelpEnd('/plugin/big-muff')).toBe('The link may be broken, or the plugin left the library.');
  });

  it('says that a page may have moved', () => {
    expect(pickHelpEnd('/unknown')).toBe('The link may be broken, or the page moved.');
  });
});

describe('buildSearchLink', () => {
  it('searches the text in the names of the catalogue', () => {
    expect(buildSearchLink(' fuzz ')).toEqual({ pathname: '/plugins', search: '?q=fuzz' });
  });

  it.each(['', '   ', null, undefined, 3])('opens the whole catalogue for %j', (text) => {
    expect(buildSearchLink(text)).toEqual({ pathname: '/plugins', search: '' });
  });
});
