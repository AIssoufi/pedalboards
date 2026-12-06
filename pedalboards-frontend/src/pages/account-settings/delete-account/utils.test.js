import {
  buildDeleteDescription, countBoards, isDeleteWordTyped, toDeleteErrorMessage
} from './utils';
import { MESSAGES } from './constants';

const END = 'are erased at once. This cannot be undone. Download your data first if you want to keep a copy.';

describe('countBoards', () => {
  it('counts the pedalboards, and the public ones', () => {
    expect(countBoards([{ isPublic: true }, { isPublic: false }, null, { isPublic: 'yes' }])).toEqual({ total: 4, publicCount: 1 });
  });

  it('counts an empty list', () => {
    expect(countBoards([])).toEqual({ total: 0, publicCount: 0 });
  });

  it.each([undefined, null, {}, 'boards'])('gives null without a list (%j)', (boards) => {
    expect(countBoards(boards)).toBeNull();
  });
});

describe('buildDeleteDescription', () => {
  it.each([
    [{ total: 4, publicCount: 2 }, `Your 4 pedalboards, including 2 public ones, and your favourites ${END}`],
    [{ total: 4, publicCount: 1 }, `Your 4 pedalboards, including 1 public one, and your favourites ${END}`],
    [{ total: 3, publicCount: 0 }, `Your 3 pedalboards and your favourites ${END}`],
    [{ total: 2, publicCount: 2 }, `Your 2 pedalboards, all public, and your favourites ${END}`],
    [{ total: 1, publicCount: 0 }, `Your pedalboard and your favourites ${END}`],
    [{ total: 1, publicCount: 1 }, `Your pedalboard, which is public, and your favourites ${END}`],
    [{ total: 0, publicCount: 0 }, `Your profile and your favourites ${END}`]
  ])('names what %j erases', (counts, description) => {
    expect(buildDeleteDescription(counts)).toBe(description);
  });

  it.each([null, undefined, {}, { total: '4', publicCount: 2 }, { total: 4 }])('stays general while the counts are unknown (%j)', (counts) => {
    expect(buildDeleteDescription(counts)).toBe(`Your pedalboards and your favourites ${END}`);
  });
});

describe('isDeleteWordTyped', () => {
  it.each(['DELETE', '  DELETE  '])('accepts %j', (value) => {
    expect(isDeleteWordTyped(value)).toBe(true);
  });

  it.each(['delete', 'DEL', 'DELETE IT', '', undefined, null, ['DELETE']])('refuses %j', (value) => {
    expect(isDeleteWordTyped(value)).toBe(false);
  });
});

describe('toDeleteErrorMessage', () => {
  it('tells the owner that their account stays', () => {
    expect(toDeleteErrorMessage({ status: 403 })).toBe(MESSAGES.OWNER_REFUSED);
  });

  it.each([[{ status: 400 }], [{ status: 500 }], [{}], [undefined]])('asks to try again after %j', (error) => {
    expect(toDeleteErrorMessage(error)).toBe(MESSAGES.DELETE_FAILED);
  });
});
