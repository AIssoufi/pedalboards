// Style
import './style.scss';

/**
 * Props of {@link InfoBox}.
 *
 * @typedef {Object} InfoBoxProps
 * @property {string} term - Name of the fact, above its value.
 * @property {import('react').ReactNode} children - Value of the fact.
 * @property {string} [valueClassName] - Class added to the value, to style it.
 */

/**
 * Box of one fact about a plugin, to render in a `<dl>`: its name, then its value.
 *
 * @param {InfoBoxProps} props
 */
const InfoBox = ({ term, children, valueClassName }) => (
  <div className="info-box">
    <dt>{term}</dt>
    <dd className={valueClassName}>{children}</dd>
  </div>
);

export default InfoBox;
