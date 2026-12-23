// Dependencies
import { useId, useState } from 'react';

// Components
import RackItem from './rack-item';

// Hooks
import useRackPlugins from './hooks/useRackPlugins';

// Constants
import {
  FILTER_ICON_HANDLE_PATH,
  FILTER_ICON_LENS,
  FILTER_ICON_SIZE,
  FILTER_ICON_VIEW_BOX,
  FILTER_LABEL,
  RACK_ERROR_TEXT,
  RACK_HEADING,
  RACK_LOADING_TEXT
} from './constants';

// Utils
import { matchesRackFilter } from '../utils';
import { buildMatchStatus, buildNoMatchText } from './utils';

// Style
import './style.scss';

// Rack given no ids of the chain
const NO_IDS = [];

/**
 * Props of {@link BoardRack}.
 *
 * @typedef {Object} BoardRackProps
 * @property {Array<string>} [boardIds=[]] - Ids of the plugins of the chain, whose buttons stay
 *   pressed.
 * @property {(plugin: { id: string, title: string }) => void} [onToggle] - Called with the id and
 *   the title of a plugin to add it at the end of the chain, or to take it out.
 */

/**
 * Rack of the builder: the plugins of the catalogue, which a field filters by title, brand or
 * category, each with a button that adds it to the chain. It loads them when it shows, and says
 * so while they load, when they fail to, and when the filter matches none.
 *
 * @param {BoardRackProps} props
 */
const BoardRack = ({ boardIds = NO_IDS, onToggle }) => {
  const headingId = useId();
  const [filterText, setFilterText] = useState('');
  const { plugins, isLoading, hasFailed } = useRackPlugins();
  const shownPlugins = plugins.filter(plugin => matchesRackFilter({ plugin, text: filterText }));
  const idList = Array.isArray(boardIds) ? boardIds : NO_IDS;

  const renderContent = () => {
    if (hasFailed) return <p className="board-rack-message" role="alert">{RACK_ERROR_TEXT}</p>;
    if (isLoading) return <p className="board-rack-message">{RACK_LOADING_TEXT}</p>;
    if (shownPlugins.length === 0) return <p className="board-rack-message">{buildNoMatchText(filterText)}</p>;

    return (
      <ul className="board-rack-list">
        {shownPlugins.map(plugin => (
          <RackItem key={plugin._id} plugin={plugin} isOnBoard={idList.includes(plugin._id)} onToggle={onToggle} />
        ))}
      </ul>
    );
  };

  return (
    <section className="board-rack" aria-labelledby={headingId}>
      <div className="board-rack-head">
        <h2 id={headingId} className="board-rack-heading">{RACK_HEADING}</h2>
        <label className="board-rack-filter">
          <svg
            width={FILTER_ICON_SIZE}
            height={FILTER_ICON_SIZE}
            viewBox={FILTER_ICON_VIEW_BOX}
            aria-hidden="true"
            focusable="false"
          >
            <circle cx={FILTER_ICON_LENS.cx} cy={FILTER_ICON_LENS.cy} r={FILTER_ICON_LENS.r} />
            <path d={FILTER_ICON_HANDLE_PATH} />
          </svg>
          <span className="visually-hidden">{FILTER_LABEL}</span>
          <input
            type="search"
            className="board-rack-filter-input"
            placeholder={FILTER_LABEL}
            value={filterText}
            onChange={event => setFilterText(event.target.value)}
          />
        </label>
      </div>
      <p className="visually-hidden" role="status">{buildMatchStatus({ text: filterText, count: shownPlugins.length })}</p>
      {renderContent()}
    </section>
  );
};

export default BoardRack;
