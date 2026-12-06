// Constants
import { MY_PLUGINS_PATH, PLUGINS_PATH, REVIEW_QUEUE_PATH } from './constants';

/**
 * Tells whether a value can name a plugin or a proposal in an address.
 *
 * @param {unknown} id - Id.
 * @returns {boolean} Whether it is a text with a character other than a space.
 */
const isUsableId = id => typeof id === 'string' && id.trim() !== '';

/**
 * Gives the address of the form that edits a plugin.
 *
 * @param {unknown} id - Id of the plugin.
 * @returns {string} The address, with the id encoded as one path step, or the list of the plugins
 * for an id that is not a text with a character other than a space.
 * @example
 * toEditPluginPath('mda-overdrive'); // '/plugins/mda-overdrive/edit'
 * toEditPluginPath(''); // '/plugins'
 */
export const toEditPluginPath = id => {
  if (!isUsableId(id)) {
    return PLUGINS_PATH;
  }

  return `${PLUGINS_PATH}/${encodeURIComponent(id)}/edit`;
};

/**
 * Gives the address of the form that proposes changes to a plugin of the member.
 *
 * @param {unknown} id - Id of the plugin.
 * @returns {string} The address, with the id encoded as one path step, or the author space for an
 * unusable id.
 * @example
 * toProposeChangesPath('lm-bitcrusher'); // '/my-plugins/lm-bitcrusher/changes'
 */
export const toProposeChangesPath = id => {
  if (!isUsableId(id)) {
    return MY_PLUGINS_PATH;
  }

  return `${MY_PLUGINS_PATH}/${encodeURIComponent(id)}/changes`;
};

/**
 * Gives the address of the form that corrects a proposal and sends it again.
 *
 * @param {unknown} id - Id of the proposal.
 * @returns {string} The address, with the id encoded as one path step, or the author space for an
 * unusable id.
 * @example
 * toEditProposalPath('4b0c'); // '/my-plugins/proposals/4b0c'
 */
export const toEditProposalPath = id => {
  if (!isUsableId(id)) {
    return MY_PLUGINS_PATH;
  }

  return `${MY_PLUGINS_PATH}/proposals/${encodeURIComponent(id)}`;
};

/**
 * Gives the address of the review of a proposal.
 *
 * @param {unknown} id - Id of the proposal.
 * @returns {string} The address, with the id encoded as one path step, or the review queue for an
 * unusable id.
 * @example
 * toReviewProposalPath('4b0c'); // '/review/4b0c'
 */
export const toReviewProposalPath = id => {
  if (!isUsableId(id)) {
    return REVIEW_QUEUE_PATH;
  }

  return `${REVIEW_QUEUE_PATH}/${encodeURIComponent(id)}`;
};
