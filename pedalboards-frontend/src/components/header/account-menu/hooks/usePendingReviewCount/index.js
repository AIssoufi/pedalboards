// Dependencies
import { useEffect, useState } from 'react';

// Services
import { ReviewService } from '../../../../../services';

// Utils
import { toPendingCount } from '../../utils';

/**
 * Keeps the count of the proposals waiting for the decision of the owner, which the Review queue
 * item of their menu shows. It loads each time it is enabled, as each time the menu opens, and
 * stays as it was when the API gives no answer or refuses: the queue in the admin tells the rest.
 *
 * @param {Object} [params]
 * @param {boolean} [params.isEnabled=false] - Whether to load it, for the owner with the menu open.
 * @returns {number} The proposals waiting, 0 until the first answer.
 */
const usePendingReviewCount = ({ isEnabled = false } = {}) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isEnabled) return undefined;

    // False once the menu closes or the member changes: a late answer is then ignored
    let isCurrent = true;
    ReviewService.getCounts().then((counts) => {
      if (isCurrent) setCount(toPendingCount(counts));
    }, () => {});

    return () => {
      isCurrent = false;
    };
  }, [isEnabled]);

  return count;
};

export default usePendingReviewCount;
