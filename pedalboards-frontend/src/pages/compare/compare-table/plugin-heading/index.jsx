// Dependencies
import { Link } from 'react-router';

// Constants
import {
  CROSS_ICON_PATH,
  CROSS_ICON_SIZE,
  CROSS_ICON_VIEW_BOX,
  REMOVE_BUTTON_CLASS,
  REMOVE_LABEL,
  REMOVE_LABEL_END
} from './constants';

// Utils
import { toImageDimension } from '../../../../utils/image-dimension';
import { buildPluginPathname } from '../../../../utils/plugin-pathname';
import { getPluginTitle } from '../../../../utils/plugin-title';
import { isNonBlankText } from '../../../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link PluginHeading}.
 *
 * @typedef {Object} PluginHeadingProps
 * @property {Object} [plugin={}] - Plugin of the column, as the API gives it.
 * @property {(id: string) => void} [onRemove] - Called with the id of the plugin by its remove
 *   button. No button without it.
 */

/**
 * Heading of a column of the compare table: the pedal, the title of the plugin, which links to its
 * page, and a button that removes the column. The title comes first in the order of reading, so
 * that screen readers name the column by it, while the pedal shows above it.
 *
 * @param {PluginHeadingProps} props
 */
const PluginHeading = ({ plugin = {}, onRemove }) => {
  const id = plugin?._id;
  const title = getPluginTitle(plugin);
  const pictureUrl = [plugin?.screenshotUrl, plugin?.thumbnailUrl].find(isNonBlankText);
  const hasRemoveButton = isNonBlankText(id) && typeof onRemove === 'function';

  return (
    <div className="compare-plugin-heading">
      <Link className="compare-plugin-name" to={buildPluginPathname(id)}>{title}</Link>
      {pictureUrl && (
        <img
          className="compare-plugin-picture"
          src={pictureUrl}
          alt=""
          width={toImageDimension(plugin.imageWidth)}
          height={toImageDimension(plugin.imageHeight)}
        />
      )}
      {hasRemoveButton && (
        <button
          type="button"
          className={REMOVE_BUTTON_CLASS}
          aria-label={`${REMOVE_LABEL} ${title} ${REMOVE_LABEL_END}`}
          onClick={() => onRemove(id)}
        >
          <svg
            width={CROSS_ICON_SIZE}
            height={CROSS_ICON_SIZE}
            viewBox={CROSS_ICON_VIEW_BOX}
            aria-hidden="true"
            focusable="false"
          >
            <path d={CROSS_ICON_PATH} />
          </svg>
        </button>
      )}
    </div>
  );
};

export default PluginHeading;
