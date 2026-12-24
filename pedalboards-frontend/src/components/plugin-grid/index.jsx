// Components: imported from its own module, since the `components` barrel imports this grid
import Plugin from '../plugin';
import PluginCardPlaceholder from './plugin-card-placeholder';

// Constants
import { EMPTY_STATE_TEXT, FIRST_ROW_CARD_COUNT } from './constants';

// Utils
import { isNonBlankText } from '../../utils/text';
import { isInIdList, toPlaceholderCount } from './utils';

// Styles
import './style.scss';

// Plugins of a grid given none, so that it shows its empty state
const NO_PLUGINS = [];
// Ids of a grid given none: no heart filled, no checkbox ticked, no pedal on the board
const NO_IDS = [];

/**
 * Props of {@link PluginGrid}.
 *
 * @typedef {Object} PluginGridProps
 * @property {boolean} [isLoading=false] - Shows placeholder cards in place of the plugins while
 *   truthy.
 * @property {Array<import('../plugin').PluginProps>} [plugins=[]] - Plugins to show, one card
 *   each.
 * @property {number} [placeholderCount=10] - Placeholder cards while loading, such as the size of
 *   a page.
 * @property {string} [emptyText='No plugin matches your search!'] - Message in place of the cards
 *   when there is no plugin to show, such as the one of an empty catalogue.
 * @property {Array<string>} [favouriteIds=[]] - Ids of the favourites, whose hearts are filled.
 * @property {(id: string) => void} [onFavouriteToggle] - Called with the id of a plugin whose
 *   heart is clicked. The cards show no heart without it.
 * @property {Array<string>} [comparedIds=[]] - Ids of the plugins of the compare selection, whose
 *   checkboxes are ticked.
 * @property {(item: { id: string, label: string }) => void} [onCompareToggle] - Called with the id
 *   and the title of a plugin whose "Compare" checkbox changes. The cards show no checkbox without
 *   it.
 * @property {Array<string>} [boardIds=[]] - Ids of the pedals of the board, whose buttons read
 *   "On your board".
 * @property {(id: string) => void} [onBoardToggle] - Called with the id of a plugin whose "Add to
 *   board" button is clicked. The cards show no button without it.
 */

/**
 * Grid of the plugin cards, as many columns of at least 230 pixels as fit, or a message when there
 * is no plugin to show. While `isLoading` is truthy, grey cards hold the place of the plugins.
 * Screen readers skip them, so the page that shows the grid announces the waiting in a status
 * region that stays mounted: a region mounted with its text may never be read. The screenshots
 * below the first row load only once they near the viewport.
 *
 * @param {PluginGridProps} props - Props of the component.
 */
const PluginGrid = ({
  plugins = NO_PLUGINS,
  isLoading = false,
  placeholderCount,
  emptyText,
  favouriteIds = NO_IDS,
  onFavouriteToggle,
  comparedIds = NO_IDS,
  onCompareToggle,
  boardIds = NO_IDS,
  onBoardToggle
}) => {
  if (isLoading) {
    const placeholderKeys = Array.from({ length: toPlaceholderCount(placeholderCount) }, (_, index) => index);
    return (
      <ul className="plugin-grid" aria-hidden="true">
        {placeholderKeys.map(key => <li key={key}><PluginCardPlaceholder /></li>)}
      </ul>
    );
  }

  // The plugins come from the API as it answers: anything but a list shows the empty state
  const pluginList = Array.isArray(plugins) ? plugins : NO_PLUGINS;
  if (pluginList.length === 0) {
    return <p className="plugin-grid-empty">{isNonBlankText(emptyText) ? emptyText : EMPTY_STATE_TEXT}</p>;
  }

  const isFavourite = id => isInIdList({ ids: favouriteIds, id });
  const isCompared = id => isInIdList({ ids: comparedIds, id });
  const isOnBoard = id => isInIdList({ ids: boardIds, id });

  return (
    <ul className="plugin-grid">
      {pluginList.map((plugin, index) => (
        <li key={plugin._id}>
          <Plugin
            {...plugin}
            isScreenshotLazy={index >= FIRST_ROW_CARD_COUNT}
            isFavourite={isFavourite(plugin._id)}
            onFavouriteToggle={onFavouriteToggle}
            isCompared={isCompared(plugin._id)}
            onCompareToggle={onCompareToggle}
            isOnBoard={isOnBoard(plugin._id)}
            onBoardToggle={onBoardToggle}
          />
        </li>
      ))}
    </ul>
  );
};

export default PluginGrid;
