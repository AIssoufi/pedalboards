// Dependencies
import { useState } from 'react';

// Services
import { SubmissionService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

// Constants
import {
  NO_PROPOSAL_MESSAGE, PLUGIN_ID_FIELD, REFUSED_FIELD_MESSAGE, REFUSED_FIELD_STATUS
} from '../../constants';

// Utils
import { buildPluginFormData } from '../../../plugin-form/utils';

/**
 * Reads the proposal that the API gives back after a send.
 *
 * @param {unknown} response - Answer of the API.
 * @returns {Object | null} The proposal, or null for an answer without one.
 */
const readSentProposal = (response) => {
  const proposal = response?.data;
  const hasId = typeof proposal?.id === 'string' && proposal.id !== '';

  return hasId ? proposal : null;
};

/**
 * Gives the sentence that tells why a send failed. The API answers a refused field with a message for
 * developers, so the member reads a sentence of the form instead.
 *
 * @param {unknown} error - Failure of the request.
 * @returns {string} The sentence.
 */
const toSendErrorMessage = error => (
  error?.status === REFUSED_FIELD_STATUS
    ? REFUSED_FIELD_MESSAGE
    : RequestHelper.readErrorMessage(error)
);

/**
 * Sends the form of a proposal to the API: a new proposal, the changes to a live plugin, or a
 * proposal sent again. A second send waits for the answer of the first.
 *
 * @param {Object} [params]
 * @param {{ id: string } | null} [params.submission] - Proposal sent again, if any.
 * @param {string} [params.fixedPluginId=''] - Id of the live plugin that a new proposal changes.
 * @param {Object} [params.author] - Author of the plugin, whose other keys the form keeps.
 * @param {(proposal: Object) => void} [params.onSent] - Called with the proposal once sent.
 * @returns {{
 *   isSending: boolean,
 *   errorMessage: string,
 *   send: (values: Object) => void,
 *   clearFailure: () => void
 * }} Whether a send runs, why the last one failed, the function that sends the values of the form
 *   and the one that forgets that failure.
 */
const useProposalSend = ({
  submission = null, fixedPluginId = '', author, onSent
} = {}) => {
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const clearFailure = () => setErrorMessage('');

  const fail = (error) => {
    setIsSending(false);
    setErrorMessage(toSendErrorMessage(error));
  };

  const send = (values) => {
    if (isSending) return;

    const formData = buildPluginFormData({ values, author });
    const isResend = typeof submission?.id === 'string' && submission.id !== '';
    if (!isResend && fixedPluginId !== '') formData.append(PLUGIN_ID_FIELD, fixedPluginId);
    const request = isResend
      ? SubmissionService.resend({ id: submission.id, formData })
      : SubmissionService.propose(formData);

    setIsSending(true);
    clearFailure();
    request.then((response) => {
      const proposal = readSentProposal(response);
      if (!proposal) {
        fail(new Error(NO_PROPOSAL_MESSAGE));
        return;
      }

      setIsSending(false);
      if (typeof onSent === 'function') onSent(proposal);
    }, fail);
  };

  return {
    isSending, errorMessage, send, clearFailure
  };
};

export default useProposalSend;
