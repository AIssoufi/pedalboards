// Components
import PluginRow from './plugin-row';

// Constants
import { TABLE_CAPTION, TABLE_COLUMNS } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} PluginTableProps
 * @property {Object[]} [plugins=[]] - Plugins of the page, as the API gives them.
 * @property {string} [siteUrl=''] - Address of the site, which the view links open.
 * @property {(id: string) => void} [onDelete] - Called with the id of the plugin to delete.
 */

/**
 * Table of the plugins of a page: the head of its columns, then a row per plugin. It scrolls
 * sideways on a narrow screen rather than squeezing its columns.
 *
 * @param {PluginTableProps} props - The plugins, the address of the site and the delete callback.
 * @returns {import('react').ReactElement} The table.
 */
const PluginTable = ({ plugins = [], siteUrl = '', onDelete }) => {
  const rows = Array.isArray(plugins) ? plugins : [];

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
          {rows.map((plugin, index) => (
            <PluginRow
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
