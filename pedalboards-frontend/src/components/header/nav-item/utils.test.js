import { getCurrentState, isPathInSection } from './utils';

const CATALOGUE_PATHS = ['/plugins', '/plugin'];

describe('isPathInSection', () => {
  it.each([
    ['/plugins', '/plugins'],
    ['/plugin/2', '/plugin'],
    ['/plugin/2/controls', '/plugin']
  ])('puts %s in the section %s', (pathname, sectionPath) => {
    expect(isPathInSection({ pathname, sectionPath })).toBe(true);
  });

  it.each([
    ['a longer name', '/pluginsx', '/plugins'],
    ['another section', '/compare', '/plugins'],
    ['the root', '/', '/plugins'],
    ['a missing path', undefined, '/plugins'],
    ['an empty section', '/plugins', ''],
    ['a missing section', '/plugins', undefined],
    ['a section that is not a text', '/plugins', 1]
  ])('leaves out %s', (description, pathname, sectionPath) => {
    expect(isPathInSection({ pathname, sectionPath })).toBe(false);
  });
});

describe('getCurrentState', () => {
  it('marks the link of the page shown as the page', () => {
    expect(getCurrentState({ pathname: '/plugins', to: '/plugins', sectionPaths: CATALOGUE_PATHS })).toBe('page');
  });

  it('marks the link of the section of the page shown as current', () => {
    expect(getCurrentState({ pathname: '/plugin/2', to: '/plugins', sectionPaths: CATALOGUE_PATHS })).toBe('true');
  });

  it('leaves the link of another page unmarked', () => {
    expect(getCurrentState({ pathname: '/compare', to: '/plugins', sectionPaths: CATALOGUE_PATHS })).toBeUndefined();
  });

  it.each([
    ['no section', undefined],
    ['an empty section list', []],
    ['a section list that is not a list', '/plugin']
  ])('only marks its own page with %s', (description, sectionPaths) => {
    expect(getCurrentState({ pathname: '/plugin/2', to: '/plugins', sectionPaths })).toBeUndefined();
    expect(getCurrentState({ pathname: '/plugins', to: '/plugins', sectionPaths })).toBe('page');
  });
});
