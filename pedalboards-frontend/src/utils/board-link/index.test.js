// Utils
import {
  buildBoardLink, buildBoardSearch, isBoardLink, parseBoardLink
} from '.';

const ORIGIN = 'https://pedalboards.issoufi.fr';
const RIG = {
  name: 'Funky wah rig',
  pedals: [
    { id: 'abgate', isOn: true },
    { id: 'c-autofilter', isOn: true },
    { id: 'rkr-distortion', isOn: false }
  ]
};

const paramsOf = search => new URLSearchParams(search);

describe('isBoardLink', () => {
  it.each([
    ['a chain', 'chain=abgate', true],
    ['an empty chain', 'chain=', true],
    ['a name alone', 'name=Rig', false],
    ['no parameter', '', false]
  ])('tells a URL with %s', (_case, search, expected) => {
    expect(isBoardLink(paramsOf(search))).toBe(expected);
  });

  it.each([[null], [undefined]])('reads %j as no link', (value) => {
    expect(isBoardLink(value)).toBe(false);
  });
});

describe('parseBoardLink', () => {
  it('reads the name and the chain, with the bypassed pedals', () => {
    expect(parseBoardLink(paramsOf('name=Funky+wah+rig&chain=abgate,c-autofilter,rkr-distortion~off'))).toEqual({ ...RIG, accountId: null });
  });

  it('reads back the link that buildBoardLink builds', () => {
    const link = new URL(buildBoardLink({ origin: ORIGIN, ...RIG }));

    expect(parseBoardLink(link.searchParams)).toEqual({ ...RIG, accountId: null });
  });

  it('reads back an id and a name with encoded characters', () => {
    const board = { name: 'Rig & co, 100%', pedals: [{ id: 'mod/fuzz?x', isOn: false }] };
    const link = new URL(buildBoardLink({ origin: ORIGIN, ...board }));

    expect(parseBoardLink(link.searchParams)).toEqual({ ...board, accountId: null });
  });

  it('drops blank and repeated pedals and the spaces around the ids', () => {
    expect(parseBoardLink(paramsOf('chain=, abgate ,,abgate~off,~off,rkr-distortion~off')).pedals)
      .toEqual([{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: false }]);
  });

  it('keeps an id with an unknown suffix whole, for the API to leave out', () => {
    expect(parseBoardLink(paramsOf('chain=abgate~on')).pedals).toEqual([{ id: 'abgate~on', isOn: true }]);
  });

  it('keeps the first 100 pedals', () => {
    const chain = Array.from({ length: 120 }, (_value, index) => `p${index}`).join(',');

    expect(parseBoardLink(paramsOf(`chain=${chain}`)).pedals).toHaveLength(100);
  });

  it('reads a chain too long to be one as empty', () => {
    const chain = Array.from({ length: 200 }, () => 'a'.repeat(60)).join(',');

    expect(parseBoardLink(paramsOf(`chain=${chain}`)).pedals).toEqual([]);
  });

  it('gives a missing name the default one, and cuts a long one', () => {
    expect(parseBoardLink(paramsOf('chain=abgate')).name).toBe('My pedalboard');
    expect(parseBoardLink(paramsOf(`name=${'a'.repeat(80)}&chain=abgate`)).name).toBe('a'.repeat(60));
  });

  it('trims the name, which may then be blank', () => {
    expect(parseBoardLink(paramsOf('name=+Rig+&chain=')).name).toBe('Rig');
    expect(parseBoardLink(paramsOf('name=+++&chain=')).name).toBe('');
  });

  it.each([[''], ['name=Rig'], [null]])('reads %j as an empty chain', (search) => {
    expect(parseBoardLink(search === null ? null : paramsOf(search)).pedals).toEqual([]);
  });
});

describe('buildBoardSearch', () => {
  it('keeps the commas readable and marks the bypassed pedals', () => {
    expect(buildBoardSearch(RIG)).toBe('name=Funky%20wah%20rig&chain=abgate,c-autofilter,rkr-distortion~off');
  });

  it('names a board with a blank name by the default one', () => {
    expect(buildBoardSearch({ name: '  ', pedals: [] })).toBe('name=My%20pedalboard&chain=');
  });

  it('leaves out invalid pedals', () => {
    expect(buildBoardSearch({ name: 'Rig', pedals: [{ id: '' }, null, { id: 'abgate', isOn: true }] }))
      .toBe('name=Rig&chain=abgate');
  });

  it('builds an empty chain from pedals that are not a list', () => {
    expect(buildBoardSearch({ name: 'Rig', pedals: undefined })).toBe('name=Rig&chain=');
  });
});

describe('buildBoardLink', () => {
  it('builds the full address of the builder with the board', () => {
    expect(buildBoardLink({ origin: ORIGIN, name: 'Rig', pedals: [{ id: 'abgate', isOn: true }] }))
      .toBe('https://pedalboards.issoufi.fr/board?name=Rig&chain=abgate');
  });
});
