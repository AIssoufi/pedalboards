// Constants
import { STATUS_PARAM } from '../constants';
import { REVIEW_STATUSES } from '../../../utils/review/constants';

/**
 * Gives the address of a tab of the review queue: the queue alone for the pending proposals, its
 * status in the query for the others.
 *
 * @param {Object} params
 * @param {string} params.basePath - Address of the queue, such as `/review`.
 * @param {string} params.status - Status of the tab.
 * @returns {string} The address, such as `/review?status=approved`.
 */
export const toTabPath = ({ basePath, status }) => {
  const isDefaultTab = status === REVIEW_STATUSES.pending;
  if (isDefaultTab) return basePath;

  return `${basePath}?${new URLSearchParams({ [STATUS_PARAM]: String(status) })}`;
};
