// Dependencies
import { Link } from 'react-router';
import GhostPedal from 'pedalboards-frontend/src/components/ghost-pedal';

// Components
import { LineIcon } from '../../../components';

// Constants
import { LINE_ICONS } from '../../../components/line-icon/constants';
import { NOTE_AUTHOR, SITE_LINK_TEXT, STATUS_LABELS } from '../constants';
import { ACTION_ICON_SIZE, CARD_KNOB_COUNT } from './constants';

// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { buildSitePluginUrl } from '../../../utils/site-plugin-url';
import { toCardActionLabel } from './utils';

// Style
import './style.scss';

/**
 * Props of PluginCard.
 *
 * @typedef {Object} PluginCardProps
 * @property {import('../utils').PluginCard | null} [card] - The plugin or the proposal.
 * @property {string} [siteUrl=''] - Address of the site, for the link to a live plugin.
 * @property {(withdrawal: Object) => void} [onWithdraw] - Called with the proposal to withdraw.
 */

/**
 * Card of a plugin of the member, or of one of their proposals: its picture, its name, where it
 * stands and the answer of the owner, then its actions.
 *
 * @param {PluginCardProps} props
 * @returns {import('react').ReactElement | null} The card, or nothing without one.
 */
const PluginCard = ({ card = null, siteUrl = '', onWithdraw }) => {
  if (!card) return null;

  const {
    name, pictureUrl, status, meta, note, sitePluginId, action, withdrawal
  } = card;

  const handleWithdraw = () => {
    if (typeof onWithdraw === 'function') onWithdraw(withdrawal);
  };

  return (
    <li className="plugin-card">
      <div className="plugin-card-picture">
        {isNonBlankText(pictureUrl) ? (
          <img src={pictureUrl} alt="" />
        ) : (
          <GhostPedal className="plugin-card-pedal" knobCount={CARD_KNOB_COUNT} />
        )}
      </div>
      <div className="plugin-card-body">
        <div className="plugin-card-head">
          <h2>{name}</h2>
          <span className="plugin-card-status" data-status={status}>{STATUS_LABELS[status]}</span>
        </div>
        <p className="plugin-card-meta">{meta}</p>
        {isNonBlankText(note) && (
          <p className="plugin-card-note">
            <span className="plugin-card-note-author">{NOTE_AUTHOR}</span>
            {' '}
            {`“${note}”`}
          </p>
        )}
      </div>
      <div className="plugin-card-actions">
        {isNonBlankText(sitePluginId) && (
          <a
            href={buildSitePluginUrl({ siteUrl, id: sitePluginId })}
            target="_blank"
            rel="noopener noreferrer"
            className="btn plugin-card-action"
            aria-label={toCardActionLabel({ text: SITE_LINK_TEXT, name, opensInNewTab: true })}
          >
            <LineIcon path={LINE_ICONS.external} size={ACTION_ICON_SIZE} />
            {SITE_LINK_TEXT}
          </a>
        )}
        {action && (
          <Link
            to={action.to}
            className={`btn plugin-card-action${action.isPrimary ? ' bg-primary' : ''}`}
            aria-label={toCardActionLabel({ text: action.text, name })}
          >
            {action.text}
          </Link>
        )}
        {withdrawal && (
          <button
            type="button"
            className="btn plugin-card-action plugin-card-withdraw"
            aria-label={toCardActionLabel({ text: withdrawal.text, name })}
            onClick={handleWithdraw}
          >
            {withdrawal.text}
          </button>
        )}
      </div>
    </li>
  );
};

export default PluginCard;
