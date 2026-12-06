/**
 * Reads the count of the proposals waiting for a decision from the counts of the review queue.
 *
 * @param {unknown} counts - Counts by status, as the API gives them.
 * @returns {number} The count of the pending proposals, 0 for anything else.
 * @example
 * toPendingCount({ pending: 3, approved: 1 }); // 3
 * toPendingCount(null); // 0
 */
export const toPendingCount = (counts) => {
  const pending = counts?.pending;
  const isCount = Number.isInteger(pending) && pending > 0;

  return isCount ? pending : 0;
};
