// Dependencies
import { Fragment } from 'react';

// Components
import { GhostPedal } from '../../../../components';

// Constants
import { PREVIEW_PEDAL_COUNT } from '../../constants';

// Utils
import { pickPreviewPicture } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link BoardPreview}.
 *
 * @typedef {Object} BoardPreviewProps
 * @property {Array<{ id: string, isOn: boolean }>} [pedals=[]] - Chain of the pedalboard.
 * @property {Record<string, Object>} [pluginsById={}] - Plugins loaded, by id, whose pictures it
 *   draws.
 */

/**
 * Drawing of the chain of a pedalboard on its card: its first pedals, linked by amber cables, a
 * bypassed one faded, and the count of the others. A pedal whose plugin has no picture, or has not
 * loaded, is drawn in grey, as an empty chain is. Screen readers skip it: the card counts the
 * pedals.
 *
 * @param {BoardPreviewProps} props
 */
const BoardPreview = ({ pedals = [], pluginsById = {} }) => {
  const chain = Array.isArray(pedals) ? pedals : [];
  const shownPedals = chain.slice(0, PREVIEW_PEDAL_COUNT);
  const otherCount = chain.length - shownPedals.length;

  return (
    <div className="board-preview" aria-hidden="true">
      {shownPedals.length === 0 && <GhostPedal className="board-preview-ghost" />}
      {shownPedals.map(({ id, isOn }, index) => {
        const picture = pickPreviewPicture(pluginsById?.[id]);
        return (
          <Fragment key={id}>
            {index > 0 && <span className="board-preview-cable" />}
            <span className={isOn ? 'board-preview-pedal' : 'board-preview-pedal board-preview-bypassed'}>
              {picture
                ? <img className="board-preview-picture" src={picture} alt="" loading="lazy" />
                : <GhostPedal className="board-preview-ghost" />}
            </span>
          </Fragment>
        );
      })}
      {otherCount > 0 && <span className="board-preview-more">{`+${otherCount}`}</span>}
    </div>
  );
};

export default BoardPreview;
