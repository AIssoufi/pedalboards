// Constants
import { INSTALL_LIST_ID, INSTALL_LIST_TITLE } from '../../../components/install-list/constants';
import { ARROW_PATH, ARROW_SIZE, ARROW_VIEW_BOX } from './constants';

// Style
import './style.scss';

/**
 * Link of the builder to the list of what to install, which a phone shows last, after the whole
 * rack. Wider screens do not show it: the list is beside the rack there. The page shows it only
 * while the list has lines.
 */
const InstallLink = () => (
  <a className="install-link" href={`#${INSTALL_LIST_ID}`}>
    {INSTALL_LIST_TITLE}
    <svg
      className="install-link-arrow"
      width={ARROW_SIZE}
      height={ARROW_SIZE}
      viewBox={ARROW_VIEW_BOX}
      aria-hidden="true"
      focusable="false"
    >
      <path d={ARROW_PATH} />
    </svg>
  </a>
);

export default InstallLink;
