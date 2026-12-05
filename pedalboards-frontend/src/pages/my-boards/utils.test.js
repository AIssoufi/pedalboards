import {
  buildBoardMeta,
  buildCountText,
  buildImportAction,
  buildImportText,
  buildImportTitle,
  formatUpdate,
  hasUnsavedWork,
  isBoardToImport,
  isSameBoard,
  pickPreviewIds
} from './utils';

// Constants
import { EMPTY_COUNT_TEXT, PREVIEW_PEDAL_COUNT } from './constants';

const CHAIN = [{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: false }];
const ACCOUNT_BOARD = {
  id: 'board-1', name: 'Rig', pedals: CHAIN, isPublic: false, updatedAt: '2026-12-03T10:00:00.000Z'
};
const NOW = new Date(2026, 11, 5, 15, 0);

/**
 * Gives the ISO date of a day of December 2026, at noon in the time zone of the tests.
 *
 * @param {number} day - Day of the month.
 * @param {number} [month] - Month, from 0. @default 11
 * @param {number} [year] - Year. @default 2026
 * @returns {string} The date.
 */
const isoDate = (day, month = 11, year = 2026) => new Date(year, month, day, 12).toISOString();

describe('isSameBoard', () => {
  it('matches a board of the same shown name and chain', () => {
    expect(isSameBoard({ accountBoard: ACCOUNT_BOARD, board: { name: ' Rig ', pedals: CHAIN } })).toBe(true);
    expect(isSameBoard({ accountBoard: { ...ACCOUNT_BOARD, name: 'My pedalboard' }, board: { name: '', pedals: CHAIN } })).toBe(true);
  });

  it.each([
    ['another name', { name: 'Crunch', pedals: CHAIN }],
    ['a pedal in another state', { name: 'Rig', pedals: [CHAIN[0], { ...CHAIN[1], isOn: true }] }],
    ['the pedals in another order', { name: 'Rig', pedals: [CHAIN[1], CHAIN[0]] }],
    ['one pedal less', { name: 'Rig', pedals: [CHAIN[0]] }]
  ])('tells apart a board with %s', (label, board) => {
    expect(isSameBoard({ accountBoard: ACCOUNT_BOARD, board })).toBe(false);
  });

  it('reads an account board without a chain as empty', () => {
    expect(isSameBoard({ accountBoard: { name: 'Rig' }, board: { name: 'Rig', pedals: [] } })).toBe(true);
  });
});

describe('buildCountText', () => {
  it('counts the boards and the public ones', () => {
    expect(buildCountText([ACCOUNT_BOARD, { ...ACCOUNT_BOARD, isPublic: true }])).toBe('2 boards, 1 public');
    expect(buildCountText([ACCOUNT_BOARD])).toBe('1 board, 0 public');
  });

  it('invites to save one without a board', () => {
    expect(buildCountText([])).toBe(EMPTY_COUNT_TEXT);
  });
});

describe('formatUpdate', () => {
  it.each([
    [5, 'updated today'],
    [4, 'updated yesterday'],
    [3, 'updated 2 days ago'],
    [-1, 'updated 6 days ago'],
    [28, 'updated today']
  ])('tells a change on day %i', (day, text) => {
    const date = day > 0 ? isoDate(day) : isoDate(29, 10);
    const now = day === 28 ? new Date(2026, 11, 27, 9) : NOW;

    expect(formatUpdate({ date, now })).toBe(text);
  });

  it('tells a change of the week before as last week', () => {
    expect(formatUpdate({ date: isoDate(28, 10), now: NOW })).toBe('updated last week');
  });

  it('tells an older change by its date, and its year when it is not this one', () => {
    expect(formatUpdate({ date: isoDate(18, 10), now: NOW })).toBe('updated on 18 November');
    expect(formatUpdate({ date: isoDate(2, 10, 2025), now: NOW })).toBe('updated on 2 November 2025');
  });

  it('tells a change in the future, from a clock ahead, as today', () => {
    expect(formatUpdate({ date: isoDate(9), now: NOW })).toBe('updated today');
  });

  it.each([[''], ['not a date'], [null], [undefined], [42]])('tells nothing for %j', (date) => {
    expect(formatUpdate({ date, now: NOW })).toBe('');
  });
});

