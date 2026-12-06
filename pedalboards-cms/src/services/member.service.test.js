// Services
import MemberService from './member.service';

// Address of the core service in `.env.test`
const SERVICE_URL = 'http://localhost:8080';

// Address and method of the only request sent
const readSentRequest = () => {
  const [[url, options]] = globalThis.fetch.mock.calls;

  return { url: String(url), method: options?.method ?? 'GET' };
};

describe('MemberService', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ data: { id: 'member-1', role: 'owner' } })
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('getSignedInMember', () => {
    it('asks the API who is signed in', async () => {
      const answer = await MemberService.getSignedInMember();

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/me`, method: 'GET' });
      expect(answer.data).toEqual({ id: 'member-1', role: 'owner' });
    });

    it('rejects with the status when no one is signed in', async () => {
      globalThis.fetch.mockResolvedValue({
        ok: false, status: 401, json: () => Promise.resolve({ msg: 'sign in to continue' })
      });

      await expect(MemberService.getSignedInMember()).rejects.toMatchObject({ status: 401 });
    });
  });

  describe('signOut', () => {
    it('ends the session through the sign-in of the site', async () => {
      await MemberService.signOut();

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/auth/sign-out`, method: 'POST' });
    });
  });
});
