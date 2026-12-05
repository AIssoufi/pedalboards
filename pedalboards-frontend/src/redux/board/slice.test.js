// Redux
import setupStore from '../store';
import {
  linkBoardToAccount,
  moveBoardPedal,
  readStoredBoard,
  removeBoardPedal,
  renameBoard,
  replaceBoard,
  selectBoard,
  selectBoardPedalCount,
  selectBoardPedalIds,
  toggleBoardPedal,
  togglePedalBypass
} from './slice';

const NEW_BOARD = { name: 'My pedalboard', pedals: [], accountId: null };

/** Creates a store whose board holds some plugins, on, in their order. */
const storeWith = (ids = []) => setupStore({
  preloadedState: { board: { name: 'Rig', pedals: ids.map(id => ({ id, isOn: true })) } }
});

const pedalsOf = store => selectBoard(store.getState()).pedals;
const idsOf = store => selectBoardPedalIds(store.getState());

describe('readStoredBoard', () => {
  it('starts a new pedalboard without a stored one', () => {
    expect(readStoredBoard()).toEqual(NEW_BOARD);
  });

  it('reads the stored pedalboard, without its invalid pedals', () => {
    window.localStorage.setItem('pb-board', JSON.stringify({
      name: 'Funky wah rig',
      pedals: [{ id: 'abgate', isOn: false }, { id: '' }, { id: 'abgate', isOn: true }]
    }));

    expect(readStoredBoard()).toEqual({ name: 'Funky wah rig', pedals: [{ id: 'abgate', isOn: false }], accountId: null });
  });

  it('reads the id of the account copy of the stored pedalboard', () => {
    window.localStorage.setItem('pb-board', JSON.stringify({ name: 'Rig', pedals: [], accountId: 'board-1' }));

    expect(readStoredBoard().accountId).toBe('board-1');
  });

  it.each([['not JSON', '{name'], ['a list', '["abgate"]'], ['a text', '"Rig"']])('starts a new pedalboard from a stored value that is %s', (_case, value) => {
    window.localStorage.setItem('pb-board', value);

    expect(readStoredBoard()).toEqual(NEW_BOARD);
  });
});

describe('renameBoard', () => {
  it('names the pedalboard as typed, cut to 60 characters', () => {
    const store = setupStore();

    store.dispatch(renameBoard('Funky wah rig '));
    expect(selectBoard(store.getState()).name).toBe('Funky wah rig ');

    store.dispatch(renameBoard('a'.repeat(80)));
    expect(selectBoard(store.getState()).name).toBe('a'.repeat(60));
  });

  it('keeps a cleared name blank', () => {
    const store = setupStore();

    store.dispatch(renameBoard(''));

    expect(selectBoard(store.getState()).name).toBe('');
  });

  it.each([[null], [42], [undefined]])('changes nothing for %j', (value) => {
    const store = storeWith();

    store.dispatch(renameBoard(value));

    expect(selectBoard(store.getState()).name).toBe('Rig');
  });
});

describe('toggleBoardPedal', () => {
  it('adds a plugin at the end of the chain, on', () => {
    const store = storeWith(['abgate']);

    store.dispatch(toggleBoardPedal('rkr-distortion'));

    expect(pedalsOf(store)).toEqual([{ id: 'abgate', isOn: true }, { id: 'rkr-distortion', isOn: true }]);
  });

  it('takes out a plugin that the chain holds', () => {
    const store = storeWith(['abgate', 'rkr-distortion']);

    store.dispatch(toggleBoardPedal('abgate'));

    expect(idsOf(store)).toEqual(['rkr-distortion']);
  });

  it('adds nothing to a full chain, but still takes a pedal out of it', () => {
    const ids = Array.from({ length: 100 }, (_value, index) => `plugin-${index}`);
    const store = storeWith(ids);

    store.dispatch(toggleBoardPedal('abgate'));
    expect(selectBoardPedalCount(store.getState())).toBe(100);

    store.dispatch(toggleBoardPedal('plugin-0'));
    expect(selectBoardPedalCount(store.getState())).toBe(99);
  });

  it.each([[''], ['  '], [null], [7]])('changes nothing for %j', (value) => {
    const store = storeWith(['abgate']);

    store.dispatch(toggleBoardPedal(value));

    expect(idsOf(store)).toEqual(['abgate']);
  });
});

describe('removeBoardPedal', () => {
  it('takes a plugin out of the chain', () => {
    const store = storeWith(['abgate', 'c-autofilter', 'rkr-distortion']);

    store.dispatch(removeBoardPedal('c-autofilter'));

    expect(idsOf(store)).toEqual(['abgate', 'rkr-distortion']);
  });

  it('never adds a plugin that the chain lacks', () => {
    const store = storeWith(['abgate']);

    store.dispatch(removeBoardPedal('rkr-distortion'));

    expect(idsOf(store)).toEqual(['abgate']);
  });
});

