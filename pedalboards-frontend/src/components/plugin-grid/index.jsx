// Components: imported from its own module, since the `components` barrel imports this grid
import Plugin from '../plugin';
import PluginCardPlaceholder from './plugin-card-placeholder';

// Constants
import { EMPTY_STATE_TEXT } from '../../constants/search';
import { FIRST_ROW_CARD_COUNT } from './constants';

// Utils
import { toPlaceholderCount } from './utils';

// Styles
import './style.scss';

// Plugins of a grid given none, so that it shows its empty state
const NO_PLUGINS = [];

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
 */

/**
 * Grid of the plugin cards, as many columns of at least 230 pixels as fit, or a message when no
 * plugin matches the search. While `isLoading` is truthy, grey cards hold the place of the plugins.
 * Screen readers skip them, so the page that shows the grid announces the waiting in a status
 * region that stays mounted: a region mounted with its text may never be read. The screenshots
 * below the first row load only once they near the viewport.
 *
 * @param {PluginGridProps} props - Props of the component.
 */
const PluginGrid = ({ plugins = NO_PLUGINS, isLoading = false, placeholderCount }) => {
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
  if (pluginList.length === 0) return <p className="plugin-grid-empty">{EMPTY_STATE_TEXT}</p>;

  return (
    <ul className="plugin-grid">
      {pluginList.map((plugin, index) => (
        <li key={plugin._id}>
          <Plugin {...plugin} isScreenshotLazy={index >= FIRST_ROW_CARD_COUNT} />
        </li>
      ))}
    </ul>
  );
};

export default PluginGrid;
