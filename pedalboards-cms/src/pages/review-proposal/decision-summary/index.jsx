// Components
import { StatusPill } from '../../../components';

// Constants
import { NOTE_AUTHOR, SUMMARY_TITLE } from './constants';
import { REVIEW_STATUS_LABELS, REVIEW_STATUS_TONES } from '../../../utils/review/constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toDecisionLine } from './utils';

// Style
import './style.scss';

/**
 * Props of DecisionSummary.
 *
 * @typedef {Object} DecisionSummaryProps
 * @property {Object | null} [submission] - The answered proposal, with its status, the date of the
 *   decision and the note.
 */

/**
 * Card of the decision already taken on a proposal: its status, when, and the note that the author
 * reads.
 *
 * @param {DecisionSummaryProps} props
 * @returns {import('react').ReactElement | null} The card, or nothing without a proposal.
 */
const DecisionSummary = ({ submission = null }) => {
  if (!submission) return null;

  const status = Object.hasOwn(REVIEW_STATUS_LABELS, submission.status) ? submission.status : null;
  const hasNote = isNonBlankText(submission.note);

  return (
    <section className="decision-summary" aria-labelledby="decision-summary-title">
      <div className="decision-summary-head">
        <h2 id="decision-summary-title">{SUMMARY_TITLE}</h2>
        {status && <StatusPill label={REVIEW_STATUS_LABELS[status]} tone={REVIEW_STATUS_TONES[status]} />}
      </div>
      <p>{toDecisionLine({ submission })}</p>
      {hasNote && (
        <p className="decision-summary-note">
          <span className="decision-summary-note-author">{NOTE_AUTHOR}</span>
          {' '}
          {`“${submission.note.trim()}”`}
        </p>
      )}
    </section>
  );
};

export default DecisionSummary;
