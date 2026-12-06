// Utils
import { buildOtherBoardsTitle } from './utils';

describe('buildOtherBoardsTitle', () => {
  it.each([
    ['Léa Martin', 'Other boards by Léa'],
    ['  Issoufi   ADAM ', 'Other boards by Issoufi'],
    ['lea.martin', 'Other boards by lea.martin']
  ])('names the author %j by their first name', (name, title) => {
    expect(buildOtherBoardsTitle(name)).toBe(title);
  });

  it.each([[''], ['   '], [null], [undefined], [42]])('names no one for %j', (name) => {
    expect(buildOtherBoardsTitle(name)).toBe('Other boards by this member');
  });
});
