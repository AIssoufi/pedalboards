// Dependencies
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

// Constants
import { BACK_TEXT, DONE_TEXTS, NEXT_TEXT } from './constants';
import { DECISIONS } from '../decision-form/constants';
import { REVIEW_QUEUE_PATH } from '../../../utils/admin-paths/constants';
import { UNNAMED_AUTHOR_FIRST_NAME } from '../../../utils/review/constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toReviewProposalPath } from '../../../utils/admin-paths';
import { toSentenceStart } from '../../../utils/text';

// Style
import './style.scss';

/**
 * Props of DecisionDone.
 *
 * @typedef {Object} DecisionDoneProps
 * @property {string} [decision='approve'] - The decision saved.
 * @property {string} [firstName=''] - First name of the author.
 * @property {string | null} [nextId] - Id of the next proposal waiting.
 */

/**
 * Card shown once the API saved a decision: what it did, and the way to the next proposal waiting,
 * or back to the queue. Its title takes the focus, so that a screen reader tells the outcome.
 *
 * @param {DecisionDoneProps} props
 * @returns {import('react').ReactElement} The card.
 */
const DecisionDone = ({ decision = DECISIONS.approve, firstName = '', nextId = null }) => {
  const titleRef = useRef(null);
  const texts = Object.hasOwn(DONE_TEXTS, decision) ? DONE_TEXTS[decision] : DONE_TEXTS[DECISIONS.approve];
  const hasNext = isNonBlankText(nextId);
  const name = isNonBlankText(firstName) ? firstName.trim() : UNNAMED_AUTHOR_FIRST_NAME;

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <section className="decision-done" data-decision={decision} aria-labelledby="decision-done-title">
      <h2 id="decision-done-title" ref={titleRef} tabIndex={-1}>{texts.title}</h2>
      <p>{toSentenceStart(texts.text(name))}</p>
      <Link
        to={hasNext ? toReviewProposalPath(nextId) : REVIEW_QUEUE_PATH}
        className={`btn${hasNext ? ' bg-primary' : ''}`}
      >
        {hasNext ? NEXT_TEXT : BACK_TEXT}
      </Link>
    </section>
  );
};

export default DecisionDone;
