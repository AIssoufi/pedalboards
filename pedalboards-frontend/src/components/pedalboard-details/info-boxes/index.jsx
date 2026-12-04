// Constants
import { IDENTIFIER_TERM, PEDALBOARDS_TERM, SOURCE_TERM } from './constants';

// Utils
import { isNonBlankText } from '../../../utils/text';
import { buildSourceText, hasPedalboards } from '../utils';

// Style
import './style.scss';

/**
 * Props of {@link InfoBoxes}.
 *
 * @typedef {Object} InfoBoxesProps
 * @property {string} [uri=''] - LV2 URI of the plugin, an identifier rather than a web page: shown
 *   as plain text. Left out unless it is a text that is not blank.
 * @property {string|null} [sourceUrl=null] - URL of the source of the plugin, a link named by its
 *   site. Left out when missing.
 * @property {number} [pedalboardCount=0] - Number of pedalboards using the plugin. Left out unless
 *   it is a finite number above 0.
 */

/**
 * Boxes of facts about a plugin, as a description list: its identifier, its source and the number
 * of pedalboards using it. Renders nothing when none is known.
 *
 * @param {InfoBoxesProps} props
 */
const InfoBoxes = ({ uri = '', sourceUrl = null, pedalboardCount = 0 }) => {
  const hasUri = isNonBlankText(uri);
  const hasSource = isNonBlankText(sourceUrl);
  const hasCount = hasPedalboards(pedalboardCount);

  if (!hasUri && !hasSource && !hasCount) return null;

  return (
    <dl className="info-boxes">
      {hasUri && (
        <div className="info-box">
          <dt>{IDENTIFIER_TERM}</dt>
          <dd className="info-box-identifier">{uri}</dd>
        </div>
      )}
      {hasSource && (
        <div className="info-box">
          <dt>{SOURCE_TERM}</dt>
          <dd><a href={sourceUrl} rel="noopener noreferrer" target="_blank">{buildSourceText(sourceUrl)}</a></dd>
        </div>
      )}
      {hasCount && (
        <div className="info-box">
          <dt>{PEDALBOARDS_TERM}</dt>
          <dd className="info-box-count">{pedalboardCount}</dd>
        </div>
      )}
    </dl>
  );
};

export default InfoBoxes;
