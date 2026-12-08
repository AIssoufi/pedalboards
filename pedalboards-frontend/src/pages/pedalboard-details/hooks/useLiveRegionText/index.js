// Dependencies
import { useEffect, useState } from 'react';

// Constants
import { LIVE_REGION_SETTLE_DELAY_MS } from '../../constants';

/**
 * Gives the text of a live region that mounts with the component: none while the region is new,
 * then `text`. A live region that enters the page with its text already in it is often not read,
 * so the region first enters the page empty, and assistive technologies meet it before it speaks.
 * A text that changes after that is read as the region changes. A text that is gone before the
 * region settles is never read, such as the waiting of a request that answers at once.
 *
 * @param {Object} params
 * @param {*} params.text - Text the region reads, such as 'Loading the plugin', or '' for none.
 *   Anything other than a text reads as none.
 * @returns {string} The text to render in the region.
 * @example
 * const statusText = useLiveRegionText({ text: isFetching ? LOADING_STATUS_TEXT : '' });
 * return <p className="visually-hidden" role="status">{statusText}</p>;
 */
const useLiveRegionText = ({ text } = {}) => {
  const [isSettled, setIsSettled] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSettled(true), LIVE_REGION_SETTLE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const isText = typeof text === 'string';
  return isSettled && isText ? text : '';
};

export default useLiveRegionText;
