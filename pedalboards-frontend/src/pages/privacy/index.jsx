// Dependencies
import { Link } from 'react-router';

// Components
import LegalPage from '../../components/legal-page';
import StorageTable from './storage-table';

// Constants
import { CONTACT_EMAIL, CONTACT_EMAIL_HREF, OWNER_NAME } from '../../constants/owner';
import { ACCOUNT_SETTINGS_PATHNAME } from '../../constants/routes';
import {
  CNIL_LABEL, CNIL_URL, LEDE_TEXT, PAGE_NAME, TURNSTILE_ADDENDUM_LABEL, TURNSTILE_ADDENDUM_URL,
  UPDATED_ON
} from './constants';

// Sentence under the heading, with the date of the last change
const LEDE = (
  <>
    {LEDE_TEXT}
    {' '}
    <time dateTime={UPDATED_ON.dateTime}>{UPDATED_ON.text}</time>
    .
  </>
);

// Link that writes to the owner
const CONTACT_LINK = <a href={CONTACT_EMAIL_HREF}>{CONTACT_EMAIL}</a>;

// Sections of the page, in their order. The durations are those of the API and of its providers:
// decision 0017 and the "Member accounts" part of docs/development.md
const SECTIONS = [
  {
    id: 'who',
    title: 'Who we are',
    content: (
      <p>
        Pedalboards is a personal project run by {OWNER_NAME}. For any question about your data,
        write to {CONTACT_LINK}.
      </p>
    )
  },
  {
    id: 'collect',
    title: 'What we keep',
    content: (
      <>
        <p>
          Without an account, nothing about you is stored on our servers: your pedalboard,
          favourites and theme stay in your browser.
        </p>
        <p>
          With an account: your email address, the display name and picture of the account you sign
          in with (GitHub or Google), the login of each GitHub or Google account you connect (your
          GitHub username or your Google address), your pedalboards, your favourites and the plugins
          you propose, and for each device you sign in on, its IP address and browser. If the owner
          suspends your account or hides one of your public boards, we keep their reason until they
          lift it. Our host keeps technical logs, such as IP addresses, for security.
        </p>
      </>
    )
  },
  {
    id: 'why',
    title: 'Why',
    content: (
      <p>
        To run your account, keep your boards and email you about your proposals and your account
        (the service you ask for), and to protect the site and your account against abuse (our
        legitimate interest). The site measures no audience, shows no advertising and sends no
        newsletter.
      </p>
    )
  },
  {
    id: 'share',
    title: 'Who else sees it',
    content: (
      <>
        <p>
          Your email is never shown to other members. Your display name appears on your public
          pedalboards and on the plugins you propose. Our host Cloudflare stores the data and checks
          that a request for a sign-in link comes from a person; GitHub or Google confirm who you
          are when you sign in with them; Resend sends the emails of your account: the sign-in links,
          the decisions on your proposals, a new role, the suspension of the account and its
          restoration, the hiding of a public board and its return, and the deletion of the account.
          Nobody buys or receives your data for advertising.
        </p>
        <p>
          The check of Cloudflare, Turnstile, runs without showing anything: it reads signals of
          your browser and of your device, under the
          {' '}
          <a href={TURNSTILE_ADDENDUM_URL}>{TURNSTILE_ADDENDUM_LABEL}</a>
          {' '}
          of Cloudflare.
        </p>
        <p>
          These companies are based in the United States, so your data may be processed there, under
          the data protection terms that each of them offers.
        </p>
      </>
    )
  },
  {
    id: 'cookies',
    title: 'Cookies and storage',
    content: (
      <>
        <p>These are needed for the site to work, so they do not need your consent:</p>
        <StorageTable />
      </>
    )
  },
  {
    id: 'keep',
    title: 'How long',
    content: (
      <>
        <p>
          Your account data stays until you delete the account. It is then erased at once, apart
          from the plugins of yours that went live, which stay in the catalogue, credited to a
          former member. A last email confirms the deletion to your address.
        </p>
        <p>
          A session ends 30 days after your last visit, and a sign-in link 15 minutes after it was
          sent. Both are then erased within a day, as are the records that slow down repeated
          sign-in attempts, which hold an IP address.
        </p>
        <p>
          Technical logs are kept 7 days, and our email provider keeps the emails it sends 30 days.
          Erased data can stay 7 more days in the backups of the database.
        </p>
      </>
    )
  },
  {
    id: 'rights',
    title: 'Your rights',
    content: (
      <p>
        You can see, correct, download and delete your data from
        {' '}
        <Link to={ACCOUNT_SETTINGS_PATHNAME}>your account settings</Link>
        , or ask us by email at {CONTACT_LINK}. You can also object to a use of your data, and complain to the
        CNIL (<a href={CNIL_URL}>{CNIL_LABEL}</a>) if you think we do not respect your rights.
      </p>
    )
  }
];

/**
 * Privacy page: what the site keeps about its visitors and members, why, who else sees it, the
 * cookies and the browser storage it sets, how long it keeps each thing, and the rights of each
 * person, with the contact address of the owner.
 */
const Privacy = () => <LegalPage title={PAGE_NAME} lede={LEDE} sections={SECTIONS} />;

export default Privacy;
