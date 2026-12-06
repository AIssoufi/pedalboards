// Constants
import { ADMIN_BADGE, BRAND_NAME } from '../sidebar/constants';

// Utils
import { isNonEmptyText } from '../../../utils/text';

// Style
import './style.scss';

/**
 * @typedef {Object} SessionScreenProps
 * @property {string} [title=''] - Heading of the screen; none while the admin checks the session.
 * @property {string} [text=''] - Sentence below the heading.
 * @property {boolean} [isBusy=false] - Whether the admin is still asking who is signed in: the
 *   sentence is then read out as a status.
 * @property {import('react').ReactNode} [children] - Actions, or a message, below the sentence.
 */

/**
 * Screen of the admin in place of its pages, while it asks who is signed in, or for a person who
 * cannot open them: the logo, a heading, a sentence and actions, in the middle of the window.
 *
 * @param {SessionScreenProps} props
 * @returns {import('react').ReactElement} The screen.
 */
const SessionScreen = ({
  title = '', text = '', isBusy = false, children = null
}) => (
  <main className="session-screen" aria-busy={isBusy}>
    <div className="session-screen-card">
      <p className="session-screen-brand">
        <span className="session-screen-led" aria-hidden="true" />
        {BRAND_NAME}
        <span className="session-screen-badge">{ADMIN_BADGE}</span>
      </p>
      {isNonEmptyText(title) && <h1 className="session-screen-title">{title}</h1>}
      {isNonEmptyText(text) && (
        <p className="session-screen-text" role={isBusy ? 'status' : undefined}>{text}</p>
      )}
      {children}
    </div>
  </main>
);

export default SessionScreen;
