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

    it('posts an approval with the copies of its picture as a form', async () => {
      const copy = new File(['webp'], '200.webp', { type: 'image/webp' });

      await ReviewService.decide({
        id: '4b0c',
        decision: 'approve',
        updatedAt: '2026-12-06T10:00:00.000Z',
        hasImage: true,
        imageCopies: [{ field: 'imageCopy200', file: copy }]
      });

      const { url, method, body } = readSentRequest();
      expect({ url, method }).toEqual({ url: `${SERVICE_URL}/api/admin/submissions/4b0c/decision`, method: 'POST' });
      expect(body).toBeInstanceOf(FormData);
      expect([...body.keys()]).toEqual(['decision', 'updatedAt', 'imageCopy200']);
      expect(body.get('decision')).toBe('approve');
      expect(body.get('imageCopy200')).toBe(copy);
    });

    it.each([
      ['no copies', []],
      ['copies that are not a list', 'copies'],
      ['null copies', null]
    ])('posts JSON with %s', async (_case, imageCopies) => {
      await ReviewService.decide({
        id: '4b0c', decision: 'approve', updatedAt: '2026-12-06T10:00:00.000Z', imageCopies
      });

      expect(readSentRequest().body).toBe('{"decision":"approve","updatedAt":"2026-12-06T10:00:00.000Z"}');
    });

    it('posts the size of the approved picture after its copies in the form, as text', async () => {
      const copy = new File(['webp'], '200.webp', { type: 'image/webp' });

      await ReviewService.decide({
        id: '4b0c',
        decision: 'approve',
        updatedAt: '2026-12-06T10:00:00.000Z',
        imageCopies: [{ field: 'imageCopy200', file: copy }],
        imageSize: { width: 261, height: 430 }
      });

      const { body } = readSentRequest();
      expect([...body.keys()]).toEqual(['decision', 'updatedAt', 'imageCopy200', 'imageWidth', 'imageHeight']);
      expect(body.get('imageWidth')).toBe('261');
      expect(body.get('imageHeight')).toBe('430');
    });

    it('posts the size of an approved picture without copies in the JSON, as numbers', async () => {
      await ReviewService.decide({
        id: '4b0c', decision: 'approve', updatedAt: '2026-12-06T10:00:00.000Z', imageSize: { width: 985, height: 161 }
      });

      expect(JSON.parse(readSentRequest().body)).toEqual({
        decision: 'approve', updatedAt: '2026-12-06T10:00:00.000Z', imageWidth: 985, imageHeight: 161
      });
    });

    it.each([
      ['a null size', null],
      ['a width of 0', { width: 0, height: 161 }],
      ['a height as text', { width: 985, height: '161' }],
      ['a size that is no object', 'big']
    ])('posts no size with %s', async (_case, imageSize) => {
      await ReviewService.decide({
        id: '4b0c', decision: 'approve', updatedAt: '2026-12-06T10:00:00.000Z', imageSize
      });

      expect(readSentRequest().body).toBe('{"decision":"approve","updatedAt":"2026-12-06T10:00:00.000Z"}');
    });
  });

  describe('getImage', () => {
    it('loads the proposed picture without the cache', async () => {
      const picture = new Blob(['png'], { type: 'image/png' });
      globalThis.fetch.mockResolvedValue({ ok: true, status: 200, blob: () => Promise.resolve(picture) });

      expect(await ReviewService.getImage('4b0c')).toBe(picture);
      expect(globalThis.fetch).toHaveBeenCalledWith(`${SERVICE_URL}/api/admin/submissions/4b0c/image`, { cache: 'no-store' });
    });

    it('gives null for a picture that the API does not serve', async () => {
      globalThis.fetch.mockResolvedValue({ ok: false, status: 404, blob: () => Promise.resolve(new Blob()) });

      expect(await ReviewService.getImage('4b0c')).toBeNull();
    });

    it('gives null when the API is unreachable', async () => {
      globalThis.fetch.mockRejectedValue(new TypeError('Failed to fetch'));

      expect(await ReviewService.getImage('4b0c')).toBeNull();
    });

    it.each(['', '..', undefined])('gives null for the id %j without a request', async (id) => {
      expect(await ReviewService.getImage(id)).toBeNull();
      expect(globalThis.fetch).not.toHaveBeenCalled();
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
