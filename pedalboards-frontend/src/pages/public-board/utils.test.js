// Constants
import { COPY_OUTCOMES } from './constants';

// Utils
import { RequestError } from '../../helpers/request.helper';
import {
  buildMissingNote, buildToastContents, toFailedCopyOutcome, toPublicBoard
} from './utils';

const ANSWER = {
  slug: 'k7mq2x9pa4re',
  name: 'Funky wah rig',
  description: 'A gate, then a wah.',
  pedals: [{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: false }],
  updatedAt: '2026-12-03T10:00:00.000Z',
  author: { name: ' Léa Martin ' },
  otherBoards: [{ slug: 'p3xq8m2ka7rt', name: 'Phase lead', pedalCount: 2 }]
};

describe('toPublicBoard', () => {
  it('reads a board of the API, with the name of its author', () => {
    expect(toPublicBoard(ANSWER)).toEqual({
      slug: 'k7mq2x9pa4re',
      name: 'Funky wah rig',
      description: 'A gate, then a wah.',
      pedals: ANSWER.pedals,
      updatedAt: '2026-12-03T10:00:00.000Z',
      authorName: 'Léa Martin',
      otherBoards: [{ slug: 'p3xq8m2ka7rt', name: 'Phase lead', pedalCount: 2 }]
    });
  });

  it('gives blank texts and empty lists in place of missing or malformed fields', () => {
    expect(toPublicBoard({ slug: 'k7mq2x9pa4re', name: 7, pedals: 'abgate', author: null, otherBoards: {} })).toEqual({
      slug: 'k7mq2x9pa4re',
      name: '',
      description: '',
      pedals: [],
      updatedAt: '',
      authorName: '',
      otherBoards: []
    });
  });

  it('keeps the valid pedals, and the other boards that have a slug', () => {
    const board = toPublicBoard({
      ...ANSWER,
      pedals: [{ id: 'abgate', isOn: true }, { id: 'abgate', isOn: false }, { id: '', isOn: true }, null],
      otherBoards: [{ name: 'Lost' }, null, { slug: 'p3xq8m2ka7rt', pedalCount: -3 }, { slug: 'm4ty7wq2zz8k', name: 'Lead', pedalCount: 1.5 }]
    });

    expect(board.pedals).toEqual([{ id: 'abgate', isOn: true }]);
    expect(board.otherBoards).toEqual([
      { slug: 'p3xq8m2ka7rt', name: '', pedalCount: 0 },
      { slug: 'm4ty7wq2zz8k', name: 'Lead', pedalCount: 0 }
    ]);
  });

  it.each([[null], [undefined], [{}], [{ slug: '  ' }], [{ slug: 42 }], ['board']])('reads no board in %j', (data) => {
    expect(toPublicBoard(data)).toBeNull();
  });
});

describe('toFailedCopyOutcome', () => {
  it.each([
    [409, COPY_OUTCOMES.ACCOUNT_FULL],
    [401, COPY_OUTCOMES.SESSION_ENDED],
    [400, COPY_OUTCOMES.FAILED],
    [503, COPY_OUTCOMES.FAILED],
    [undefined, COPY_OUTCOMES.FAILED]
  ])('tells a refusal of status %s', (status, outcome) => {
    expect(toFailedCopyOutcome(new RequestError({ message: 'no', status }))).toBe(outcome);
  });

  it.each([[new TypeError('offline')], [null], [undefined]])('tells a failure for %s', (error) => {
    expect(toFailedCopyOutcome(error)).toBe(COPY_OUTCOMES.FAILED);
  });
});

describe('buildToastContents', () => {
  it('links a copy to the pedalboards of the account, after the name of the board', () => {
    expect(buildToastContents('/b/k7mq2x9pa4re')[COPY_OUTCOMES.COPIED]).toEqual({
      text: 'is now in your pedalboards.', hasName: true, link: { to: '/me/boards', text: 'Open' }
    });
  });

  it('sends a member whose session ended to the sign-in page, which comes back to the board', () => {
    expect(buildToastContents('/b/k7mq2x9pa4re')[COPY_OUTCOMES.SESSION_ENDED].link)
      .toEqual({ to: '/signin?next=%2Fb%2Fk7mq2x9pa4re', text: 'Sign in' });
  });

  it('tells each failure without the name of the board', () => {
    const contents = buildToastContents('/b/k7mq2x9pa4re');

    expect(contents[COPY_OUTCOMES.ACCOUNT_FULL]).toEqual({
      text: 'Your account holds 100 pedalboards: delete one to copy this one.',
      hasName: false,
      link: { to: '/me/boards', text: 'My pedalboards' }
    });
    expect(contents[COPY_OUTCOMES.FAILED].hasName).toBe(false);
    expect(contents[COPY_OUTCOMES.FAILED].link).toBeUndefined();
  });
});

describe('buildMissingNote', () => {
  it.each([
    [1, '1 pedal of this board is not in the catalogue.'],
    [2, '2 pedals of this board are not in the catalogue.']
  ])('counts %i missing pedals', (count, note) => {
    expect(buildMissingNote(count)).toBe(note);
  });
});
