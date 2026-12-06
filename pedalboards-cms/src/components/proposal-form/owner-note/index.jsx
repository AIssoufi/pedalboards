// Utils
import { isNonBlankText } from 'pedalboards-frontend/src/utils/text';
import { formatRelativeDay } from '../../../utils/relative-day';

// Style
import './style.scss';

/**
 * Props of OwnerNote.
 *
 * @typedef {Object} OwnerNoteProps
 * @property {string} [note=''] - What the owner asked to change.
 * @property {string | null} [decidedAt] - When the owner answered, as an ISO text.
 */

/**
 * Banner above a proposal that the owner sent back: when they asked for changes, and what to
 * change. It names the owner by their role, whoever holds it.
 *
 * @param {OwnerNoteProps} props
 * @returns {import('react').ReactElement | null} The banner, or nothing without a note.
 */
const OwnerNote = ({ note = '', decidedAt = null }) => {
  if (!isNonBlankText(note)) return null;

  const when = formatRelativeDay({ date: decidedAt });

  return (
    <div className="owner-note" role="note">
      <p className="owner-note-title">
        {when ? `Changes requested by the owner, ${when}` : 'Changes requested by the owner'}
      </p>
      <p className="owner-note-text">{`“${note.trim()}”`}</p>
    </div>
  );
};

export default OwnerNote;
