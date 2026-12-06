// Dependencies
import { act, render } from '@testing-library/react';

// Services
import { ReviewService } from '../../../../../services';

// Hooks
import usePendingReviewCount from '.';

// Renders the hook in a component and keeps its last result in `result.current`
const renderCount = (params) => {
  const result = {};
  const Probe = ({ hookParams }) => {
    result.current = usePendingReviewCount(hookParams);

    return null;
  };
  const view = render(<Probe hookParams={params} />);

  return { result, rerender: nextParams => view.rerender(<Probe hookParams={nextParams} />) };
};

// Lets the answers that the spies gave settle, inside act
const settle = () => act(async () => {
  await Promise.resolve();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it('loads the proposals waiting once enabled', async () => {
  const getCounts = vi.spyOn(ReviewService, 'getCounts').mockResolvedValue({ pending: 3, approved: 12 });
  const { result } = renderCount({ isEnabled: true });

  expect(result.current).toBe(0);
  await settle();

  expect(getCounts).toHaveBeenCalledTimes(1);
  expect(result.current).toBe(3);
});

it('asks nothing while it is not enabled', async () => {
  const getCounts = vi.spyOn(ReviewService, 'getCounts');
  const { result } = renderCount();
  await settle();

  expect(getCounts).not.toHaveBeenCalled();
  expect(result.current).toBe(0);
});

it('loads it again each time it is enabled again, as each time the menu opens', async () => {
  const getCounts = vi.spyOn(ReviewService, 'getCounts')
    .mockResolvedValueOnce({ pending: 3 })
    .mockResolvedValueOnce({ pending: 1 });
  const { result, rerender } = renderCount({ isEnabled: true });
  await settle();

  rerender({ isEnabled: false });
  rerender({ isEnabled: true });
  await settle();

  expect(getCounts).toHaveBeenCalledTimes(2);
  expect(result.current).toBe(1);
});

it('ignores an answer that comes once the menu closed', async () => {
  let answer;
  vi.spyOn(ReviewService, 'getCounts').mockReturnValue(new Promise((resolve) => {
    answer = resolve;
  }));
  const { result, rerender } = renderCount({ isEnabled: true });

  rerender({ isEnabled: false });
  answer({ pending: 5 });
  await settle();

  expect(result.current).toBe(0);
});

it('keeps the count when the API refuses or gives no answer', async () => {
  vi.spyOn(ReviewService, 'getCounts')
    .mockResolvedValueOnce({ pending: 2 })
    .mockRejectedValueOnce(Object.assign(new Error('only the owner can do this'), { status: 403 }));
  const { result, rerender } = renderCount({ isEnabled: true });
  await settle();

  rerender({ isEnabled: false });
  rerender({ isEnabled: true });
  await settle();

  expect(result.current).toBe(2);
});
