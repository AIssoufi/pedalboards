// Constants
import { LEGAL_NOTICE_PATHNAME, PRIVACY_PATHNAME, TERMS_PATHNAME } from '../../constants/routes';

/** Start of the credit, before the name of the owner. */
export const CREDIT_TEXT = 'Pedalboards, made by';

/** Name of the navigation of the footer, for assistive technologies. */
export const FOOTER_NAV_LABEL = 'Footer';

/** Pages of the site that the footer links to, in their order. */
export const FOOTER_LINKS = [
  { to: PRIVACY_PATHNAME, label: 'Privacy and cookies' },
  { to: TERMS_PATHNAME, label: 'Terms of use' },
  { to: LEGAL_NOTICE_PATHNAME, label: 'Legal notice' }
];

/** Text of the link to the repository. */
export const SOURCE_LABEL = 'Source on GitHub';

/** Side of the GitHub mark, in pixels. */
export const SOURCE_ICON_SIZE = 16;
