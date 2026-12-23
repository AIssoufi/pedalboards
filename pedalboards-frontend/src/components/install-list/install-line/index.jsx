// Components
import ExternalLinkIcon from '../../external-link-icon';
import SystemList from '../../system-list';

// Constants
import { OFFICIAL_PAGE_TEXT, PRICE_TEXTS, SYSTEMS_TERM } from '../../../constants/plugin-facts';
import {
  MIN_GROUP_COUNT, MISSING_TEXT, MISSING_TITLE, NO_OFFICIAL_PAGE_TEXT, UNKNOWN_PRICE_TEXT,
  UNKNOWN_SYSTEMS_TEXT
} from './constants';

// Utils
import { buildDownloadText } from '../../../utils/download-text';
import { getOfficialSite, parseOfficialUrl } from '../../../utils/official-page';
import { toSystemRows } from '../../../utils/plugin-systems';
import { getPluginTitle } from '../../../utils/plugin-title';
import { isNonBlankText } from '../../../utils/text';

// Style
import './style.scss';

/**
 * Props of {@link InstallLine}.
 *
 * @typedef {Object} InstallLineProps
 * @property {Object | null} [plugin=null] - Plugin to install, as the API gives it. Without one,
 *   the line says that the pedal is not in the catalogue.
 * @property {string | null} [packageName=null] - Name of the download that holds the plugin with
 *   others.
 * @property {number} [packageCount=1] - Number of plugins of the list in that download: from two
 *   on, a frame puts their lines together, which must follow each other.
 * @property {boolean} [isPackageStart=false] - Whether the line is the first one of its download,
 *   which then names it above the plugin.
 * @property {boolean} [isPackageEnd=false] - Whether the line is the last one of its download.
 */

/**
 * Line of the list of what to install: a plugin with its brand, or the download that holds it, its
 * systems, whether it is free, and the link to its official page, which opens in a new tab. A fact
 * that is missing or not readable is said to be unknown rather than left out.
 *
 * @param {InstallLineProps} props
 */
const InstallLine = ({
  plugin = null, packageName = null, packageCount = 1, isPackageStart = false, isPackageEnd = false
}) => {
  if (plugin === null) {
    return (
      <li className="install-line">
        <div className="install-line-missing">
          <p className="install-line-name">{MISSING_TITLE}</p>
          <p className="install-line-origin">{MISSING_TEXT}</p>
        </div>
      </li>
    );
  }

  const isGrouped = packageName !== null && packageCount >= MIN_GROUP_COUNT;
  const isAloneOfPackage = packageName !== null && !isGrouped;
  const lineClassName = [
    'install-line',
    isGrouped && 'is-grouped',
    isGrouped && isPackageStart && 'is-group-start',
    isGrouped && isPackageEnd && 'is-group-end'
  ].filter(Boolean).join(' ');

  const title = getPluginTitle(plugin);
  const brand = isNonBlankText(plugin.brand) ? plugin.brand.trim() : '';
  const origin = isAloneOfPackage ? buildDownloadText(packageName) : brand;
  const systemRows = toSystemRows(plugin.systems);
  const priceText = PRICE_TEXTS.get(plugin.price);
  const officialPage = parseOfficialUrl(plugin.officialUrl);
  const site = officialPage === null ? '' : getOfficialSite(officialPage);

  return (
    <li className={lineClassName}>
      {isGrouped && isPackageStart && (
        <p className="install-line-package">
          <strong>{packageName}</strong>
          {`: one download for these ${packageCount} plugins`}
        </p>
      )}
      <div className="install-line-plugin">
        <p className="install-line-name">{title}</p>
        {origin !== '' && <p className="install-line-origin">{origin}</p>}
      </div>
      <div className="install-line-systems">
        {systemRows.length === 0 ? <p className="install-line-unknown">{UNKNOWN_SYSTEMS_TEXT}</p> : (
          <>
            <span className="visually-hidden">{SYSTEMS_TERM}</span>
            <SystemList rows={systemRows} />
          </>
        )}
      </div>
      <p className={priceText ? 'install-line-price' : 'install-line-price install-line-unknown'}>
        {priceText ?? UNKNOWN_PRICE_TEXT}
      </p>
      <div className="install-line-page">
        {officialPage === null ? <p className="install-line-unknown">{NO_OFFICIAL_PAGE_TEXT}</p> : (
          <>
            <a
              className="install-line-link"
              href={officialPage.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${OFFICIAL_PAGE_TEXT} of ${title}, ${site}, opens in a new tab`}
            >
              {OFFICIAL_PAGE_TEXT}
              <ExternalLinkIcon />
            </a>
            {/* The name of the link says it already */}
            <span className="install-line-site" aria-hidden="true">{site}</span>
          </>
        )}
      </div>
    </li>
  );
};

export default InstallLine;
