// Components
import BoardButton from '../../../components/board-button';
import PluginHeading from './plugin-heading';

// Constants
import { UNKNOWN_TEXT } from '../../../constants/plugin-facts';
import {
  ACTION_ROW_LABEL,
  COLUMNS_PROPERTY,
  CORNER_HEADING,
  MOST_CONTROLS_TEXT,
  TABLE_CAPTION,
  TABLE_REGION_LABEL
} from './constants';

// Utils
import { buildCellClassName, buildRows } from './utils';
import { getPluginTitle } from '../../../utils/plugin-title';

// Style
import './style.scss';

// Plugins of a table given none
const NO_PLUGINS = [];
// Ids of a board given none
const NO_IDS = [];

/**
 * Props of {@link CompareTable}.
 *
 * @typedef {Object} CompareTableProps
 * @property {Array<Object>} [plugins=[]] - Plugins of the columns, in their order, as the API
 *   gives them.
 * @property {(id: string) => void} [onRemove] - Called with the id of a plugin by the remove
 *   button of its column.
 * @property {Array<string>} [boardIds=[]] - Ids of the pedals of the board, whose buttons read "On
 *   your board".
 * @property {(id: string) => void} [onBoardToggle] - Called with the id of a plugin by its board
 *   button. No action row without it.
 */

/**
 * Table of the compare page: one column per plugin, headed by its pedal and its title, then a row
 * per field (brand, author, categories, controls, version and identifier). The number of controls
 * of the plugin that has the most shows in amber, which screen readers read as "(most controls)".
 * A last row puts each plugin on the pedalboard, or takes it out.
 * The table sits in a box that scrolls sideways when it is wider than the screen, which the
 * keyboard can reach.
 *
 * @param {CompareTableProps} props
 */
const CompareTable = ({
  plugins = NO_PLUGINS, onRemove, boardIds = NO_IDS, onBoardToggle
}) => {
  const pluginList = Array.isArray(plugins) ? plugins.filter(Boolean) : NO_PLUGINS;
  const rows = buildRows(pluginList);
  const hasActionRow = typeof onBoardToggle === 'function';
  const boardIdList = Array.isArray(boardIds) ? boardIds : NO_IDS;

  return (
    // The box scrolls on a phone, so the keyboard must reach it
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
    <div className="compare-table-box" role="region" aria-label={TABLE_REGION_LABEL} tabIndex={0}>
      <table className="compare-table" style={{ [COLUMNS_PROPERTY]: pluginList.length }}>
        <caption className="visually-hidden">{TABLE_CAPTION}</caption>
        <thead>
          <tr>
            <th scope="col" className="compare-table-corner">{CORNER_HEADING}</th>
            {pluginList.map(plugin => (
              <th key={plugin._id} scope="col" className="compare-table-plugin">
                <PluginHeading plugin={plugin} onRemove={onRemove} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.key}>
              <th scope="row" className="compare-table-row-name">{row.label}</th>
              {row.cells.map(cell => (
                <td key={cell.id} className={buildCellClassName({ rowKey: row.key, isCode: row.isCode, isMost: cell.isMost })}>
                  {cell.text ?? <span className="compare-table-unknown">{UNKNOWN_TEXT}</span>}
                  {cell.isMost && <span className="visually-hidden">{` ${MOST_CONTROLS_TEXT}`}</span>}
                </td>
              ))}
            </tr>
          ))}
          {hasActionRow && (
            <tr>
              <th scope="row" className="compare-table-row-name">{ACTION_ROW_LABEL}</th>
              {pluginList.map(plugin => (
                <td key={plugin._id} className="compare-table-action">
                  <BoardButton
                    title={getPluginTitle(plugin)}
                    isOnBoard={boardIdList.includes(plugin._id)}
                    onToggle={() => onBoardToggle(plugin._id)}
                  />
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default CompareTable;
