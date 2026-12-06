// Services
import ReviewService from './review.service';

// Address of the core service in `.env.test`
const SERVICE_URL = 'http://localhost:8080';

// Address, method, headers and body of the only request sent
const readSentRequest = () => {
  const [[url, options]] = globalThis.fetch.mock.calls;

  return { url: String(url), method: options?.method ?? 'GET', body: options?.body };
};

describe('ReviewService', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ data: { counts: {}, submissions: [] } })
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('getQueue', () => {
    it('asks for one tab of the queue', async () => {
      const answer = await ReviewService.getQueue('changes_requested');

      expect(readSentRequest()).toEqual({
        url: `${SERVICE_URL}/api/admin/submissions?status=changes_requested`, method: 'GET', body: undefined
      });
      expect(answer.data).toEqual({ counts: {}, submissions: [] });
    });

    it('encodes the tab', async () => {
      await ReviewService.getQueue('a&b');

      expect(readSentRequest().url).toBe(`${SERVICE_URL}/api/admin/submissions?status=a%26b`);
    });
  });

  describe('getCounts', () => {
    it('asks for the counts alone', async () => {
      await ReviewService.getCounts();

      expect(readSentRequest()).toEqual({ url: `${SERVICE_URL}/api/admin/submissions/counts`, method: 'GET', body: undefined });
    });
  });

  describe('getProposal', () => {
    it('asks for one proposal, its id encoded', async () => {
      await ReviewService.getProposal('a/b');

      expect(readSentRequest().url).toBe(`${SERVICE_URL}/api/admin/submissions/a%2Fb`);
    });

    it.each(['', '..', undefined])('refuses the id %j without a request', async (id) => {
      await expect(ReviewService.getProposal(id)).rejects.toThrow('The proposal has no id');
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });
  });

  describe('decide', () => {
    it('posts the decision, its note and the version reviewed as JSON', async () => {
      await ReviewService.decide({
        id: '4b0c', decision: 'ask_changes', note: 'Add the Mix control.', updatedAt: '2026-12-06T10:00:00.000Z'
      });

      expect(readSentRequest()).toEqual({
        url: `${SERVICE_URL}/api/admin/submissions/4b0c/decision`,
        method: 'POST',
        body: '{"decision":"ask_changes","note":"Add the Mix control.","updatedAt":"2026-12-06T10:00:00.000Z"}'
      });
      expect(globalThis.fetch.mock.calls[0][1].headers).toEqual({ 'Content-Type': 'application/json' });
    });

    it('rejects with the message of a refusal', async () => {
      globalThis.fetch.mockResolvedValue({
        ok: false, status: 409, json: () => Promise.resolve({ msg: 'this proposal is not waiting for a decision' })
      });

      await expect(ReviewService.decide({ id: '4b0c', decision: 'approve', updatedAt: 'x' }))
        .rejects.toMatchObject({ status: 409, message: 'this proposal is not waiting for a decision' });
    });

    it('refuses a decision without an id', async () => {
      await expect(ReviewService.decide()).rejects.toThrow('The proposal has no id');
    });
  });

  describe('buildImageUrl', () => {
    it('gives the address of the proposed picture', () => {
      expect(ReviewService.buildImageUrl('4b0c')).toBe(`${SERVICE_URL}/api/admin/submissions/4b0c/image`);
    });

    it.each(['', '.', null])('gives an empty text for the id %j', (id) => {
      expect(ReviewService.buildImageUrl(id)).toBe('');
    });
  });
});
