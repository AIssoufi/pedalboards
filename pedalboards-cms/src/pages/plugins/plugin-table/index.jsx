// Components
import PluginRow from './plugin-row';
import SkeletonRow from './skeleton-row';

// Constants
import { SKELETON_ROW_KEYS, TABLE_CAPTION, TABLE_COLUMNS } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} PluginTableProps
 * @property {Object[]} [plugins=[]] - Plugins of the page, as the API gives them.
 * @property {string} [siteUrl=''] - Address of the site, which the view links open.
 * @property {boolean} [isLoading=false] - Whether a page loads: without rows to show meanwhile,
 *   skeleton rows hold their place.
 * @property {(plugin: Object) => void} [onDelete] - Called with the plugin to delete.
 */

/**
 * Table of the plugins of a page: the head of its columns, then a row per plugin. It scrolls
 * sideways on a narrow screen rather than squeezing its columns. While the first page, or a page
 * after an error, loads, grey rows hold the place of the plugins.
 *
 * @param {PluginTableProps} props - The plugins, the address of the site, whether a page loads and
 *   the delete callback.
 * @returns {import('react').ReactElement} The table.
 */
const PluginTable = ({
  plugins = [], siteUrl = '', isLoading = false, onDelete
}) => {
  const rows = Array.isArray(plugins) ? plugins : [];
  const showsSkeleton = isLoading === true && rows.length === 0;

  return (
    <div className="plugin-table-scroll">
      <table className="plugin-table">
        <caption className="visually-hidden">{TABLE_CAPTION}</caption>
        <colgroup>
          {TABLE_COLUMNS.map(({ name, className }) => <col key={name} className={className} />)}
        </colgroup>
        <thead>
          <tr>
            {TABLE_COLUMNS.map(({ name }) => <th key={name} scope="col">{name}</th>)}
          </tr>
        </thead>
        <tbody>
          {showsSkeleton && SKELETON_ROW_KEYS.map(key => <SkeletonRow key={key} />)}
          {rows.map((plugin, index) => (
            <PluginRow
              // eslint-disable-next-line @eslint-react/no-array-index-key -- only a row without an id
              key={plugin?._id ?? index}
              plugin={plugin}
              siteUrl={siteUrl}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PluginTable;
