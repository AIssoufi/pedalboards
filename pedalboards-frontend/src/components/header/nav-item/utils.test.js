import { MAX_BADGE_COUNT } from './constants';
import {
  buildBadgeLinkName, formatBadgeCount, getCurrentState, isPathInSection
} from './utils';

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

describe('formatBadgeCount', () => {
  it.each([
    [1, '1'],
    [2, '2'],
    [MAX_BADGE_COUNT, '99'],
    [MAX_BADGE_COUNT + 1, '99+'],
    [1000, '99+']
  ])('shows %s as "%s"', (count, text) => {
    expect(formatBadgeCount(count)).toBe(text);
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '2', null, undefined])(
    'leaves the badge out for %s',
    count => {
      expect(formatBadgeCount(count)).toBeNull();
    }
  );
});

describe('buildBadgeLinkName', () => {
  it('reads the label, then the count and what it counts', () => {
    expect(buildBadgeLinkName({ label: 'My pedalboard', badge: '2', countLabel: 'pedals' }))
      .toBe('My pedalboard (2 pedals)');
  });

  it('reads the count alone without what it counts', () => {
    expect(buildBadgeLinkName({ label: 'My pedalboard', badge: '99+' })).toBe('My pedalboard (99+)');
    expect(buildBadgeLinkName({ label: 'My pedalboard', badge: '3', countLabel: '' })).toBe('My pedalboard (3)');
  });

  it.each([null, undefined, ''])('gives no name without a badge (%s), so the text names the link', badge => {
    expect(buildBadgeLinkName({ label: 'My pedalboard', badge, countLabel: 'pedals' })).toBeUndefined();
  });
});
