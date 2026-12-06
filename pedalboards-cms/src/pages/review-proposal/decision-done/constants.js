// Constants
import { DECISIONS } from '../decision-form/constants';

// Utils
import { toSentenceStart } from '../../../utils/text';

/**
 * Title and text of the card once the API saved a decision, for the first name of the author, who
 * gets the decision by email
 */
export const DONE_TEXTS = Object.freeze({
  [DECISIONS.approve]: {
    title: 'Published',
    text: firstName => `It is live on the site. ${toSentenceStart(firstName)} gets an email.`
  },
  [DECISIONS.askChanges]: {
    title: 'Request sent',
    text: firstName => `${firstName} gets your note by email, and the proposal moves to Changes requested.`
  },
  [DECISIONS.reject]: {
    title: 'Proposal rejected',
    text: firstName => `${firstName} gets your reason by email. The site does not change.`
  }
});

/** Text of the link to the next proposal waiting */
export const NEXT_TEXT = 'Next in the queue';

/** Text of the link back to the queue, when no proposal waits */
export const BACK_TEXT = 'Back to the queue';
