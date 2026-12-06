// Dependencies
import { useEffect, useState } from 'react';

// Services
import { ReviewService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

// Constants
import { REVIEW_STATUSES } from '../../../../utils/review/constants';

/**
 * State of a tab of the review queue.
 *
 * @typedef {Object} ReviewQueue
 * @property {Object} counts - Count of the proposals of each status, as the API gives them.
 * @property {Object[]} items - Proposals of the tab, each `{ submission, plugin, checks }`.
 * @property {boolean} hasLoaded - Whether the API answered once.
 * @property {boolean} isLoading - Whether a load waits for its answer.
 * @property {{ message: string, isUnreachable: boolean, detail: string } | null} failure - Why the
 *   last load failed.
 * @property {() => void} reload - Loads the tab again.
 */

/**
 * Loads the counts of the review queue and the proposals of one tab, again when the tab changes.
 *
 * @param {Object} [params]
 * @param {string} [params.status='pending'] - The tab, one of the statuses of a proposal.
 * @returns {ReviewQueue} The state of the tab.
 */
const useReviewQueue = ({ status = REVIEW_STATUSES.pending } = {}) => {
  const [queue, setQueue] = useState({ counts: {}, items: [] });
  const [failure, setFailure] = useState(null);
  // Loads asked for, and the last one that answered
  const [attempt, setAttempt] = useState(0);
  const [answered, setAnswered] = useState(null);

  useEffect(() => {
    // False once a later load starts or the page is left: the answer is then ignored
    let isCurrent = true;
    const load = { status, attempt };

    ReviewService.getQueue(status).then((answer) => {
      if (!isCurrent) return;

      const items = Array.isArray(answer?.data?.submissions) ? answer.data.submissions : [];
      const counts = typeof answer?.data?.counts === 'object' && answer.data.counts !== null ? answer.data.counts : {};
      setQueue({ counts, items });
      setFailure(null);
      setAnswered(load);
    }, (error) => {
      if (!isCurrent) return;

      setFailure(RequestHelper.readRequestFailure(error));
      setAnswered(load);
    });

    return () => {
      isCurrent = false;
    };
  }, [status, attempt]);

  const isAnswered = answered?.status === status && answered?.attempt === attempt;

  return {
    counts: queue.counts,
    items: queue.items,
    hasLoaded: answered !== null,
    isLoading: !isAnswered,
    failure,
    reload: () => setAttempt(currentAttempt => currentAttempt + 1)
  };
};

export default useReviewQueue;
