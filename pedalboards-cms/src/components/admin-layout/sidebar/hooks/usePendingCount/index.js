// Dependencies
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

// Services
import { ReviewService } from '../../../../../services';

// Constants
import { REVIEW_DECIDED_EVENT } from '../../../../../utils/review/constants';

// Utils
import { toPendingCount } from '../../utils';

/**
 * Keeps the count of the proposals waiting for a decision, which the review queue link shows to
 * the owner. It loads again on each change of page and after each decision saved, and stays at 0
 * when the API gives no answer: the queue tells the rest.
 *
 * @param {Object} [params]
 * @param {boolean} [params.isEnabled=false] - Whether to load it: for the owner alone.
 * @returns {number} The count, 0 while it loads or when it is not enabled.
 */
const usePendingCount = ({ isEnabled = false } = {}) => {
  const [count, setCount] = useState(0);
  const [decisionCount, setDecisionCount] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!isEnabled) return undefined;

    const handleDecided = () => setDecisionCount(current => current + 1);
    window.addEventListener(REVIEW_DECIDED_EVENT, handleDecided);

    return () => window.removeEventListener(REVIEW_DECIDED_EVENT, handleDecided);
  }, [isEnabled]);

  useEffect(() => {
    if (!isEnabled) return undefined;

    let isCurrent = true;
    ReviewService.getCounts()
      .then(({ data }) => {
        if (isCurrent) setCount(toPendingCount(data));
      })
      .catch(() => {});

    return () => {
      isCurrent = false;
    };
  }, [isEnabled, pathname, decisionCount]);

  return isEnabled ? count : 0;
};

export default usePendingCount;
