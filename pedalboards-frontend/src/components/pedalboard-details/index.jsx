// Dependencies
import { Link } from 'react-router';

// Components
import ControlsPanel from './controls-panel';
import DetailsActions from './details-actions';
import DetailsBreadcrumb from './details-breadcrumb';
import InfoBoxes from './info-boxes';
import PairsWellWith from './pairs-well-with';
import PedalboardDetailsLoading from '../pedalboard-details-loading';
import PluginFacts from './plugin-facts';
import PluginStage from './plugin-stage';
import ReportLink from '../report-link';

// Constants
import { CATEGORIES_LABEL, REPORT_TEXT, VERSION_PREFIX } from './constants';

// Utils
import { buildCatalogueLink } from '../../utils/catalogue-query';
import { toPluginCategories } from '../../utils/plugin-categories';
import { buildPluginPathname } from '../../utils/plugin-pathname';
import { getPluginOwnTitle, getPluginTitle } from '../../utils/plugin-title';
import { isNonBlankText } from '../../utils/text';
import { splitDescription } from './utils';

// Style
import './style.scss';

/**
 * Control port of a plugin, one control of its panel.
 *
 * @typedef {Object} ControlPort
 * @property {number} [default] - Value of the port when the plugin loads.
 * @property {number} [max] - Highest value of the port.
 * @property {number} [min] - Lowest value of the port.
 * @property {string} [name] - Name of the port.
 */

/**
 * Props of {@link PedalboardDetails}.
 *
 * @typedef {Object} PedalboardDetailsProps
 * @property {boolean} [isLoading=false] - Shows the loader in place of the details while truthy.
 *   The loader is no status: the page of the plugin reads the waiting in its own status region.
 * @property {string} [_id=''] - Identifier of the plugin, from which the stage and the controls
 *   start afresh.
 * @property {{ name?: string }} [author={}] - Author of the plugin, above its title.
 * @property {string} [brand=''] - Brand, on the pedal drawn when the screenshot is missing.
 * @property {Array<string>} [categories=[]] - Categories, each a tag linking to the plugins of that
 *   category; the first one leads the breadcrumb and the plugins that pair well. Blank ones are
 *   skipped.
 * @property {string} [description=''] - Description, shown as plain text paragraphs, without the one
 *   that only names a source.
 * @property {string | null} [officialUrl] - Official page of the plugin, which a sentence says
 *   missing unless it is an http or https address.
 * @property {{ linux?: Array<string>, windows?: Array<string>, macos?: Array<string> } | null} [systems] -
 *   Formats offered on each system that the plugin runs on, said unknown when missing.
 * @property {'free' | 'paid' | null} [price] - Whether the plugin is free, said unknown when missing.
 * @property {string | null} [licence] - Name of the licence, said unknown when missing.
 * @property {string | null} [package] - Name of the download that holds the plugin with others, said
 *   after the site of its official page. Nothing is said without it.
 * @property {Array<ControlPort>} [controlPorts=[]] - Control ports, one control each in the panel,
 *   which is hidden without any.
 * @property {string} [label=''] - Label, which titles the page, ends the breadcrumb and names the
 *   screenshot for screen readers or the drawn pedal.
 * @property {string} [name=''] - Name, which takes the place of a label that is empty or made only
 *   of spaces. Without either, the title is "Unnamed plugin" and the screenshot has a generic text.
 * @property {number} [pedalboardCount=0] - Number of pedalboards using the plugin. Hidden
 *   unless it is a finite number above 0.
 * @property {string} [screenshotUrl=''] - URL of the screenshot. A pedal is drawn without one.
 * @property {number} [imageWidth] - Width of the screenshot in pixels, which with its height
 *   reserves the box of the screenshot before it loads.
 * @property {number} [imageHeight] - Height of the screenshot in pixels, see `imageWidth`.
 * @property {string} [uri=''] - LV2 URI of the plugin, an identifier rather than a web page: shown
 *   as plain text in its box, which is left out unless it is a text that is not blank.
 * @property {string} [version=''] - Version, shown after a 'v'. Hidden when blank.
 * @property {Array<Object>} [relatedPlugins=[]] - Plugins of the first category, which pair well.
 * @property {boolean} [isOnBoard=false] - Whether the plugin is on the pedalboard.
 * @property {() => void} [onBoardToggle] - Called when its board button is clicked. No button
 *   without it.
 * @property {boolean} [isFavourite=false] - Whether the plugin is a favourite.
 * @property {() => void} [onFavouriteToggle] - Called when its favourite button is clicked. No
 *   button without it.
 * @property {boolean} [isCompared=false] - Whether the plugin is in the compare selection.
 * @property {() => void} [onCompareToggle] - Called when its compare button is clicked. No button
 *   without it.
 */

