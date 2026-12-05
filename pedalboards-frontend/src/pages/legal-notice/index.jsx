// Dependencies
import { Link } from 'react-router';

// Components
import LegalPage from '../../components/legal-page';

// Constants
import { CONTACT_EMAIL, CONTACT_EMAIL_HREF, OWNER_NAME } from '../../constants/owner';
import { REPOSITORY_URL } from '../../constants/repository';
import { PRIVACY_PATHNAME } from '../../constants/routes';
import { HOST, LEDE_TEXT, PAGE_NAME } from './constants';

// Sections of the page, in their order: the publisher and the host that French law asks a site
// to name, then where the content comes from and where the personal data is explained
const SECTIONS = [
  {
    id: 'publisher',
    title: 'Publisher',
    content: (
      <p>
        Pedalboards is published by {OWNER_NAME}, as a private person and not as a business, who is
        also the director of the publication. Contact:
        {' '}
        <a href={CONTACT_EMAIL_HREF}>{CONTACT_EMAIL}</a>
        .
      </p>
    )
  },
  {
    id: 'host',
    title: 'Host',
    content: (
      <p>
        The site and its data are hosted by {HOST.name}, {HOST.address}, phone
        {' '}
        <a href={HOST.phoneHref}>{HOST.phone}</a>
        .
      </p>
    )
  },
  {
    id: 'content',
    title: 'Content',
    content: (
      <p>
        The plugin data and pictures come from MOD Devices and the authors of each plugin, who keep
        their rights on them. The source code of the site is on
        {' '}
        <a href={REPOSITORY_URL}>GitHub</a>
        .
      </p>
    )
  },
  {
    id: 'data',
    title: 'Your data',
    content: (
      <p>
        What the site keeps about you, and your rights, are on the page
        {' '}
        <Link to={PRIVACY_PATHNAME}>Privacy and cookies</Link>
        .
      </p>
    )
  }
];

/**
 * Legal notice that a French site owes: who publishes it, who hosts it, where its content comes
 * from, and a link to the privacy page. Must be rendered inside a router.
 */
const LegalNotice = () => <LegalPage title={PAGE_NAME} lede={LEDE_TEXT} sections={SECTIONS} />;

export default LegalNotice;
