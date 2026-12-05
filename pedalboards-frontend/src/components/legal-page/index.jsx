// Constants
import { EYEBROW_TEXT, TABLE_OF_CONTENTS_LABEL } from './constants';

// Utils
import { buildPageTitle } from '../../utils/page-title';
import { keepShownSections, toHeadingId } from './utils';

// Style
import './style.scss';

/**
 * A section of a legal page.
 *
 * @typedef {Object} LegalSection
 * @property {string} id - Anchor of the section, which the list of the sections links to.
 * @property {string} title - Heading of the section.
 * @property {import('react').ReactNode} [content] - Paragraphs of the section.
 */

/**
 * Props of {@link LegalPage}.
 *
 * @typedef {Object} LegalPageProps
 * @property {string} [title] - Title of the page, and of the tab.
 * @property {import('react').ReactNode} [lede] - Sentence under the title.
 * @property {LegalSection[]} [sections] - Sections of the page, in their order; those without an
 *   anchor or a title are left out.
 */

/**
 * Layout of the legal pages: the title, a sentence under it, the list of the sections, which
 * links to each of them, and the sections. The heading takes the focus after a change of route.
 *
 * @param {LegalPageProps} props
 */
const LegalPage = ({ title = '', lede = null, sections = [] }) => {
  const shownSections = keepShownSections(sections);

  return (
    <div className="legal-page">
      <title>{buildPageTitle(title)}</title>
      <div className="legal-page-head">
        <p className="legal-page-eyebrow">{EYEBROW_TEXT}</p>
        <h1 tabIndex={-1}>{title}</h1>
        {lede && <p className="legal-page-lede">{lede}</p>}
      </div>
      <div className="legal-page-body">
        <nav className="legal-page-contents" aria-label={TABLE_OF_CONTENTS_LABEL}>
          <p className="legal-page-contents-title" aria-hidden="true">{TABLE_OF_CONTENTS_LABEL}</p>
          {shownSections.map(({ id, title: sectionTitle }) => (
            <a key={id} className="legal-page-contents-link" href={`#${id}`}>{sectionTitle}</a>
          ))}
        </nav>
        <article className="legal-page-article">
          {shownSections.map(({ id, title: sectionTitle, content }) => (
            <section key={id} id={id} className="legal-page-section" aria-labelledby={toHeadingId(id)}>
              <h2 id={toHeadingId(id)}>{sectionTitle}</h2>
              {content}
            </section>
          ))}
        </article>
      </div>
    </div>
  );
};

export default LegalPage;
