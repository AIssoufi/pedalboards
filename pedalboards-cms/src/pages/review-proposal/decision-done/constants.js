// Constants
import { DECISIONS } from '../decision-form/constants';

/** Title and text of the card once the API saved a decision, for the first name of the author */
export const DONE_TEXTS = Object.freeze({
  [DECISIONS.approve]: {
    title: 'Published',
    text: () => 'It is live on the site.'
  },
  [DECISIONS.askChanges]: {
    title: 'Request sent',
    text: firstName => `${firstName} sees your note on their proposal, which moves to Changes requested.`
  },
  [DECISIONS.reject]: {
    title: 'Proposal rejected',
    text: firstName => `${firstName} sees your reason on their proposal. The site does not change.`
  }
});

/** Text of the link to the next proposal waiting */
export const NEXT_TEXT = 'Next in the queue';

/** Text of the link back to the queue, when no proposal waits */
export const BACK_TEXT = 'Back to the queue';
