// Utils
import {
  isBoardPedal, toAccountId, toBoardName, toBoardPedals, toBoardState, toShownBoardName
} from './utils';

const ABGATE = { id: 'abgate', isOn: true };
const DISTORTION = { id: 'rkr-distortion', isOn: false };

describe('isBoardPedal', () => {
  it.each([
    ['a pedal on', ABGATE],
    ['a bypassed pedal', DISTORTION],
    ['a pedal with other fields', { ...ABGATE, label: 'abGate' }]
  ])('accepts %s', (_case, value) => {
    expect(isBoardPedal(value)).toBe(true);
  });

  it.each([
    ['null', null],
    ['an id alone', 'abgate'],
    ['a pedal without a state', { id: 'abgate' }],
    ['a state that is not a boolean', { id: 'abgate', isOn: 'true' }],
    ['a blank id', { id: '  ', isOn: true }],
    ['an id that is not a text', { id: 7, isOn: true }],
    ['an id too long', { id: 'a'.repeat(101), isOn: true }]
  ])('refuses %s', (_case, value) => {
    expect(isBoardPedal(value)).toBe(false);
  });
});

describe('toBoardPedals', () => {
  it('keeps valid pedals in their order, without their other fields', () => {
    expect(toBoardPedals([{ ...DISTORTION, label: 'Distortion' }, ABGATE])).toEqual([DISTORTION, ABGATE]);
  });

  it('keeps each plugin once, the first time it shows', () => {
    expect(toBoardPedals([ABGATE, DISTORTION, { id: 'abgate', isOn: false }])).toEqual([ABGATE, DISTORTION]);
  });

  it('leaves out the invalid pedals and keeps the others', () => {
    expect(toBoardPedals([7, null, ABGATE, { id: '' }])).toEqual([ABGATE]);
  });

  it('keeps the first 100 pedals', () => {
    const pedals = Array.from({ length: 105 }, (_value, index) => ({ id: `plugin-${index}`, isOn: true }));

    const kept = toBoardPedals(pedals);

    expect(kept).toHaveLength(100);
    expect(kept.at(-1).id).toBe('plugin-99');
  });

  it.each([[null], [undefined], ['abgate'], [{ pedals: [] }]])('reads %j as no pedal', (value) => {
    expect(toBoardPedals(value)).toEqual([]);
  });
});

describe('toBoardName', () => {
  it('keeps a name as it is typed, spaces and all', () => {
    expect(toBoardName(' Funky wah rig ')).toBe(' Funky wah rig ');
    expect(toBoardName('')).toBe('');
  });

  it('cuts a name to 60 characters', () => {
    expect(toBoardName('a'.repeat(70))).toBe('a'.repeat(60));
  });

  it.each([[null], [undefined], [42], [['Rig']]])('reads %j as no name', (value) => {
    expect(toBoardName(value)).toBeNull();
  });
});

describe('toBoardState', () => {
  it('reads a stored pedalboard', () => {
    expect(toBoardState({ name: 'Funky wah rig', pedals: [ABGATE, DISTORTION] }))
      .toEqual({ name: 'Funky wah rig', pedals: [ABGATE, DISTORTION], accountId: null });
  });

  it('keeps a blank name, which the field shows while it is edited', () => {
    expect(toBoardState({ name: '', pedals: [] }).name).toBe('');
  });

  it('gives a missing or invalid name the default one', () => {
    expect(toBoardState({ pedals: [ABGATE] })).toEqual({ name: 'My pedalboard', pedals: [ABGATE], accountId: null });
    expect(toBoardState({ name: 7, pedals: [] }).name).toBe('My pedalboard');
  });

  it('leaves out invalid pedals, and reads a chain that is not a list as empty', () => {
    expect(toBoardState({ name: 'Rig', pedals: [ABGATE, 'abgate'] }).pedals).toEqual([ABGATE]);
    expect(toBoardState({ name: 'Rig', pedals: 'abgate' }).pedals).toEqual([]);
  });

  it.each([[null], [undefined], ['Rig'], [42], [[ABGATE]]])('reads %j as a new pedalboard', (value) => {
    expect(toBoardState(value)).toEqual({ name: 'My pedalboard', pedals: [], accountId: null });
  });

  it('keeps the id of its account copy, and drops an invalid one', () => {
    expect(toBoardState({ name: 'Rig', pedals: [], accountId: 'board-1' }).accountId).toBe('board-1');
    expect(toBoardState({ name: 'Rig', pedals: [], accountId: 42 }).accountId).toBeNull();
  });
});

describe('toAccountId', () => {
  it.each(['board-1', '5f0c2b8e-4a1d-4c3e-9b7a-2d6f8e1c0a4b', 'x'.repeat(100)])('keeps %s', (value) => {
    expect(toAccountId(value)).toBe(value);
  });

  it.each([[''], ['   '], ['x'.repeat(101)], [null], [undefined], [7], [{}]])('reads %j as no id', (value) => {
    expect(toAccountId(value)).toBeNull();
  });
});

describe('toShownBoardName', () => {
  it('shows a name without the spaces around it', () => {
    expect(toShownBoardName('  Funky wah rig ')).toBe('Funky wah rig');
  });

  it.each([[''], ['   '], [null], [undefined], [42]])('shows the default name for %j', (value) => {
    expect(toShownBoardName(value)).toBe('My pedalboard');
  });
});