describe('buildBoardMeta', () => {
  it('counts the pedals and tells when the board changed', () => {
    expect(buildBoardMeta({ board: { pedals: CHAIN, updatedAt: isoDate(3) }, now: NOW })).toBe('2 pedals, updated 2 days ago');
    expect(buildBoardMeta({ board: { pedals: [CHAIN[0]], updatedAt: isoDate(5) }, now: NOW })).toBe('1 pedal, updated today');
  });

  it('tells an empty chain, and a board without a date', () => {
    expect(buildBoardMeta({ board: { pedals: [] }, now: NOW })).toBe('No pedal');
    expect(buildBoardMeta({ board: {}, now: NOW })).toBe('No pedal');
  });
});

describe('the banner texts', () => {
  it('tell one board', () => {
    expect(buildImportTitle(1)).toBe('1 pedalboard was saved in this browser before you signed in');
    expect(buildImportText(1)).toBe('Add it to your account to find it on your other devices.');
    expect(buildImportAction(1)).toBe('Add it');
  });

  it('tell several boards', () => {
    expect(buildImportTitle(2)).toBe('2 pedalboards were saved in this browser before you signed in');
    expect(buildImportText(2)).toBe('Add them to your account to find them on your other devices.');
    expect(buildImportAction(2)).toBe('Add them');
  });
});

describe('isBoardToImport', () => {
  const board = { name: 'Practice', pedals: CHAIN, accountId: null };

  it('offers a board of the browser that the account lacks', () => {
    expect(isBoardToImport({ board, accountBoards: [ACCOUNT_BOARD] })).toBe(true);
    expect(isBoardToImport({ board, accountBoards: [] })).toBe(true);
  });

  it.each([
    ['linked to the account', { ...board, accountId: 'board-9' }, []],
    ['without a pedal', { ...board, pedals: [] }, []],
    ['that the account holds as it is', { ...board, name: 'Rig' }, [ACCOUNT_BOARD]]
  ])('offers no board %s', (label, browserBoard, accountBoards) => {
    expect(isBoardToImport({ board: browserBoard, accountBoards })).toBe(false);
  });
});

describe('hasUnsavedWork', () => {
  it('asks nothing for an empty board', () => {
    expect(hasUnsavedWork({ board: { name: 'Rig', pedals: [], accountId: null }, accountBoards: [] })).toBe(false);
  });

  it('asks nothing for a board that its account copy holds as it is', () => {
    expect(hasUnsavedWork({ board: { name: 'Rig', pedals: CHAIN, accountId: 'board-1' }, accountBoards: [ACCOUNT_BOARD] })).toBe(false);
    expect(hasUnsavedWork({ board: { name: 'Rig', pedals: CHAIN, accountId: null }, accountBoards: [ACCOUNT_BOARD] })).toBe(false);
  });

  it.each([
    ['changed since its save', { name: 'Rig', pedals: [CHAIN[0]], accountId: 'board-1' }],
    ['whose copy was deleted', { name: 'Rig', pedals: CHAIN, accountId: 'board-gone' }],
    ['that only the browser keeps', { name: 'Practice', pedals: CHAIN, accountId: null }]
  ])('asks for a board %s', (label, board) => {
    expect(hasUnsavedWork({ board, accountBoards: [ACCOUNT_BOARD] })).toBe(true);
  });

  it('asks for a linked board that another board of the account matches', () => {
    const board = { name: 'Rig', pedals: CHAIN, accountId: 'board-2' };

    expect(hasUnsavedWork({ board, accountBoards: [ACCOUNT_BOARD, { ...ACCOUNT_BOARD, id: 'board-2', name: 'Other' }] })).toBe(true);
  });
});

describe('pickPreviewIds', () => {
  it(`picks the first ${PREVIEW_PEDAL_COUNT} plugins of each board, each once`, () => {
    const longChain = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id, isOn: true }));

    expect(pickPreviewIds([{ pedals: longChain }, { pedals: CHAIN }, { pedals: [{ id: 'a', isOn: true }] }]))
      .toEqual(['a', 'b', 'c', 'd', 'abgate', 'c-autofilter']);
  });

  it('caps them to one request of the API, and reads a board without a chain', () => {
    const boards = Array.from({ length: 30 }, (_, index) => ({
      pedals: Array.from({ length: 4 }, (__, place) => ({ id: `plugin-${index}-${place}`, isOn: true }))
    }));

    expect(pickPreviewIds([...boards, {}])).toHaveLength(100);
  });
});
