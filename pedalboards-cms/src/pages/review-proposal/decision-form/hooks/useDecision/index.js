// Dependencies
import { useState } from 'react';

// Services
import { ReviewService } from '../../../../../services';

// Helpers
import { RequestHelper } from '../../../../../helpers';

// Constants
import { CONFLICT_STATUS, DECISIONS } from '../../constants';
import { REVIEW_DECIDED_EVENT } from '../../../../../utils/review/constants';

// Utils
import { makeImageCopies } from '../../../../../utils/image-copies';

/**
 * Makes the copies of the picture that a decision approves: the browser loads the proposed
 * picture and writes its WebP copies, which the API publishes with it (decision 0021). Any other
 * decision, a proposal without a picture or a picture that does not load gets none.
 *
 * @param {import('../../../../../services/review.service').Decision} decision - The decision.
 * @returns {Promise<Array<import('../../../../../utils/image-copies').ImageCopy>>} The copies.
 */
const makeApprovalCopies = async (decision) => {
  const approvesPicture = decision?.decision === DECISIONS.approve && decision?.hasImage === true;
  if (!approvesPicture) return [];

  return makeImageCopies(await ReviewService.getImage(decision.id));
};

/**
 * Outcome of a decision sent.
 *
 * @typedef {Object} DecisionOutcome
 * @property {boolean} isDone - Whether the API saved it.
 * @property {string | null} nextId - Id of the next proposal waiting, once it is saved.
 */

/**
 * Sends the decision of the owner on a proposal, and keeps why it failed: a refusal of a proposal
 * that changed since it loaded is a conflict, which the form offers to load again. A saved
 * decision tells the window, whose count of the proposals waiting then loads again.
 *
 * @returns {{
 *   send: (decision: import('../../../../../services/review.service').Decision) => Promise<DecisionOutcome>,
 *   isSending: boolean,
 *   failure: { message: string, isUnreachable: boolean, detail: string, isConflict: boolean } | null
 * }} The function that sends it, whether it waits for its answer, and why it failed.
 */
const useDecision = () => {
  const [isSending, setIsSending] = useState(false);
  const [failure, setFailure] = useState(null);

  const send = async (decision) => {
    setIsSending(true);
    setFailure(null);
    try {
      const imageCopies = await makeApprovalCopies(decision);
      const answer = await ReviewService.decide({ ...decision, imageCopies });
      const nextId = answer?.data?.nextId;
      window.dispatchEvent(new Event(REVIEW_DECIDED_EVENT));

      return { isDone: true, nextId: typeof nextId === 'string' && nextId !== '' ? nextId : null };
    } catch (error) {
      setFailure({ ...RequestHelper.readRequestFailure(error), isConflict: error?.status === CONFLICT_STATUS });

      return { isDone: false, nextId: null };
    } finally {
      setIsSending(false);
    }
  };

  return { send, isSending, failure };
};

export default useDecision;
