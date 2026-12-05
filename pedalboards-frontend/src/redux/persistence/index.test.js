// Redux
import setupStore from '../store';
import { clearCompare, selectCompareItems, toggleCompare } from '../compare/slice';
import { selectFavouriteIds, toggleFavourite } from '../favourites/slice';

// Middlewares
import { createPersistenceMiddleware } from '.';

const ABGATE = { id: 'abgate', label: 'abGate' };
const readStorage = key => window.localStorage.getItem(key);

describe('the store', () => {
  it('keeps the favourites and the compare selection in the browser', () => {
    const store = setupStore();

    store.dispatch(toggleFavourite('abgate'));
    store.dispatch(toggleCompare(ABGATE));

    expect(readStorage('pb-favourites')).toBe('["abgate"]');
    expect(readStorage('pb-compare')).toBe('[{"id":"abgate","label":"abGate"}]');
  });

  it('starts from them after a reload', () => {
    const firstVisit = setupStore();
    firstVisit.dispatch(toggleFavourite('abgate'));
    firstVisit.dispatch(toggleCompare(ABGATE));

    const nextVisit = setupStore();

    expect(selectFavouriteIds(nextVisit.getState())).toEqual(['abgate']);
    expect(selectCompareItems(nextVisit.getState())).toEqual([ABGATE]);
  });

  it('keeps an emptied selection empty', () => {
    const store = setupStore();
    store.dispatch(toggleCompare(ABGATE));

    store.dispatch(clearCompare());

    expect(readStorage('pb-compare')).toBe('[]');
    expect(selectCompareItems(setupStore().getState())).toEqual([]);
  });

  it('writes nothing for the actions of the other slices', () => {
    setupStore().dispatch({ type: 'plugins/load/pending', meta: { requestId: '1' } });

    expect(readStorage('pb-favourites')).toBeNull();
    expect(readStorage('pb-compare')).toBeNull();
  });
});

describe('createPersistenceMiddleware', () => {
  // A store whose slice changes with each action that names it
  const createStore = ({ getStorage } = {}) => {
    let state = { list: { items: [] } };
    const store = { getState: () => state };
    const next = (action) => {
      if (action.type === 'add') state = { list: { items: [...state.list.items, action.payload] } };
      return action;
    };
    const middleware = createPersistenceMiddleware({
      slices: [{ sliceName: 'list', storageKey: 'pb-test', toStoredValue: slice => slice.items }],
      getStorage
    });
    return middleware(store)(next);
  };

  it('writes the list of a changed slice, and returns what the next middleware returns', () => {
    const dispatch = createStore();
    const action = { type: 'add', payload: 'a' };

    expect(dispatch(action)).toBe(action);
    expect(readStorage('pb-test')).toBe('["a"]');
  });

  it('keeps working when the storage is blocked', () => {
    const blockedStorage = () => {
      throw new DOMException('The storage is blocked', 'SecurityError');
    };
    const dispatch = createStore({ getStorage: blockedStorage });

    expect(() => dispatch({ type: 'add', payload: 'a' })).not.toThrow();
  });
});
