// Dependencies
import { useId } from 'react';
import { Link } from 'react-router';

// Constants
import { SECTION_TITLE } from './constants';

// Utils
import { buildCatalogueLink, isFacetValue } from '../../../utils/catalogue-query';
import { buildPluginPathname } from '../../../utils/plugin-pathname';
import { getPluginTitle } from '../../../utils/plugin-title';
import { isNonBlankText } from '../../../utils/text';
import { buildRelatedMeta, buildSeeAllText, pickRelatedPicture } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link PairsWellWith}.
 *
 * @typedef {Object} PairsWellWithProps
 * @property {string} [category] - Category that the plugins share with the plugin of the page,
 *   whose catalogue the section links to.
 * @property {Array<Object>} [plugins=[]] - Plugins of the API that pair well, each linking to its
 *   page. Entries without an id are skipped.
 */

/**
 * Section of the plugins that pair well with the plugin of the page: those of its first category,
 * each linking to its page with its picture, its title, its brand and its own category, and a
 * link to the whole category in the catalogue. Hidden without a category or a plugin to show.
 *
 * @param {PairsWellWithProps} props
 */
const PairsWellWith = ({ category, plugins = [] }) => {
  const titleId = useId();
  const pluginList = Array.isArray(plugins) ? plugins.filter(plugin => isNonBlankText(plugin?._id)) : [];

  if (!isFacetValue(category) || pluginList.length === 0) return null;

  return (
    <section className="pairs-well-with" aria-labelledby={titleId}>
      <div className="pairs-well-with-head">
        <h2 id={titleId}>{SECTION_TITLE}</h2>
        <Link className="pairs-well-with-all" to={buildCatalogueLink({ category })}>{buildSeeAllText(category)}</Link>
      </div>
      <ul className="pairs-well-with-list">
        {pluginList.map((plugin) => {
          const pictureUrl = pickRelatedPicture(plugin);
          const meta = buildRelatedMeta({ brand: plugin.brand, categories: plugin.categories, sharedCategory: category });

          return (
            <li key={plugin._id}>
              <Link className="related-plugin" to={buildPluginPathname(plugin._id)}>
                <span className="related-plugin-picture">
                  {/* The title names the link, so the picture adds nothing to read */}
                  {pictureUrl && <img src={pictureUrl} alt="" loading="lazy" />}
                </span>
                <span className="related-plugin-names">
                  <span className="related-plugin-title">{getPluginTitle(plugin)}</span>
                  {' '}
                  {meta && <span className="related-plugin-meta">{meta}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default PairsWellWith;