describe('moveBoardPedal', () => {
  it('moves a pedal one place earlier or later', () => {
    const store = storeWith(['abgate', 'c-autofilter', 'rkr-distortion']);

    store.dispatch(moveBoardPedal({ id: 'rkr-distortion', offset: -1 }));
    expect(idsOf(store)).toEqual(['abgate', 'rkr-distortion', 'c-autofilter']);

    store.dispatch(moveBoardPedal({ id: 'abgate', offset: 1 }));
    expect(idsOf(store)).toEqual(['rkr-distortion', 'abgate', 'c-autofilter']);
  });

  it('keeps the state of the moved pedal', () => {
    const store = storeWith(['abgate', 'rkr-distortion']);
    store.dispatch(togglePedalBypass('rkr-distortion'));

    store.dispatch(moveBoardPedal({ id: 'rkr-distortion', offset: -1 }));

    expect(pedalsOf(store)).toEqual([{ id: 'rkr-distortion', isOn: false }, { id: 'abgate', isOn: true }]);
  });

  it.each([
    ['the first pedal earlier', { id: 'abgate', offset: -1 }],
    ['the last pedal later', { id: 'rkr-distortion', offset: 1 }],
    ['a pedal past the end', { id: 'abgate', offset: 5 }],
    ['a plugin that the chain lacks', { id: 'mda-ambience', offset: 1 }],
    ['by an offset that is not whole', { id: 'abgate', offset: 0.5 }],
    ['without an offset', { id: 'abgate' }],
    ['without a payload', undefined]
  ])('changes nothing to move %s', (_case, payload) => {
    const store = storeWith(['abgate', 'rkr-distortion']);

    store.dispatch(moveBoardPedal(payload));

    expect(idsOf(store)).toEqual(['abgate', 'rkr-distortion']);
  });
});

describe('togglePedalBypass', () => {
  it('bypasses a pedal that is on, then turns it on again', () => {
    const store = storeWith(['abgate', 'rkr-distortion']);

    store.dispatch(togglePedalBypass('rkr-distortion'));
    expect(pedalsOf(store)[1]).toEqual({ id: 'rkr-distortion', isOn: false });

    store.dispatch(togglePedalBypass('rkr-distortion'));
    expect(pedalsOf(store)[1]).toEqual({ id: 'rkr-distortion', isOn: true });
  });

  it('changes nothing for a plugin that the chain lacks', () => {
    const store = storeWith(['abgate']);

    store.dispatch(togglePedalBypass('rkr-distortion'));

    expect(pedalsOf(store)).toEqual([{ id: 'abgate', isOn: true }]);
  });
});

describe('replaceBoard', () => {
  it('replaces the pedalboard, without the invalid pedals of the new one', () => {
    const store = storeWith(['abgate']);

    store.dispatch(replaceBoard({ name: 'Shared rig', pedals: [{ id: 'rkr-distortion', isOn: false }, 'x'] }));

    expect(selectBoard(store.getState())).toEqual({ name: 'Shared rig', pedals: [{ id: 'rkr-distortion', isOn: false }], accountId: null });
  });

  it('keeps the id of a pedalboard of the account that it opens', () => {
    const store = storeWith(['abgate']);

    store.dispatch(replaceBoard({ name: 'Rig', pedals: [], accountId: 'board-1' }));

    expect(selectBoard(store.getState()).accountId).toBe('board-1');
  });

  it('starts a new pedalboard from a value that is not one', () => {
    const store = storeWith(['abgate']);

    store.dispatch(replaceBoard(null));

    expect(selectBoard(store.getState())).toEqual(NEW_BOARD);
  });
});

describe('linkBoardToAccount', () => {
  it('links the pedalboard to its account copy, keeping its name and chain', () => {
    const store = storeWith(['abgate']);

    store.dispatch(linkBoardToAccount('board-1'));

    expect(selectBoard(store.getState())).toEqual({ name: 'Rig', pedals: [{ id: 'abgate', isOn: true }], accountId: 'board-1' });
  });

  it.each([[null], [''], [42], ['x'.repeat(101)]])('unlinks it for %j', (value) => {
    const store = storeWith(['abgate']);
    store.dispatch(linkBoardToAccount('board-1'));

    store.dispatch(linkBoardToAccount(value));

    expect(selectBoard(store.getState()).accountId).toBeNull();
  });
});

describe('the selectors', () => {
  it('give the same list of ids while the chain holds the same plugins', () => {
    const store = storeWith(['abgate', 'rkr-distortion']);
    const ids = idsOf(store);

    store.dispatch(renameBoard('Other'));

    expect(idsOf(store)).toBe(ids);
    expect(selectBoardPedalCount(store.getState())).toBe(2);
  });
});

describe('the persistence', () => {
  it('keeps the pedalboard in the browser and starts from it after a reload', () => {
    const firstVisit = setupStore();
    firstVisit.dispatch(renameBoard('Funky wah rig'));
    firstVisit.dispatch(toggleBoardPedal('abgate'));
    firstVisit.dispatch(togglePedalBypass('abgate'));

    firstVisit.dispatch(linkBoardToAccount('board-1'));

    const keptBoard = { name: 'Funky wah rig', pedals: [{ id: 'abgate', isOn: false }], accountId: 'board-1' };
    expect(JSON.parse(window.localStorage.getItem('pb-board'))).toEqual(keptBoard);
    expect(selectBoard(setupStore().getState())).toEqual(keptBoard);
  });
});
