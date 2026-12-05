// Redux
import setupStore from '../store';
import { loadAccount, selectAccount, signOutAccount } from './slice';

// Services
import { AccountService } from '../../services';

// Utils
import { RequestError } from '../../helpers/request.helper';

const LEA = { name: 'Léa Martin', email: 'lea@example.com', role: 'member' };

afterEach(() => {
  vi.restoreAllMocks();
});

describe('loadAccount', () => {
  it('holds the member of the session', async () => {
    vi.spyOn(AccountService, 'getSession').mockResolvedValue({ user: { ...LEA, id: 'u1' }, session: {} });
    const store = setupStore();

    await store.dispatch(loadAccount());

    expect(selectAccount(store.getState())).toEqual({ status: 'signedIn', member: LEA });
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
