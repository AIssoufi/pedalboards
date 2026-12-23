// Dependencies
import { useState } from 'react';

// Components
import GhostPedal from '../../ghost-pedal';

// Constants
import { GHOST_PEDAL_TONES } from '../../ghost-pedal/constants';
import { BYPASSED_TEXT, EFFECT_ON_TEXT, MAX_DRAWN_KNOB_COUNT } from './constants';

// Utils
import { toImageDimension } from '../../../utils/image-dimension';
import { toScreenshotAlt } from '../../../utils/screenshot-alt';
import { isNonBlankText } from '../../../utils/text';
import { toScreenshotStyle } from '../utils';

// Style
import './style.scss';

/**
 * Props of {@link PluginStage}.
 *
 * @typedef {Object} PluginStageProps
 * @property {string} [screenshotUrl=''] - URL of the screenshot of the pedal. Without one, a pedal
 *   is drawn in its place.
 * @property {string} [title=''] - Title of the plugin, which names the screenshot and the drawn
 *   pedal. Without one, the screenshot has a generic text and the drawn pedal no name.
 * @property {string} [brand=''] - Brand, on the plate of the drawn pedal.
 * @property {number} [knobCount=0] - Number of controls, the knobs of the drawn pedal up to 4.
 * @property {number} [imageWidth] - Width of the screenshot in pixels, which with its height
 *   reserves its box before it loads (see `toScreenshotStyle`).
 * @property {number} [imageHeight] - Height of the screenshot in pixels.
 */

/**
 * Stage of the plugin page: the pedal under a soft light, and a pill that bypasses it. Bypassing
 * only fades the pedal, as nothing plays the plugin, and a new plugin starts on: give it the id of
 * the plugin as its key.
 *
 * @param {PluginStageProps} props
 */
const PluginStage = ({
  screenshotUrl = '', title = '', brand = '', knobCount = 0, imageWidth, imageHeight
}) => {
  const [isBypassed, setIsBypassed] = useState(false);
  const stageClassName = isBypassed ? 'plugin-stage plugin-stage-bypassed' : 'plugin-stage';

  return (
    <div className={stageClassName}>
      <div className="plugin-stage-content">
        {isNonBlankText(screenshotUrl)
          ? (
            <img
              className="plugin-stage-screenshot"
              src={screenshotUrl}
              alt={toScreenshotAlt(title)}
              width={toImageDimension(imageWidth)}
              height={toImageDimension(imageHeight)}
              style={toScreenshotStyle({ imageWidth, imageHeight })}
            />
          )
          : (
            <GhostPedal
              className="plugin-stage-pedal"
              tone={GHOST_PEDAL_TONES.STRONG}
              knobCount={Math.min(knobCount, MAX_DRAWN_KNOB_COUNT)}
              label={isNonBlankText(brand) ? brand : ''}
              name={isNonBlankText(title) ? title : ''}
            />
          )}
        <button className="plugin-stage-bypass" type="button" onClick={() => setIsBypassed(!isBypassed)}>
          <span className="plugin-stage-led" aria-hidden="true" />
          {isBypassed ? BYPASSED_TEXT : EFFECT_ON_TEXT}
        </button>
      </div>
    </div>
  );
};

export default PluginStage;
