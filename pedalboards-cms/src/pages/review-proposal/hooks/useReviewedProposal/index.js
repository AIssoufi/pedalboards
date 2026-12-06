// Dependencies
import { useEffect, useState } from 'react';

// Services
import { ReviewService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

/**
 * A proposal under review, as the API gives it.
 *
 * @typedef {Object} ReviewedProposalData
 * @property {Object} submission - The proposal, with its author and their live plugins.
 * @property {Object | null} plugin - Its plugin on the site.
 * @property {Object[] | null} checks - Its automatic checks, null once answered.
 * @property {string | null} nextId - Id of the next proposal waiting.
 */

/**
 * Loads a proposal for its review, again when its id changes or on reload.
 *
 * @param {Object} [params]
 * @param {string} [params.id] - Id of the proposal.
 * @returns {{
 *   data: ReviewedProposalData | null,
 *   hasLoaded: boolean,
 *   isLoading: boolean,
 *   failure: { message: string, isUnreachable: boolean, detail: string } | null,
 *   reload: () => void
 * }} The proposal, null until it loads or when it failed, and the state of its load.
 */
const useReviewedProposal = ({ id } = {}) => {
  const [data, setData] = useState(null);
  const [failure, setFailure] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [answered, setAnswered] = useState(null);

  useEffect(() => {
    // False once a later load starts or the page is left: the answer is then ignored
    let isCurrent = true;
    const load = { id, attempt };

    // The service throws at once for an unusable id: the failure tells it, as a refusal of the API
    Promise.resolve().then(() => ReviewService.getProposal(id)).then((answer) => {
      if (!isCurrent) return;

      const loaded = answer?.data;
      const isUsable = typeof loaded?.submission === 'object' && loaded.submission !== null;
      setData(isUsable ? loaded : null);
      setFailure(null);
      setAnswered(load);
    }, (error) => {
      if (!isCurrent) return;

      setData(null);
      setFailure(RequestHelper.readRequestFailure(error));
      setAnswered(load);
    });

    return () => {
      isCurrent = false;
    };
  }, [id, attempt]);

  const isAnswered = answered?.id === id && answered?.attempt === attempt;

  return {
    data: answered?.id === id ? data : null,
    hasLoaded: answered !== null,
    isLoading: !isAnswered,
    failure: answered?.id === id ? failure : null,
    reload: () => setAttempt(currentAttempt => currentAttempt + 1)
  };
};

export default useReviewedProposal;
