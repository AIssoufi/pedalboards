// Components
import LineIcon from '../../../../components/line-icon';

// Constants
import {
  NEW_TAB_TEXT, OPEN_PAGE_ICON_SIZE, OPEN_PAGE_TEXT, PAGE_SIDES
} from './constants';
import { LINE_ICONS } from '../../../../components/line-icon/constants';

// Utils
import { getOfficialSite, parseOfficialUrl } from 'pedalboards-frontend/src/utils/official-page';

// Style
import './style.scss';

/**
 * Props of OpenPageLink.
 *
 * @typedef {Object} OpenPageLinkProps
 * @property {string} [address=''] - Official page, as the table shows it.
 * @property {string} [side=PAGE_SIDES.proposed] - Side of the table, one of PAGE_SIDES.
 */

/**
 * Link that opens an official page in a new tab, so that the owner checks it before an answer. Its
 * name says which side of the table it belongs to and the site it leads to. An address that is no
 * web address, such as `javascript:alert(1)`, gets no link.
 *
 * @param {OpenPageLinkProps} props
 * @returns {import('react').ReactElement | null} The link, or null without a web address.
 */
const OpenPageLink = ({ address = '', side = PAGE_SIDES.proposed }) => {
  const page = parseOfficialUrl(address);
  if (page === null) return null;

  return (
    <a
      className="open-page-link"
      href={page.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={[OPEN_PAGE_TEXT, side, getOfficialSite(page), NEW_TAB_TEXT].join(', ')}
    >
      {OPEN_PAGE_TEXT}
      <LineIcon path={LINE_ICONS.external} size={OPEN_PAGE_ICON_SIZE} />
    </a>
  );
};

export default OpenPageLink;
