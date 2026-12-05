// Dependencies
import GhostPedal from 'pedalboards-frontend/src/components/ghost-pedal';

// Components
import LineIcon from '../../line-icon';

// Hooks
import usePictureUrl from './hooks/usePictureUrl';

// Constants
import { GHOST_PEDAL_TONES } from 'pedalboards-frontend/src/components/ghost-pedal/constants';
import { LINE_ICONS } from '../../line-icon/constants';
import { LINK_ICON_SIZE, PREVIEW_TITLE, SITE_LINK } from './constants';

// Utils
import { isNonEmptyText } from '../../../utils/text';
import { toPreviewDetails, toShownName } from '../utils';
import { toKnobCount } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} PreviewCardProps
 * @property {Partial<import('../utils').PluginFormValues>} [values={}] - Values of the form.
 * @property {string} [currentPictureUrl=''] - Picture of the saved plugin, shown until another
 *   is chosen.
 * @property {string} [siteUrl=''] - Address of the page of the plugin on the site; empty for a
 *   new plugin, which has none yet.
 */

/**
 * Card that shows the plugin as the site lists it, as it is typed: the chosen picture, else the
 * saved one, else a drawn pedal with a knob for each control, then its name and its details.
 *
 * @param {PreviewCardProps} props
 * @returns {import('react').ReactElement} The card.
 */
const PreviewCard = ({ values = {}, currentPictureUrl = '', siteUrl = '' }) => {
  const chosenPictureUrl = usePictureUrl(values.picture);
  const pictureUrl = [chosenPictureUrl, currentPictureUrl].find(isNonEmptyText) ?? '';
  const shownName = toShownName(values);
  const brand = typeof values.brand === 'string' ? values.brand.trim() : '';

  return (
    <section className="preview-card" aria-labelledby="preview-card-title">
      <div className="preview-card-header">
        <h2 id="preview-card-title" className="preview-card-title">{PREVIEW_TITLE}</h2>
        {isNonEmptyText(siteUrl) && (
          <a
            href={siteUrl}
            className="preview-card-link"
            target="_blank"
            rel="noreferrer"
            aria-label={SITE_LINK.label}
          >
            <LineIcon path={LINE_ICONS.external} size={LINK_ICON_SIZE} />
            {SITE_LINK.text}
          </a>
        )}
      </div>
      <div className="preview-card-stage">
        {pictureUrl ? (
          <img className="preview-card-picture" src={pictureUrl} alt="" />
        ) : (
          <GhostPedal
            className="preview-card-pedal"
            tone={GHOST_PEDAL_TONES.STRONG}
            label={brand}
            name={shownName}
            knobCount={toKnobCount(values.controlPorts)}
          />
        )}
      </div>
      <div className="preview-card-caption">
        <p className="preview-card-name">{shownName}</p>
        <p className="preview-card-details">{toPreviewDetails(values)}</p>
      </div>
    </section>
  );
};

export default PreviewCard;
