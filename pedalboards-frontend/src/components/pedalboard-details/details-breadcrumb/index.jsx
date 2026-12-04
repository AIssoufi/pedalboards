// Dependencies
import { Link } from 'react-router';

// Constants
import { PLUGINS_PATHNAME } from '../../../constants/routes';
import { BREADCRUMB_LABEL, CATALOGUE_TEXT } from './constants';

// Utils
import { buildCatalogueLink, isFacetValue } from '../../../utils/catalogue-query';

// Style
import './style.scss';

/**
 * Props of {@link DetailsBreadcrumb}.
 *
 * @typedef {Object} DetailsBreadcrumbProps
 * @property {string} [category] - First category of the plugin, linking to the plugins of that
 *   category. Left out when it is not a facet value.
 * @property {string} [title=''] - Title of the plugin, the current page.
 */

/**
 * Trail from the catalogue to the plugin page: the catalogue, the first category of the plugin,
 * then the plugin itself as the current page. The slashes between them are only drawn.
 *
 * @param {DetailsBreadcrumbProps} props
 */
const DetailsBreadcrumb = ({ category, title = '' }) => (
  <nav className="details-breadcrumb" aria-label={BREADCRUMB_LABEL}>
    <ol>
      <li><Link to={PLUGINS_PATHNAME}>{CATALOGUE_TEXT}</Link></li>
      {isFacetValue(category) && (
        <li>
          <span className="details-breadcrumb-separator" aria-hidden="true">/</span>
          <Link to={buildCatalogueLink({ category })}>{category}</Link>
        </li>
      )}
      <li>
        <span className="details-breadcrumb-separator" aria-hidden="true">/</span>
        <span className="details-breadcrumb-current" aria-current="page">{title}</span>
      </li>
    </ol>
  </nav>
);

export default DetailsBreadcrumb;
