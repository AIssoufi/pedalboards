// Constants
import { CONTACT_EMAIL } from '../../constants/owner';

/** Text of the link when its page gives none, such as "Report this board". */
export const DEFAULT_REPORT_TEXT = 'Report';

/**
 * Parts of the email of a report, of a public board or of a plugin: decisions P1 and P10 of the
 * accounts package, `docs/design/accounts/README.md`
 */
export const REPORT_SUBJECT_START = 'Report: ';
export const REPORT_QUESTION = 'Why should it be removed?';

/** Address that receives the reports, the contact address of the site. */
export const REPORT_ADDRESS = CONTACT_EMAIL;

/** Line break of the body of an email, as `mailto:` links write it. */
export const EMAIL_LINE_BREAK = '\r\n';

/** Flag of the link, in 24 by 24: its pole, then its cloth. */
export const FLAG_ICON_PATH = 'M5 21V4M5 4h11l-2 4 2 4H5';

/** Side of the flag, in pixels, and its box. */
export const FLAG_ICON_SIZE = 16;
export const FLAG_ICON_VIEW_BOX = '0 0 24 24';
