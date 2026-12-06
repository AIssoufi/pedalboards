// Utils
import { toCountText, toHiddenBoardRows } from './utils';

const SITE_URL = 'https://pedalboards.issoufi.fr';
const NOW = new Date(2026, 11, 6, 10);

const RIG = {
  slug: 'k7mq2x9pa4re',
  name: 'Funky wah rig',
  author: { name: 'Léa Martin', email: 'lea.martin@example.com' },
  reason: 'Its name insults another member.',
  hiddenAt: new Date(2026, 10, 14, 12).toISOString()
};

describe('toHiddenBoardRows', () => {
  it('builds a row for each board, in the order of the API', () => {
    const crunch = {
      ...RIG, slug: 'crunch234567', name: 'Crunch', hiddenAt: new Date(2026, 11, 5, 12).toISOString()
    };

    expect(toHiddenBoardRows({ boards: [crunch, RIG], siteUrl: SITE_URL, now: NOW })).toEqual([
      {
        slug: 'crunch234567',
        name: 'Crunch',
        authorName: 'Léa Martin',
        authorEmail: 'lea.martin@example.com',
        reason: 'Its name insults another member.',
        hiddenAt: crunch.hiddenAt,
        hiddenDay: '5 December',
        href: 'https://pedalboards.issoufi.fr/b/crunch234567',
        openLabel: 'Open Crunch on the site (new tab)'
      },
      {
        slug: 'k7mq2x9pa4re',
        name: 'Funky wah rig',
        authorName: 'Léa Martin',
        authorEmail: 'lea.martin@example.com',
        reason: 'Its name insults another member.',
        hiddenAt: RIG.hiddenAt,
        hiddenDay: '14 November',
        href: 'https://pedalboards.issoufi.fr/b/k7mq2x9pa4re',
        openLabel: 'Open Funky wah rig on the site (new tab)'
      }
    ]);
  });

  it('gives the year of a board hidden in another year', () => {
    const [row] = toHiddenBoardRows({ boards: [{ ...RIG, hiddenAt: new Date(2025, 2, 3, 12).toISOString() }], now: NOW });

    expect(row.hiddenDay).toBe('3 March 2025');
  });

  it('names the author by their email when they have no name, without repeating it', () => {
    const [row] = toHiddenBoardRows({ boards: [{ ...RIG, author: { name: '  ', email: ' lea@example.com ' } }], now: NOW });

    expect(row).toMatchObject({ authorName: 'lea@example.com', authorEmail: '' });
  });

  it('trims the texts, and gives the default name to a board without one', () => {
    const [row] = toHiddenBoardRows({
      boards: [{
        ...RIG, name: '  ', reason: '  Spam.  ', author: { name: ' Léa ', email: 'lea@example.com' }
      }],
      now: NOW
    });

    expect(row).toMatchObject({
      name: 'My pedalboard', authorName: 'Léa', reason: 'Spam.', openLabel: 'Open My pedalboard on the site (new tab)'
    });
  });

  it('keeps a row whose author, reason or date is missing or not a text', () => {
    const [row] = toHiddenBoardRows({
      boards: [{
        slug: RIG.slug, name: RIG.name, author: null, reason: 42, hiddenAt: 'not a date'
      }],
      now: NOW
    });

    expect(row).toMatchObject({
      authorName: '', authorEmail: '', reason: '', hiddenAt: '', hiddenDay: ''
    });
  });

  it('encodes the slug in the link, and gives the path alone without the address of the site', () => {
    const [row] = toHiddenBoardRows({ boards: [{ ...RIG, slug: ' a/b ' }], siteUrl: undefined, now: NOW });

    expect(row.href).toBe('/b/a%2Fb');
  });

  it.each([
    ['without a slug', { ...RIG, slug: undefined }],
    ['with a blank slug', { ...RIG, slug: '   ' }],
    ['that is not an object', null]
  ])('leaves out a board %s', (_, board) => {
    expect(toHiddenBoardRows({ boards: [board, RIG], now: NOW }).map(({ slug }) => slug)).toEqual([RIG.slug]);
  });

  it.each([undefined, null, 'boards', { boards: [] }])('gives no row for the boards %j', (boards) => {
    expect(toHiddenBoardRows({ boards })).toEqual([]);
  });

  it('gives no row without parameters', () => {
    expect(toHiddenBoardRows()).toEqual([]);
  });
});

describe('toCountText', () => {
  it.each([
    [{ shown: 2, total: 2 }, '2 hidden boards'],
    [{ shown: 1, total: 1 }, '1 hidden board'],
    [{ shown: 0, total: null }, '0 hidden boards'],
    [{ shown: 200, total: 240 }, '200 of 240 hidden boards']
  ])('writes %j as %j', (counts, text) => {
    expect(toCountText(counts)).toBe(text);
  });
});
