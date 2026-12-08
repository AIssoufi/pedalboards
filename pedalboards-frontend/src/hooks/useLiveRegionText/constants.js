/**
 * Time a live region that mounts with the page stays empty, so that assistive technologies meet
 * it before it reads a text, as React Aria waits before the first text of its live region.
 */
const LIVE_REGION_SETTLE_DELAY_MS = 100;

export { LIVE_REGION_SETTLE_DELAY_MS };
