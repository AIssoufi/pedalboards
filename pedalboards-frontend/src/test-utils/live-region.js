// Dependencies
import { act } from '@testing-library/react';

// Constants
import { LIVE_REGION_SETTLE_DELAY_MS } from '../hooks/useLiveRegionText/constants';

// Time waited for a region to settle: twice its delay, so that a slow timer still fires in it
const SETTLING_WAIT_MS = LIVE_REGION_SETTLE_DELAY_MS * 2;

/**
 * Lets the live regions of a page settle (`useLiveRegionText`), so that a text they are due to
 * read is in them by then, with real timers. It waits inside act, since the page renders again
 * when a region settles.
 *
 * @returns {Promise<void>} Resolves once the regions have settled.
 * @example
 * await waitPastLiveRegionSettling();
 * expect(screen.getByRole('status').textContent).toBe('');
 */
const waitPastLiveRegionSettling = () => act(() => new Promise((resolve) => {
  setTimeout(resolve, SETTLING_WAIT_MS);
}));

export { waitPastLiveRegionSettling };
