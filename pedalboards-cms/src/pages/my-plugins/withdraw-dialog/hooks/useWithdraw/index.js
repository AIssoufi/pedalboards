// Dependencies
import { useState } from 'react';

// Services
import { SubmissionService } from '../../../../../services';

// Helpers
import { RequestHelper } from '../../../../../helpers';

/**
 * Withdraws a proposal, or deletes a rejected one, through the API, once at a time.
 *
 * @param {Object} [params]
 * @param {import('../../utils').Withdrawal} [params.withdrawal] - Proposal.
 * @param {(withdrawal: Object) => void} [params.onWithdrawn] - Called with it once the API
 *   deleted it.
 * @returns {{ isWithdrawing: boolean, errorMessage: string, withdraw: () => void }} Whether the
 *   request runs, why the last one failed, and the function that sends it.
 */
const useWithdraw = ({ withdrawal, onWithdrawn } = {}) => {
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const withdraw = () => {
    if (isWithdrawing) return;

    setIsWithdrawing(true);
    setErrorMessage('');
    SubmissionService.withdraw(withdrawal?.id).then(() => {
      setIsWithdrawing(false);
      if (typeof onWithdrawn === 'function') onWithdrawn(withdrawal);
    }, (error) => {
      setIsWithdrawing(false);
      setErrorMessage(RequestHelper.readErrorMessage(error));
    });
  };

  return { isWithdrawing, errorMessage, withdraw };
};

export default useWithdraw;
