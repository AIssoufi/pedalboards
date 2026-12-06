// Components
import { ConfirmDialog } from '../../../components';

// Hooks
import useWithdraw from './hooks/useWithdraw';

// Constants
import { CONFIRM_TONES } from '../../../components/confirm-dialog/constants';

// Utils
import { isWithdrawal, toWithdrawTexts } from './utils';

/**
 * Props of WithdrawDialog.
 *
 * @typedef {Object} WithdrawDialogProps
 * @property {import('./utils').Withdrawal | null} [withdrawal] - Proposal to withdraw; the dialog
 *   shows while there is one.
 * @property {() => void} [onKeep] - Called when the member keeps the proposal.
 * @property {(withdrawal: Object) => void} [onWithdrawn] - Called once the API deleted it.
 */

/**
 * Dialog of one proposal, which withdraws it when the member confirms.
 *
 * @param {{ withdrawal: import('./utils').Withdrawal, onKeep?: () => void,
 *   onWithdrawn?: (withdrawal: Object) => void }} props
 * @returns {import('react').ReactElement} The open dialog.
 */
const OpenWithdrawDialog = ({ withdrawal, onKeep, onWithdrawn }) => {
  const { isWithdrawing, errorMessage, withdraw } = useWithdraw({ withdrawal, onWithdrawn });
  const texts = toWithdrawTexts(withdrawal);

  const handleKeep = () => {
    if (typeof onKeep === 'function') onKeep();
  };

  return (
    <ConfirmDialog
      isOpen
      title={texts.title}
      description={texts.description}
      cancelText={texts.keep}
      confirmText={texts.confirm}
      tone={CONFIRM_TONES.DANGER}
      isBusy={isWithdrawing}
      error={errorMessage}
      onCancel={handleKeep}
      onConfirm={withdraw}
    />
  );
};

/**
 * Asks the member to confirm the withdrawal of a proposal in review, or the deletion of a rejected
 * one, then sends it.
 *
 * @param {WithdrawDialogProps} props
 * @returns {import('react').ReactElement | null} The dialog, or nothing without a proposal.
 */
const WithdrawDialog = ({ withdrawal = null, onKeep, onWithdrawn }) => {
  if (!isWithdrawal(withdrawal)) return null;

  // The key gives each proposal a request of its own, without the error of the previous one
  return (
    <OpenWithdrawDialog
      key={withdrawal.id}
      withdrawal={withdrawal}
      onKeep={onKeep}
      onWithdrawn={onWithdrawn}
    />
  );
};

export default WithdrawDialog;
