// Constants
import { OPEN_PROPOSAL_STATUSES, PROPOSAL_KINDS } from '../../components/proposal-form/constants';

/**
 * Finds the plugin of the member whose changes the page proposes, and its open update: a plugin
 * has one open proposal at most, which the member fixes rather than doubling it.
 *
 * @param {Object} params
 * @param {unknown} params.plugins - Plugins credited to the member.
 * @param {unknown} params.submissions - Their proposals that are not approved.
 * @param {unknown} params.id - Id of the plugin, from the address.
 * @returns {{ plugin: Object | null, openUpdateId: string }} The plugin, or null when the member
 *   has no such plugin, and the id of its open update, or an empty text.
 */
export const findChangesTarget = ({ plugins, submissions, id }) => {
  const plugin = (Array.isArray(plugins) ? plugins : []).find(item => item?._id === id) ?? null;
  if (!plugin) return { plugin: null, openUpdateId: '' };

  const openUpdate = (Array.isArray(submissions) ? submissions : []).find(submission => (
    submission?.kind === PROPOSAL_KINDS.update
    && submission.pluginId === id
    && OPEN_PROPOSAL_STATUSES.includes(submission.status)
  ));

  return { plugin, openUpdateId: typeof openUpdate?.id === 'string' ? openUpdate.id : '' };
};
