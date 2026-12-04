// Dependencies
import { Link } from 'react-router';

// Constants
import { PLUGINS_PATHNAME } from '../../../constants/routes';
import { CATALOGUE_LINK_TEXT, EMPTY_TEXT, EMPTY_TITLE } from './constants';

// Style
import './style.scss';

/**
 * Empty state of the compare page, when no plugin is selected or none of a shared link exists:
 * says how to fill the table, with a link to the catalogue.
 */
const CompareEmpty = () => (
  <div className="compare-empty">
    <p className="compare-empty-title">{EMPTY_TITLE}</p>
    <p className="compare-empty-text">{EMPTY_TEXT}</p>
    <Link className="compare-empty-link" to={PLUGINS_PATHNAME}>{CATALOGUE_LINK_TEXT}</Link>
  </div>
);

export default CompareEmpty;
