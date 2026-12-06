// Constants
import { NEW_TAB_NOTE } from './constants';

/**
 * Names an action of a card for screen readers: its visible text, then the plugin it acts on, as
 * every card repeats the same texts.
 *
 * @param {Object} params
 * @param {string} params.text - Visible text, such as `Propose changes`.
 * @param {string} params.name - Shown name of the plugin.
 * @param {boolean} [params.opensInNewTab=false] - Whether the link opens a new tab.
 * @returns {string} The name, such as `Propose changes, LM Bitcrusher`.
 */
export const toCardActionLabel = ({ text, name, opensInNewTab = false }) => {
  const label = `${text}, ${name}`;

  return opensInNewTab === true ? `${label} ${NEW_TAB_NOTE}` : label;
};
