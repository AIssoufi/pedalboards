// Components
import SystemList from '../../system-list';
import InfoBox from '../info-box';

// Constants
import { PRICE_TEXTS, SYSTEMS_TERM, UNKNOWN_TEXT } from '../../../constants/plugin-facts';
import { LICENCE_TERM, PRICE_TERM } from './constants';

// Utils
import { toSystemRows } from '../../../utils/plugin-systems';
import { isNonBlankText } from '../../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link PluginFacts}.
 *
 * @typedef {Object} PluginFactsProps
 * @property {{ linux?: Array<string>, windows?: Array<string>, macos?: Array<string> } | null} [systems] -
 *   Formats offered on each system that the plugin runs on.
 * @property {'free' | 'paid' | null} [price] - Whether the plugin is free.
 * @property {string | null} [licence] - Name of the licence, shown as it is.
 */

/**
 * What the author of a plugin publishes about it, as a description list: the systems that it runs
 * on with the formats offered on each, whether it is free, and its licence. A fact that is missing,
 * or that the page does not know, reads "Unknown".
 *
 * @param {PluginFactsProps} props
 */
const PluginFacts = ({ systems, price, licence }) => {
  const systemRows = toSystemRows(systems);
  const unknown = <span className="plugin-facts-unknown">{UNKNOWN_TEXT}</span>;

  return (
    <dl className="plugin-facts">
      <InfoBox term={SYSTEMS_TERM}>
        {systemRows.length === 0 ? unknown : <SystemList rows={systemRows} />}
      </InfoBox>
      <InfoBox term={PRICE_TERM}>{PRICE_TEXTS.get(price) ?? unknown}</InfoBox>
      <InfoBox term={LICENCE_TERM}>{isNonBlankText(licence) ? licence.trim() : unknown}</InfoBox>
    </dl>
  );
};

export default PluginFacts;
