// Components
import InfoBox from '../info-box';

// Constants
import { IDENTIFIER_TERM, PEDALBOARDS_TERM } from './constants';

// Utils
import { isNonBlankText } from '../../../utils/text';
import { hasPedalboards } from '../utils';

// Style
import './style.scss';

/**
 * Props of {@link InfoBoxes}.
 *
 * @typedef {Object} InfoBoxesProps
 * @property {string} [uri=''] - LV2 URI of the plugin, an identifier rather than a web page: shown
 *   as plain text. Left out unless it is a text that is not blank.
 * @property {number} [pedalboardCount=0] - Number of pedalboards using the plugin. Left out unless
 *   it is a finite number above 0.
 */

/**
 * Boxes that close the page of a plugin, as a description list: its identifier and the number of
 * pedalboards using it. Renders nothing when none is known.
 *
 * @param {InfoBoxesProps} props
 */
const InfoBoxes = ({ uri = '', pedalboardCount = 0 }) => {
  const hasUri = isNonBlankText(uri);
  const hasCount = hasPedalboards(pedalboardCount);

  if (!hasUri && !hasCount) return null;

  return (
    <dl className="info-boxes">
      {hasUri && <InfoBox term={IDENTIFIER_TERM} valueClassName="info-box-identifier">{uri}</InfoBox>}
      {hasCount && <InfoBox term={PEDALBOARDS_TERM} valueClassName="info-box-count">{pedalboardCount}</InfoBox>}
    </dl>
  );
};

export default InfoBoxes;