/**
 * Details of a plugin: the breadcrumb, the pedal on its stage beside its author, title, categories,
 * version, description, actions and published facts, then the panel of its controls, the boxes of
 * its identifier and of its pedalboards, the link that reports it to the owner, and the plugins that
 * pair well with it. The official page, the systems, the price and the licence are said when they
 * are missing; any other missing field shows nothing in its place. Shows the loader in their place
 * while `isLoading` is truthy.
 *
 * @param {PedalboardDetailsProps} props - Props of the component.
 */
const PedalboardDetails = ({
  _id = '', author = {}, brand = '', uri = '', pedalboardCount = 0, label = '', name = '',
  screenshotUrl = '', imageWidth, imageHeight, categories = [], controlPorts = [], version = '',
  description = '', officialUrl, systems, price, licence, package: packageName, relatedPlugins = [],
  isOnBoard = false, onBoardToggle, isFavourite = false, onFavouriteToggle, isCompared = false,
  onCompareToggle, isLoading = false
}) => {
  if (isLoading) return <PedalboardDetailsLoading />;

  const { name: authorName = '' } = author || {};
  const categoryList = toPluginCategories(categories);
  const [firstCategory] = categoryList;
  const paragraphs = splitDescription(description);
  const hasVersion = isNonBlankText(version);
  const hasMeta = categoryList.length > 0 || hasVersion;
  const title = getPluginTitle({ label, name });

  return (
    <div className="pedalboard-details">
      <DetailsBreadcrumb category={firstCategory} title={title} />
      <div className="details-main">
        <PluginStage
          key={_id}
          screenshotUrl={screenshotUrl}
          title={getPluginOwnTitle({ label, name })}
          brand={brand}
          knobCount={Array.isArray(controlPorts) ? controlPorts.length : 0}
          imageWidth={imageWidth}
          imageHeight={imageHeight}
        />
        <div className="details-info">
          <div className="details-heading">
            {isNonBlankText(authorName) && <p className="details-author">{authorName}</p>}
            <h1 tabIndex={-1}>{title}</h1>
            {hasMeta && (
              <div className="details-meta">
                {categoryList.length > 0 && (
                  <ul className="details-categories" aria-label={CATEGORIES_LABEL}>
                    {categoryList.map(category => (
                      <li key={category}>
                        <Link className="details-category" to={buildCatalogueLink({ category })}>{category}</Link>
                      </li>
                    ))}
                  </ul>
                )}
                {hasVersion && <span className="details-version">{`${VERSION_PREFIX}${version.trim()}`}</span>}
              </div>
            )}
          </div>
          {paragraphs.length > 0 && (
            <div className="details-description">
              {/* The paragraphs never move, and two of them may hold the same text */}
              {/* eslint-disable-next-line @eslint-react/no-array-index-key -- see above */}
              {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          )}
          <DetailsActions
            officialUrl={officialUrl}
            packageName={packageName}
            isOnBoard={isOnBoard}
            onBoardToggle={onBoardToggle}
            isFavourite={isFavourite}
            onFavouriteToggle={onFavouriteToggle}
            isCompared={isCompared}
            onCompareToggle={onCompareToggle}
          />
          <PluginFacts systems={systems} price={price} licence={licence} />
          <ControlsPanel key={_id} controlPorts={controlPorts} />
          <InfoBoxes uri={uri} pedalboardCount={pedalboardCount} />
          <ReportLink text={REPORT_TEXT} name={title} pathname={buildPluginPathname(_id)} />
        </div>
      </div>
      <PairsWellWith category={firstCategory} plugins={relatedPlugins} />
    </div>
  );
};

export default PedalboardDetails;
