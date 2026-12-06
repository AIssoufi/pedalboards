// Components
import { LineIcon } from '../../../components';

// Constants
import {
  CHECK_ICON_SIZE, CHECKS_TITLE, NO_CHECK_TEXT, STATUS_ICONS
} from './constants';

// Utils
import { toCheckLines } from './utils';

// Style
import './style.scss';

/**
 * Props of CheckList.
 *
 * @typedef {Object} CheckListProps
 * @property {Object[] | null} [checks] - Checks, as the API gives them; null for an answered
 *   proposal.
 * @property {string} [kind] - Kind of the proposal.
 */

/**
 * Card of the automatic checks of a proposal: what each one found, with an icon that tells whether
 * it passed, failed or had nothing to check.
 *
 * @param {CheckListProps} props
 * @returns {import('react').ReactElement} The card.
 */
const CheckList = ({ checks = null, kind }) => {
  const lines = toCheckLines({ checks, kind });

  return (
    <section className="check-list" aria-labelledby="check-list-title">
      <h2 id="check-list-title">{CHECKS_TITLE}</h2>
      {lines.length === 0 ? (
        <p className="check-list-empty">{NO_CHECK_TEXT}</p>
      ) : (
        <ul>
          {lines.map(({ id, status, text }) => (
            <li key={id} className="check-list-line" data-status={status}>
              <LineIcon path={STATUS_ICONS[status]} size={CHECK_ICON_SIZE} />
              {text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default CheckList;
