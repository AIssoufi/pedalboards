// Dependencies
import { useState } from 'react';
import { Link, useParams } from 'react-router';

// Components
import { ApiUnreachable, RequestError } from '../../components';
import AuthorCard from './author-card';
import ChangeTable from './change-table';
import CheckList from './check-list';
import DecisionDone from './decision-done';
import DecisionForm from './decision-form';
import DecisionSummary from './decision-summary';

// Hooks
import useReviewedProposal from './hooks/useReviewedProposal';

// Constants
import {
  BREADCRUMB_LABEL, FALLBACK_TITLE, LOADING_TEXT, QUEUE_LINK_TEXT, UNREACHABLE_DESCRIPTION
} from './constants';
import { REVIEW_QUEUE_PATH } from '../../utils/admin-paths/constants';

// Utils
import { toAuthorFirstName, toProposalTitle } from '../../utils/review';
import {
  isPending, toEyebrow, toLede, toProposalPictureUrl
} from './utils';

// Style
import './style.scss';

/**
 * Review of one proposal by the owner: what it changes beside the site, its automatic checks, its
 * picture and its author, and the decision. Once the decision is saved, the card tells what it did
 * and leads to the next proposal waiting.
 *
 * @returns {import('react').ReactElement} The page.
 */
const ReviewProposal = () => {
  const { submissionId } = useParams();
  const {
    data, hasLoaded, isLoading, failure, reload
  } = useReviewedProposal({ id: submissionId });
  // The decision saved on this page, kept by the id of its proposal so that the next one starts
  // without it
  const [done, setDone] = useState(null);
  const shownDone = done?.id === submissionId ? done : null;
  const submission = data?.submission ?? null;
  const plugin = data?.plugin ?? null;
  const title = toProposalTitle({ submission, plugin }) || FALLBACK_TITLE;
  const isUnreachable = failure?.isUnreachable === true;

  const handleDecided = ({ decision, nextId }) => {
    setDone({ id: submissionId, decision, nextId });
    reload();
  };

  const renderDecisionCard = () => {
    if (shownDone) {
      return (
        <DecisionDone
          decision={shownDone.decision}
          firstName={toAuthorFirstName(submission?.author)}
          nextId={shownDone.nextId}
        />
      );
    }
    if (isPending(submission)) return <DecisionForm submission={submission} onDecided={handleDecided} onReload={reload} />;

    return <DecisionSummary submission={submission} />;
  };

  return (
    <div className="review-proposal-page">
      <nav className="review-proposal-breadcrumb" aria-label={BREADCRUMB_LABEL}>
        <Link to={REVIEW_QUEUE_PATH}>{QUEUE_LINK_TEXT}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{title}</span>
      </nav>
      <header className="review-proposal-header">
        {submission && <p className="review-proposal-eyebrow">{toEyebrow({ submission })}</p>}
        <h1 tabIndex={-1}>{title}</h1>
        {submission && <p className="review-proposal-lede">{toLede(submission.status)}</p>}
      </header>
      {!hasLoaded && <p className="review-proposal-loading" role="status">{LOADING_TEXT}</p>}
      {isUnreachable ? (
        <ApiUnreachable
          description={UNREACHABLE_DESCRIPTION}
          detail={failure.detail}
          isRetrying={isLoading}
          onRetry={reload}
        />
      ) : (
        <RequestError message={failure?.message ?? ''} />
      )}
      {submission && (
        <div className="review-proposal-layout">
          <div className="review-proposal-main">
            <ChangeTable submission={submission} plugin={plugin} />
            <CheckList checks={data.checks ?? null} kind={submission.kind} />
          </div>
          <div className="review-proposal-side">
            <AuthorCard
              pictureUrl={toProposalPictureUrl({ submission, plugin })}
              pedalName={title}
              author={submission.author ?? null}
            />
            {renderDecisionCard()}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewProposal;
