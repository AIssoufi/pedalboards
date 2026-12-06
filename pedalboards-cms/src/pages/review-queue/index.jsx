// Dependencies
import { useSearchParams } from 'react-router';

// Components
import { ApiUnreachable, RequestError } from '../../components';
import QueueRow from './queue-row';
import QueueTabs from './queue-tabs';

// Hooks
import useReviewQueue from './hooks/useReviewQueue';

// Constants
import {
  EMPTY_TEXTS,
  LIST_LABEL,
  LOADING_TEXT,
  PAGE_EYEBROW,
  PAGE_LEDE,
  PAGE_TITLE,
  STATUS_PARAM,
  UNREACHABLE_DESCRIPTION
} from './constants';

// Utils
import { readReviewStatus } from '../../utils/review';
import { toQueueRows, toQueueTabs } from './utils';

// Style
import './style.scss';

/**
 * Review queue of the owner: the proposals of the members by status, each with who sent it, what
 * it holds, the summary of its checks and the link to its review. The tab sits in the address, so
 * the list stays the same after a reload or a return from a review.
 *
 * @returns {import('react').ReactElement} The page.
 */
const ReviewQueue = () => {
  const [searchParams] = useSearchParams();
  const status = readReviewStatus(searchParams.get(STATUS_PARAM));
  const {
    counts, items, hasLoaded, isLoading, failure, reload
  } = useReviewQueue({ status });
  const rows = isLoading ? [] : toQueueRows({ items });
  const isUnreachable = failure?.isUnreachable === true;
  const isEmpty = hasLoaded && !isLoading && failure === null && rows.length === 0;

  return (
    <div className="review-queue-page">
      <header className="review-queue-header">
        <p className="review-queue-eyebrow">{PAGE_EYEBROW}</p>
        <h1 tabIndex={-1}>{PAGE_TITLE}</h1>
        <p className="review-queue-lede">{PAGE_LEDE}</p>
      </header>
      <QueueTabs tabs={toQueueTabs(counts)} currentStatus={status} />
      {isLoading && <p className="review-queue-loading" role="status">{LOADING_TEXT}</p>}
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
      {rows.length > 0 && (
        <ul className="review-queue-list" aria-label={LIST_LABEL}>
          {rows.map(row => <QueueRow key={row.id} row={row} />)}
        </ul>
      )}
      {isEmpty && <p className="review-queue-empty">{EMPTY_TEXTS[status]}</p>}
    </div>
  );
};

export default ReviewQueue;
