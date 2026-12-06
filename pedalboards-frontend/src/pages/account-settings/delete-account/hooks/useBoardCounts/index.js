// Dependencies
import { useEffect, useState } from 'react';

// Services
import { MemberService } from '../../../../../services';

// Utils
import { countBoards } from '../../utils';

/**
 * Counts the pedalboards of the member while it is enabled, such as while the dialog of the
 * deletion is open, so that it names what goes. A failure leaves the counts unknown, and an answer
 * that comes once it is disabled is ignored.
 *
 * @param {Object} params
 * @param {boolean} params.isEnabled - Whether to count them.
 * @returns {{ total: number, publicCount: number } | null} The counts, null while unknown.
 */
const useBoardCounts = ({ isEnabled }) => {
  const [counts, setCounts] = useState(null);

  useEffect(() => {
    if (!isEnabled) return undefined;

    let isCurrent = true;
    MemberService.listBoards()
      .then((boards) => {
        if (isCurrent) setCounts(countBoards(boards));
      })
      .catch(() => {
        if (isCurrent) setCounts(null);
      });
    return () => {
      isCurrent = false;
    };
  }, [isEnabled]);

  return counts;
};

export default useBoardCounts;
