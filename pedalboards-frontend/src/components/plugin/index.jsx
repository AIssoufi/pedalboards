// Dependencies
import { Link } from 'react-router';

// Components
import BoardButton from '../board-button';
import CompareCheckbox from './compare-checkbox';
import FavouriteButton from './favourite-button';

// Constants
import { CATEGORIES_LABEL } from './constants';

// Utils
import { buildPedalPicture } from './utils';
import { toImageDimension } from '../../utils/image-dimension';
import { buildPluginPathname } from '../../utils/plugin-pathname';
import { isNonBlankText } from '../../utils/text';
import { toPluginCategories } from '../../utils/plugin-categories';
import { getPluginTitle } from '../../utils/plugin-title';

// Style
import './style.scss';

/**
 * Props of {@link Plugin}.
 *
 * @typedef {Object} PluginProps
 * @property {string} [_id=''] - Identifier of the plugin, ending the link to its page. No link
 *   when blank.
 * @property {{ avatarUrl?: string, name?: string }} [author] - Author of the plugin, not shown on
 *   the card.
 * @property {string} [brand=''] - Brand, under the title. Hidden when blank.
 * @property {Array<string>} [categories=[]] - Categories, shown as tags. Blank ones are left out.
 * @property {number} [imageHeight] - Height of the screenshot in pixels, see `imageWidth`.
 * @property {number} [imageWidth] - Width of the screenshot in pixels, declared on the image so
 *   that the card keeps its place while it loads. Ignored unless a whole number above 0.
 * @property {boolean} [isScreenshotLazy=false] - Loads the screenshot only once the card nears the
 *   viewport, for the cards below the first row.
 * @property {string} [label=''] - Label, the title of the card. The name stands in when it is blank.
 * @property {string} [name=''] - Name, the title of the card when the label is blank. A generic
 *   title stands in when both are.
 * @property {string} [screenshotUrl=''] - URL of the screenshot of the pedal.
 * @property {Array<import('./utils').ScreenshotCopy>} [screenshotCopies=[]] - Resized copies of the
 *   screenshot, among which the browser loads the one that the density of the screen needs, in
 *   place of the full screenshot. The invalid ones are left out, and the screenshot shows without
 *   any.
 * @property {string} [thumbnailUrl=''] - URL of a smaller picture of the pedal, shown when the
 *   screenshot is missing. No picture when both are.
 * @property {boolean} [isFavourite=false] - Whether the plugin is a favourite.
 * @property {(id: string) => void} [onFavouriteToggle] - Called with the id of the plugin when its
 *   heart is clicked. No heart without it.
 * @property {boolean} [isCompared=false] - Whether the plugin is in the compare selection.
 * @property {(item: { id: string, label: string }) => void} [onCompareToggle] - Called with the id
 *   and the title of the plugin when its "Compare" checkbox changes. No checkbox without it.
 * @property {boolean} [isOnBoard=false] - Whether the plugin is on the pedalboard of the visitor.
 * @property {(id: string) => void} [onBoardToggle] - Called with the id of the plugin when its
 *   "Add to board" button is clicked. No button without it.
 */

/**
 * Card of a plugin in the grid: the pedal on a stage, then its title, its brand and its categories
 * as tags. The title links to the page of the plugin, and its link covers the whole card, so that
 * a click anywhere opens the page while the keyboard meets one link per card. Beside the title, a
 * heart keeps the plugin among the favourites, and at the foot of the card "Add to board" puts it on
 * the pedalboard while a "Compare" checkbox adds it to the compare selection; all sit above the
 * link. A card without an id shows its title
 * without a link nor controls, and a missing brand, category or picture shows nothing in its
 * place.
 *
 * @param {PluginProps} props - Props of the component.
 */
const Plugin = ({
  _id = '',
  label = '',
  name = '',
  brand = '',
  categories = [],
  screenshotUrl = '',
  screenshotCopies = [],
  thumbnailUrl = '',
  imageWidth,
  imageHeight,
  isScreenshotLazy = false,
  isFavourite = false,
  onFavouriteToggle,
  isCompared = false,
  onCompareToggle,
  isOnBoard = false,
  onBoardToggle
}) => {
  const title = getPluginTitle({ label, name });
  const categoryList = toPluginCategories(categories);
  // A blank id names no plugin page, so the card links nowhere and keeps no favourite
  const hasDetailsLink = isNonBlankText(_id);
  const picture = buildPedalPicture({ screenshotUrl, thumbnailUrl, screenshotCopies, imageWidth, imageHeight });
  const hasFavouriteButton = hasDetailsLink && typeof onFavouriteToggle === 'function';
  const hasCompareCheckbox = hasDetailsLink && typeof onCompareToggle === 'function';
  const hasBoardButton = hasDetailsLink && typeof onBoardToggle === 'function';
  const hasActions = hasBoardButton || hasCompareCheckbox;

  return (
    <article className="plugin-card">
      <div className="plugin-card-stage">
        {/* The title names the card, so the picture of the pedal adds nothing to read */}
        {picture && (
          <img
            src={picture.src}
            srcSet={picture.srcSet}
            sizes={picture.sizes}
            alt=""
            width={toImageDimension(imageWidth)}
            height={toImageDimension(imageHeight)}
            loading={isScreenshotLazy ? 'lazy' : undefined}
          />
        )}
      </div>
      <div className="plugin-card-body">
        <div className="plugin-card-heading">
          <div className="plugin-card-names">
            <h2 className="plugin-card-title">
              {hasDetailsLink
                ? <Link className="plugin-card-link" to={buildPluginPathname(_id)}>{title}</Link>
                : title}
            </h2>
            {isNonBlankText(brand) && <p className="plugin-card-brand">{brand}</p>}
          </div>
          {hasFavouriteButton && (
            <FavouriteButton title={title} isFavourite={isFavourite} onToggle={() => onFavouriteToggle(_id)} />
          )}
        </div>
        {categoryList.length > 0 && (
          <ul className="plugin-card-tags" aria-label={CATEGORIES_LABEL}>
            {categoryList.map(category => <li key={category}>{category}</li>)}
          </ul>
        )}
        {hasActions && (
          <div className="plugin-card-actions">
            {hasBoardButton && (
              <BoardButton
                className="plugin-card-board"
                title={title}
                isOnBoard={isOnBoard}
                onToggle={() => onBoardToggle(_id)}
              />
            )}
            {hasCompareCheckbox && (
              <CompareCheckbox
                title={title}
                isChecked={isCompared}
                onToggle={() => onCompareToggle({ id: _id, label: title })}
              />
            )}
          </div>
        )}
      </div>
    </article>
  );
};

export default Plugin;
