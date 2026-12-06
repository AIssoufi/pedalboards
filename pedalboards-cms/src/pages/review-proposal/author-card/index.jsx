// Dependencies
import GhostPedal from 'pedalboards-frontend/src/components/ghost-pedal';

// Components
import { LineIcon, StatusPill } from '../../../components';

// Constants
import { GHOST_PEDAL_TONES } from 'pedalboards-frontend/src/components/ghost-pedal/constants';
import { CARD_KNOB_COUNT, SUSPENDED_TEXT } from './constants';
import { LINE_ICONS } from '../../../components/line-icon/constants';
import { PILL_TONES } from '../../../components/status-pill/constants';
import { ACCOUNT_STATUSES } from '../../../utils/roles/constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { toInitials } from '../../../utils/initials';
import { toAuthorName } from '../../../utils/review';
import { toAuthorLine } from './utils';

// Style
import './style.scss';

/**
 * Props of AuthorCard.
 *
 * @typedef {Object} AuthorCardProps
 * @property {string} [pictureUrl=''] - Picture of the proposal, or of its plugin on the site.
 * @property {string} [pedalName=''] - Name printed on the drawn pedal, without a picture.
 * @property {Object | null} [author] - Author, as the API gives them.
 */

/**
 * Card beside the proposal: its picture, then who proposed it, their role and how many of their
 * plugins are live, and whether their account is suspended.
 *
 * @param {AuthorCardProps} props
 * @returns {import('react').ReactElement} The card.
 */
const AuthorCard = ({ pictureUrl = '', pedalName = '', author = null }) => {
  const name = toAuthorName(author);
  const initials = toInitials(author?.name);
  const isSuspended = author?.status === ACCOUNT_STATUSES.suspended;

  return (
    <section className="author-card">
      <div className="author-card-picture">
        {isNonBlankText(pictureUrl) ? (
          <img src={pictureUrl} alt="" />
        ) : (
          <GhostPedal
            className="author-card-pedal"
            knobCount={CARD_KNOB_COUNT}
            name={pedalName}
            tone={GHOST_PEDAL_TONES.STRONG}
          />
        )}
      </div>
      <div className="author-card-person">
        <span className="author-card-avatar" aria-hidden="true">
          {initials || <LineIcon path={LINE_ICONS.person} />}
        </span>
        <div>
          <p className="author-card-name">{name}</p>
          <p className="author-card-line">{toAuthorLine(author)}</p>
        </div>
        {isSuspended && <StatusPill label={SUSPENDED_TEXT} tone={PILL_TONES.danger} />}
      </div>
    </section>
  );
};

export default AuthorCard;
