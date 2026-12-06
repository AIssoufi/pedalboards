// Dependencies
import { useId } from 'react';

// Style
import './style.scss';

/**
 * Props of {@link SettingsSection}.
 *
 * @typedef {Object} SettingsSectionProps
 * @property {string} [id] - Id of the section, which the side list links to.
 * @property {string} [title=''] - Its heading.
 * @property {string} [description=''] - What it holds, under its heading; none when empty.
 * @property {import('react').ReactNode} [children] - Its content.
 */

/**
 * Card of a section of the account settings, named by its heading.
 *
 * @param {SettingsSectionProps} props
 */
const SettingsSection = ({
  id, title = '', description = '', children
}) => {
  const headingId = useId();

  return (
    <section id={id} className="settings-section" aria-labelledby={headingId}>
      <h2 id={headingId} className="settings-section-title">{title}</h2>
      {description && <p className="settings-section-description">{description}</p>}
      {children}
    </section>
  );
};

export default SettingsSection;
