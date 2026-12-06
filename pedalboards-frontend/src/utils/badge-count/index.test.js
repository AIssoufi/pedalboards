import { MAX_BADGE_COUNT } from './constants';
import { buildBadgeLinkName, formatBadgeCount } from '.';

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
