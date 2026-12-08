// Dependencies
import { act } from 'react';

// Services
import { ReviewService } from '../../../../../services';

// Utils
import { render } from '../../../../../test-utils';

// Hooks
import useDecision from '.';

// Utils of the copies, whose making the tests choose
import { makeImageCopies } from '../../../../../utils/image-copies';

vi.mock('../../../../../utils/image-copies', () => ({ makeImageCopies: vi.fn() }));

const DECISION = {
  id: 'proposal-1', decision: 'approve', updatedAt: '2026-12-06T10:00:00.000Z'
};

// Renders the hook in a component and keeps its last result in `result.current`
const renderDecision = () => {
  const result = {};
  const Probe = () => {
    result.current = useDecision();

    return null;
  };
  render(<Probe />);

  return result;
};

describe('useDecision', () => {
  beforeEach(() => {
    makeImageCopies.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the decision and gives the next proposal waiting', async () => {
    const decide = vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: { submission: {}, nextId: 'proposal-2' } });
    const onDecided = vi.fn();
    window.addEventListener('pedalboards:review-decided', onDecided);
    const result = renderDecision();

    let outcome;
    await act(async () => {
      outcome = await result.current.send(DECISION);
    });

    expect(decide).toHaveBeenCalledWith({ ...DECISION, imageCopies: [] });
    expect(outcome).toEqual({ isDone: true, nextId: 'proposal-2' });
    expect(result.current).toMatchObject({ isSending: false, failure: null });
    expect(onDecided).toHaveBeenCalledTimes(1);
    window.removeEventListener('pedalboards:review-decided', onDecided);
  });

  it('approves a picture with the copies that the browser made of it', async () => {
    const picture = new Blob(['png'], { type: 'image/png' });
    const copies = [{ field: 'imageCopy200', file: new File(['webp'], '200.webp', { type: 'image/webp' }) }];
    vi.spyOn(ReviewService, 'getImage').mockResolvedValue(picture);
    makeImageCopies.mockResolvedValue(copies);
    const decide = vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: { nextId: null } });
    const result = renderDecision();

    await act(async () => {
      await result.current.send({ ...DECISION, hasImage: true });
    });

    expect(ReviewService.getImage).toHaveBeenCalledExactlyOnceWith('proposal-1');
    expect(makeImageCopies).toHaveBeenCalledExactlyOnceWith(picture);
    expect(decide).toHaveBeenCalledWith({ ...DECISION, hasImage: true, imageCopies: copies });
  });

  it.each([
    ['an approval without a picture', { ...DECISION, hasImage: false }],
    ['an approval that does not say', DECISION],
    ['a request for changes', { ...DECISION, decision: 'ask_changes', note: 'More.', hasImage: true }],
    ['a rejection', { ...DECISION, decision: 'reject', note: 'No.', hasImage: true }]
  ])('makes no copies for %s', async (_case, decision) => {
    vi.spyOn(ReviewService, 'getImage');
    const decide = vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: {} });
    const result = renderDecision();

    await act(async () => {
      await result.current.send(decision);
    });

    expect(ReviewService.getImage).not.toHaveBeenCalled();
    expect(decide).toHaveBeenCalledWith({ ...decision, imageCopies: [] });
  });

  it('approves a picture alone when it does not load', async () => {
    vi.spyOn(ReviewService, 'getImage').mockResolvedValue(null);
    const decide = vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: {} });
    const result = renderDecision();

    await act(async () => {
      await result.current.send({ ...DECISION, hasImage: true });
    });

    expect(makeImageCopies).toHaveBeenCalledExactlyOnceWith(null);
    expect(decide).toHaveBeenCalledWith({ ...DECISION, hasImage: true, imageCopies: [] });
  });

  it.each([null, '', 7, undefined])('reads the next id %j as none', async (nextId) => {
    vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: { nextId } });
    const result = renderDecision();

    let outcome;
    await act(async () => {
      outcome = await result.current.send(DECISION);
    });

    expect(outcome).toEqual({ isDone: true, nextId: null });
  });

  it('tells that it waits for the answer', async () => {
    let answer;
    vi.spyOn(ReviewService, 'decide').mockReturnValue(new Promise((resolve) => {
      answer = resolve;
    }));
    const result = renderDecision();

    let sending;
    act(() => {
      sending = result.current.send(DECISION);
    });
    expect(result.current.isSending).toBe(true);

    await act(async () => {
      answer({ data: {} });
      await sending;
    });
    expect(result.current.isSending).toBe(false);
  });

  it('keeps why a decision was refused, and whether the proposal changed', async () => {
    vi.spyOn(ReviewService, 'decide').mockRejectedValue(
      Object.assign(new Error('the author sent a new version of this proposal: open it again'), { status: 409 })
    );
    const onDecided = vi.fn();
    window.addEventListener('pedalboards:review-decided', onDecided);
    const result = renderDecision();

    let outcome;
    await act(async () => {
      outcome = await result.current.send(DECISION);
    });

    expect(onDecided).not.toHaveBeenCalled();
    window.removeEventListener('pedalboards:review-decided', onDecided);
    expect(outcome).toEqual({ isDone: false, nextId: null });
    expect(result.current.failure).toMatchObject({
      message: 'the author sent a new version of this proposal: open it again', isConflict: true, isUnreachable: false
    });
  });

  it('tells a failure that is not a conflict', async () => {
    vi.spyOn(ReviewService, 'decide').mockRejectedValue(Object.assign(new Error('The request failed (500)'), { status: 500 }));
    const result = renderDecision();

    await act(async () => {
      await result.current.send(DECISION);
    });

    expect(result.current.failure).toMatchObject({ isConflict: false });
  });
});
