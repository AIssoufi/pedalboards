// Redux
import setupStore from '../store';
import {
  accountDeleted, loadAccount, memberRenamed, selectAccount, signOutAccount
} from './slice';

// Services
import { AccountService } from '../../services';

// Utils
import { RequestError } from '../../helpers/request.helper';

const LEA = { name: 'Léa Martin', email: 'lea@example.com', role: 'member' };
// The member that the state holds for LEA
const LEA_MEMBER = { ...LEA, hasDisplayName: true };

afterEach(() => {
  vi.restoreAllMocks();
});

describe('loadAccount', () => {
  it('holds the member of the session', async () => {
    vi.spyOn(AccountService, 'getSession').mockResolvedValue({ user: { ...LEA, id: 'u1' }, session: {} });
    const store = setupStore();

    await store.dispatch(loadAccount());

    expect(selectAccount(store.getState())).toEqual({ status: 'signedIn', member: LEA_MEMBER });
  });

  it.each([
    ['no session', null],
    ['a suspended account', { user: { ...LEA, status: 'suspended' } }]
  ])('reads %s as signed out', async (description, answer) => {
    vi.spyOn(AccountService, 'getSession').mockResolvedValue(answer);
    const store = setupStore();

    await store.dispatch(loadAccount());

    expect(selectAccount(store.getState())).toEqual({ status: 'signedOut', member: null });
  });

  it('reads a failed request as signed out', async () => {
    vi.spyOn(AccountService, 'getSession').mockRejectedValue(new RequestError({ message: 'x', status: 503 }));
    const store = setupStore();

    await store.dispatch(loadAccount());

    expect(selectAccount(store.getState())).toEqual({ status: 'signedOut', member: null });
  });

  it('is loading while the API answers, and asks once for two calls', async () => {
    let answer;
    vi.spyOn(AccountService, 'getSession').mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    const store = setupStore();

    const first = store.dispatch(loadAccount());
    store.dispatch(loadAccount());

    expect(selectAccount(store.getState()).status).toBe('loading');
    answer(null);
    await first;
    expect(AccountService.getSession).toHaveBeenCalledTimes(1);
  });
});

describe('signOutAccount', () => {
  const signedIn = { account: { status: 'signedIn', member: LEA } };

  it('forgets the member once the API ended the session', async () => {
    vi.spyOn(AccountService, 'signOut').mockResolvedValue({ success: true });
    const store = setupStore({ preloadedState: signedIn });

    await store.dispatch(signOutAccount());

    expect(selectAccount(store.getState())).toEqual({ status: 'signedOut', member: null });
  });

  it('keeps the member when the API could not end the session', async () => {
    vi.spyOn(AccountService, 'signOut').mockRejectedValue(new RequestError({ message: 'x' }));
    const store = setupStore({ preloadedState: signedIn });

    const action = await store.dispatch(signOutAccount());

    expect(action.error).toBeDefined();
    expect(selectAccount(store.getState())).toEqual(signedIn.account);
  });
});

/**
 * Gives a store whose member is signed in.
 *
 * @returns {Promise<ReturnType<typeof setupStore>>} The store.
 */
const setupSignedInStore = async () => {
  vi.spyOn(AccountService, 'getSession').mockResolvedValue({ user: { ...LEA, id: 'u1' }, session: {} });
  const store = setupStore();
  await store.dispatch(loadAccount());
  return store;
};

describe('memberRenamed', () => {
  it('shows the new name of the member, without its surrounding spaces', async () => {
    const store = await setupSignedInStore();

    store.dispatch(memberRenamed('  Léa M.  '));

    expect(selectAccount(store.getState()).member).toEqual({ ...LEA_MEMBER, name: 'Léa M.' });
  });

  it('tells that a member signed in by link now has a name', async () => {
    vi.spyOn(AccountService, 'getSession').mockResolvedValue({ user: { ...LEA, name: '', id: 'u1' }, session: {} });
    const store = setupStore();
    await store.dispatch(loadAccount());

    expect(selectAccount(store.getState()).member).toEqual({ ...LEA, name: 'lea', hasDisplayName: false });

    store.dispatch(memberRenamed('Léa'));

    expect(selectAccount(store.getState()).member).toEqual({ ...LEA, name: 'Léa', hasDisplayName: true });
  });

  it.each([['a blank name', '   '], ['no name', undefined], ['a number', 42]])('keeps the name for %s', async (description, name) => {
    const store = await setupSignedInStore();

    store.dispatch(memberRenamed(name));

    expect(selectAccount(store.getState()).member).toEqual(LEA_MEMBER);
  });

  it('changes nothing when nobody is signed in', () => {
    const store = setupStore();

    store.dispatch(memberRenamed('Léa'));

    expect(selectAccount(store.getState())).toEqual({ status: 'unknown', member: null });
  });
});

describe('accountDeleted', () => {
  it('forgets the member, who is signed out', async () => {
    const store = await setupSignedInStore();

    store.dispatch(accountDeleted());

    expect(selectAccount(store.getState())).toEqual({ status: 'signedOut', member: null });
  });
});
