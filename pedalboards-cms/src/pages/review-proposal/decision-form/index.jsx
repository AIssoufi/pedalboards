// Dependencies
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';

// Components
import { RequestError } from '../../../components';

// Hooks
import useDecision from './hooks/useDecision';

// Constants
import {
  CHOICE_INPUT_NAME,
  DECISION_CHOICES,
  DECISION_TITLE,
  DECISIONS,
  MAX_NOTE_LENGTH,
  MEMBERS_LINK_TEXT,
  RELOAD_TEXT,
  SENDING_TEXT,
  SUSPENDED_NOTICE
} from './constants';
import { MEMBERS_PATH } from '../../../utils/admin-paths/constants';
import { ACCOUNT_STATUSES } from '../../../utils/roles/constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toAuthorFirstName } from '../../../utils/review';
import { readDecision, toDecisionTexts } from './utils';

// Style
import './style.scss';

/**
 * Props of DecisionForm.
 *
 * @typedef {Object} DecisionFormProps
 * @property {Object | null} [submission] - The pending proposal, with its id, the date of its
 *   version and its author.
 * @property {(outcome: { decision: string, nextId: string | null }) => void} [onDecided] - Called
 *   once the API saved the decision.
 * @property {() => void} [onReload] - Loads the proposal again, after it changed.
 */

/**
 * Card of the decision of the owner on a pending proposal: approve and publish it, ask for
 * changes, or reject it. Asking for changes and rejecting need a note, which the author reads.
 * The decision names the version reviewed, so that a version sent since is not decided unseen.
 *
 * @param {DecisionFormProps} props
 * @returns {import('react').ReactElement | null} The card, or nothing without a proposal.
 */
const DecisionForm = ({ submission = null, onDecided, onReload }) => {
  const noteId = useId();
  const noteErrorId = useId();
  const noteRef = useRef(null);
  const [decision, setDecision] = useState(DECISIONS.approve);
  const [note, setNote] = useState('');
  const [hasTried, setHasTried] = useState(false);
  const { send, isSending, failure } = useDecision();

  if (!submission) return null;

  const firstName = toAuthorFirstName(submission.author);
  const texts = toDecisionTexts({ decision, firstName });
  const isSuspended = submission.author?.status === ACCOUNT_STATUSES.suspended;
  const isNoteMissing = texts.needsNote && !isNonBlankText(note);
  const showsNoteError = hasTried && isNoteMissing;
  const isRejecting = decision === DECISIONS.reject;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSending) return;
    if (isNoteMissing) {
      setHasTried(true);
      noteRef.current?.focus();
      return;
    }

    const outcome = await send({
      id: submission.id,
      decision,
      note: texts.needsNote ? note.trim() : undefined,
      updatedAt: submission.updatedAt,
      hasImage: submission.hasImage === true
    });
    if (outcome.isDone && typeof onDecided === 'function') onDecided({ decision, nextId: outcome.nextId });
  };

  if (isSuspended) {
    return (
      <section className="decision-form" aria-labelledby="decision-form-title">
        <h2 id="decision-form-title">{DECISION_TITLE}</h2>
        <p className="decision-form-notice">{SUSPENDED_NOTICE(firstName)}</p>
        <Link to={MEMBERS_PATH} className="btn">{MEMBERS_LINK_TEXT}</Link>
      </section>
    );
  }

  return (
    <form className="decision-form" onSubmit={handleSubmit} noValidate>
      <fieldset>
        <legend>{DECISION_TITLE}</legend>
        {DECISION_CHOICES.map(({ value, label }) => (
          <label key={value} className="decision-form-choice">
            <input
              type="radio"
              name={CHOICE_INPUT_NAME}
              value={value}
              checked={decision === value}
              onChange={event => setDecision(readDecision(event.target.value))}
            />
            {label}
          </label>
        ))}
      </fieldset>
      {texts.needsNote && (
        <div className="decision-form-note">
          <label htmlFor={noteId}>{texts.noteLabel}</label>
          <textarea
            id={noteId}
            ref={noteRef}
            value={note}
            placeholder={texts.placeholder}
            maxLength={MAX_NOTE_LENGTH}
            rows={4}
            required
            aria-invalid={showsNoteError}
            aria-describedby={showsNoteError ? noteErrorId : undefined}
            onChange={event => setNote(event.target.value)}
          />
          {showsNoteError && <p id={noteErrorId} className="decision-form-error">{texts.noteError}</p>}
        </div>
      )}
      <RequestError message={failure?.message ?? ''} />
      {failure?.isConflict && typeof onReload === 'function' && (
        <button type="button" className="btn" onClick={onReload}>{RELOAD_TEXT}</button>
      )}
      <button
        type="submit"
        className="btn bg-primary decision-form-submit"
        data-tone={isRejecting ? 'danger' : 'accent'}
        aria-disabled={isSending}
      >
        {isSending ? SENDING_TEXT : texts.submit}
      </button>
    </form>
  );
};

export default DecisionForm;
