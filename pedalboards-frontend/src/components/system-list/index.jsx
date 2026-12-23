// Constants
import { SYSTEM_SEPARATOR } from './constants';

// Style
import './style.scss';

/**
 * Props of {@link SystemList}.
 *
 * @typedef {Object} SystemListProps
 * @property {Array<import('../../utils/plugin-systems').SystemRow>} [rows=[]] - Systems with their
 *   formats, in their order, as `toSystemRows` gives them.
 */

/**
 * Systems that a plugin runs on, one per line, each with the formats offered on it. A system
 * without a known format shows its name alone, and a list without a system shows nothing: what it
 * says then is up to the component that shows it.
 *
 * @param {SystemListProps} props
 */
const SystemList = ({ rows = [] }) => {
  if (rows.length === 0) return null;

  return (
    // Safari takes a list without its bullets for plain text, unless it carries its role
    // eslint-disable-next-line jsx-a11y-x/no-redundant-roles -- see above
    <ul className="system-list" role="list">
      {rows.map(({ name, formats }) => (
        <li key={name}>
          <span className="system-list-name">
            {name}
            {formats !== '' && <span className="visually-hidden">{SYSTEM_SEPARATOR}</span>}
          </span>
          {formats !== '' && <span className="system-list-formats">{formats}</span>}
        </li>
      ))}
    </ul>
  );
};

export default SystemList;
