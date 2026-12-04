// Utils
import { buildStatePanelClassName } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link StatePanel}.
 *
 * @typedef {Object} StatePanelProps
 * @property {string} [tone='accent'] - One of STATE_PANEL_TONES: amber for an empty list, red for
 *   a failed request.
 * @property {import('react').ReactNode} [art] - Drawing above the badge, which screen readers skip.
 * @property {string} [badge] - Short line in a pill above the title, such as "0 results".
 * @property {import('react').ReactNode} [title] - Heading of the state.
 * @property {import('react').ReactNode} [text] - One line of help under the heading.
 * @property {string} [role] - Role of the panel, such as `alert` for a failure, which screen
 *   readers announce as soon as it shows.
 * @property {import('react').ReactNode} [children] - Actions, each row stacked under the help.
 */

/**
 * Panel that takes the place of the plugin grid when it has nothing to show: a drawing, a badge,
 * a heading, a line of help and the actions that lead out of the state, centred in a large
 * rounded box with a soft glow at its top.
 *
 * @param {StatePanelProps} props
 */
const StatePanel = ({
  tone, art, badge, title, text, role, children
}) => (
  <div className={buildStatePanelClassName(tone)} role={role}>
    {art && <div className="state-panel-art" aria-hidden="true">{art}</div>}
    {badge && <p className="state-panel-badge">{badge}</p>}
    <h2 className="state-panel-title">{title}</h2>
    {text && <p className="state-panel-text">{text}</p>}
    {children}
  </div>
);

export default StatePanel;
