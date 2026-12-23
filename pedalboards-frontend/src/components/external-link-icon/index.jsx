// Constants
import { EXTERNAL_LINK_PATH, EXTERNAL_LINK_SIZE, EXTERNAL_LINK_VIEW_BOX } from './constants';

// Style
import './style.scss';

/**
 * Icon of a link that leaves the store, in the color of its text. Screen readers skip it: the link
 * that shows it says where it goes.
 */
const ExternalLinkIcon = () => (
  <svg
    className="external-link-icon"
    width={EXTERNAL_LINK_SIZE}
    height={EXTERNAL_LINK_SIZE}
    viewBox={EXTERNAL_LINK_VIEW_BOX}
    aria-hidden="true"
    focusable="false"
  >
    <path d={EXTERNAL_LINK_PATH} />
  </svg>
);

export default ExternalLinkIcon;
