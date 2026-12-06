// Constants
import { BY_TEXT } from './constants';

// Utils
import { toInitials } from '../../../utils/initials';
import { isNonBlankText } from '../../../utils/text';
import { toSentenceTail } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link BoardAuthor}.
 *
 * @typedef {Object} BoardAuthorProps
 * @property {string} [name=''] - Display name of the author, blank when they set none.
 * @property {string} [meta=''] - Count of the pedals and date of the last change, such as
 *   "4 pedals, updated 2 days ago".
 */

/**
 * Line under the name of a public pedalboard: the avatar and the name of its author, then its
 * count of pedals and its last change. An author without a display name is not named, and their
 * address is never shown in its place.
 *
 * @param {BoardAuthorProps} props
 */
const BoardAuthor = ({ name = '', meta = '' }) => {
  const hasName = isNonBlankText(name);
  const metaText = typeof meta === 'string' ? meta : '';

  return (
    <div className="board-author">
      {hasName && <span className="board-author-avatar" aria-hidden="true">{toInitials(name)}</span>}
      <p className="board-author-text">
        {hasName
          ? (
            <>
              {`${BY_TEXT} `}
              <strong className="board-author-name">{name.trim()}</strong>
              {metaText && `, ${toSentenceTail(metaText)}`}
            </>
          )
          : metaText}
      </p>
    </div>
  );
};

export default BoardAuthor;
