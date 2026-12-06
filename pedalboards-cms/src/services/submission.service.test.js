// Services
import SubmissionService from './submission.service';

// Address of the core service in `.env.test`
const SERVICE_URL = 'http://localhost:8080';

// Address, method and body of the only request sent
const readSentRequest = () => {
  const [[url, options]] = globalThis.fetch.mock.calls;

  return { url: String(url), method: options?.method ?? 'GET', body: options?.body };
};

describe('SubmissionService', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ data: { plugins: [], submissions: [] } })
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('getMyPlugins', () => {
    it('asks the API for the plugins and the proposals of the member', async () => {
      const answer = await SubmissionService.getMyPlugins();

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/me/submissions`, method: 'GET', body: undefined });
      expect(answer.data).toEqual({ plugins: [], submissions: [] });
    });

    it('rejects with the status of a refused account', async () => {
      globalThis.fetch.mockResolvedValue({
        ok: false, status: 403, json: () => Promise.resolve({ msg: 'your account cannot do this' })
      });

      await expect(SubmissionService.getMyPlugins()).rejects.toMatchObject({ status: 403 });
    });
  });

  describe('propose', () => {
    it('sends the form for review', async () => {
      const formData = new FormData();

      await SubmissionService.propose(formData);

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/me/submissions`, method: 'POST', body: formData });
    });
  });

  describe('resend', () => {
    it('sends the corrected form to the address of the proposal, its id encoded', async () => {
      const formData = new FormData();

      await SubmissionService.resend({ id: 'a/b', formData });

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/me/submissions/a%2Fb`, method: 'PUT', body: formData });
    });

    it.each([undefined, null, '', '..', 7])('refuses the id %j before any request', async id => {
      await expect(SubmissionService.resend({ id, formData: new FormData() })).rejects.toThrow('The proposal has no id');
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    it('refuses a call without parameters', async () => {
      await expect(SubmissionService.resend()).rejects.toThrow('The proposal has no id');
    });
  });

  describe('withdraw', () => {
    it('deletes the proposal', async () => {
      await SubmissionService.withdraw('proposal-1');

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/me/submissions/proposal-1`, method: 'DELETE', body: undefined });
    });

    it('refuses an unusable id', async () => {
      await expect(SubmissionService.withdraw('.')).rejects.toThrow('The proposal has no id');
    });
  });

  describe('buildImageUrl', () => {
    it('gives the address of the proposed picture', () => {
      expect(SubmissionService.buildImageUrl('proposal-1')).toBe(`${SERVICE_URL}/api/me/submissions/proposal-1/image`);
    });

    it.each([undefined, '', '..'])('gives an empty text for the id %j', id => {
      expect(SubmissionService.buildImageUrl(id)).toBe('');
    });
  });
});
