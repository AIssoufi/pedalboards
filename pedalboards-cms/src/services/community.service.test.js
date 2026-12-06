// Services
import CommunityService from './community.service';

// Address of the core service in `.env.test`
const SERVICE_URL = 'http://localhost:8080';

// Address, method and body of the only request sent
const readSentRequest = () => {
  const [[url, options]] = globalThis.fetch.mock.calls;

  return { url: String(url), method: options?.method ?? 'GET', body: options?.body };
};

describe('CommunityService', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ data: { members: [], total: 0 } })
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('listMembers', () => {
    it('asks for every member without a search', async () => {
      const answer = await CommunityService.listMembers();

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/admin/members`, method: 'GET', body: undefined });
      expect(answer.data).toEqual({ members: [], total: 0 });
    });

    it('sends the search, trimmed and encoded', async () => {
      await CommunityService.listMembers('  Léa & Tom ');

      expect(readSentRequest().url).toBe(`${SERVICE_URL}/api/admin/members?query=L%C3%A9a+%26+Tom`);
    });

    it.each(['   ', 42, null])('asks for every member for the search %j', async (query) => {
      await CommunityService.listMembers(query);

      expect(readSentRequest().url).toBe(`${SERVICE_URL}/api/admin/members`);
    });
  });

  describe('listHiddenBoards', () => {
    it('asks for the hidden boards', async () => {
      const answer = await CommunityService.listHiddenBoards();

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/admin/boards`, method: 'GET', body: undefined });
      expect(answer.data).toEqual({ members: [], total: 0 });
    });
  });

  describe('changeMember', () => {
    it('patches the role of a member as JSON, their id encoded', async () => {
      await CommunityService.changeMember({ id: 'a/b', change: { role: 'author' } });

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/admin/members/a%2Fb`, method: 'PATCH', body: '{"role":"author"}' });
    });

    it.each([undefined, { change: { status: 'suspended' } }, { id: '', change: {} }])(
      'refuses a change without an id (%j)',
      async (params) => {
        await expect(CommunityService.changeMember(params)).rejects.toThrow('The member has no id');
        expect(globalThis.fetch).not.toHaveBeenCalled();
      }
    );
  });
});
