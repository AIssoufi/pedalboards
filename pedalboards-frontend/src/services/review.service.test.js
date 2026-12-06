import { jsonResponse } from '../test-utils/fetch';
import { getCounts } from './review.service';

const COUNTS = {
  pending: 3, changes_requested: 1, approved: 12, rejected: 2
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getCounts', () => {
  it('reads the counts of the review queue on the origin of the site', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: { msg: 'Counts found', data: COUNTS } }));

    await expect(getCounts()).resolves.toEqual(COUNTS);
    expect(window.fetch).toHaveBeenCalledWith('/api/admin/submissions/counts', undefined);
  });

  it('gives nothing for an answer without data', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ body: null }));

    await expect(getCounts()).resolves.toBeUndefined();
  });

  it('rejects for anyone but the owner', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(jsonResponse({ status: 403, body: { msg: 'only the owner can do this' } }));

    await expect(getCounts()).rejects.toMatchObject({ status: 403 });
  });
});
