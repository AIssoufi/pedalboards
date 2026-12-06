// Style
import './style.scss';

/**
 * Section that the side list links to.
 *
 * @typedef {Object} NavSection
 * @property {string} id - Id of the section, which the link targets.
 * @property {string} title - Title of the section, the text of the link.
 */

/**
 * Props of {@link SettingsNav}.
 *
 * @typedef {Object} SettingsNavProps
 * @property {string} [label=''] - Name of the list, also shown as its title.
 * @property {ReadonlyArray<NavSection>} [sections=[]] - Sections, in their order.
 * @property {string} [activeId] - Id of the section shown as current.
 */

/**
 * Side list of the sections of the account settings: a link to each, which scrolls to it, the
 * current one marked.
 *
 * @param {SettingsNavProps} props
 */
const SettingsNav = ({ label = '', sections = [], activeId }) => (
  <nav className="settings-nav" aria-label={label || undefined}>
    {label && <p className="settings-nav-title" aria-hidden="true">{label}</p>}
    {sections.map(({ id, title }) => (
      <a
        key={id}
        className="settings-nav-link"
        href={`#${id}`}
        aria-current={id === activeId ? 'true' : undefined}
      >
        {title}
      </a>
    ))}
  </nav>
);

export default SettingsNav;
