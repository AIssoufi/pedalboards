// Components
import LegalPage from '../../components/legal-page';

// Constants
import { CONTACT_EMAIL, CONTACT_EMAIL_HREF, OWNER_NAME } from '../../constants/owner';
import { LEDE_TEXT, PAGE_NAME, UPDATED_ON } from './constants';

// Sections of the page, in their order
const SECTIONS = [
  {
    id: 'use',
    title: 'Using Pedalboards',
    content: (
      <p>
        Pedalboards is free. You can browse the plugins and build a pedalboard without an account.
        The plugin data and pictures come from MOD Devices and the authors of each plugin.
      </p>
    )
  },
  {
    id: 'account',
    title: 'Your account',
    content: (
      <p>
        You sign in with GitHub, Google or a link sent by email. Keep access to that account: it is
        how you get back in. You can delete your account at any time from your settings.
      </p>
    )
  },
  {
    id: 'publish',
    title: 'What you publish',
    content: (
      <p>
        A pedalboard is private until you make it public. A public board can be seen and copied by
        anyone with its link, with your display name on it. You can make it private again or delete
        it at any time.
      </p>
    )
  },
  {
    id: 'propose',
    title: 'Proposing plugins',
    content: (
      <p>
        When you propose a plugin or a change, you confirm that the information and the picture are
        accurate and that you may share them, and you allow Pedalboards to show them. Every proposal
        is reviewed before it goes live.
      </p>
    )
  },
  {
    id: 'moderation',
    title: 'Moderation',
    content: (
      <p>
        {OWNER_NAME} may refuse a proposal, hide a public board or suspend an account that breaks
        these terms or the law, and tells the person why.
      </p>
    )
  },
  {
    id: 'warranty',
    title: 'No warranty',
    content: (
      <p>
        Pedalboards is a personal project offered as it is. We do our best to keep it running and
        the data right, without any guarantee.
      </p>
    )
  },
  {
    id: 'changes',
    title: 'Changes and contact',
    content: (
      <p>
        If these terms change, members are told by email before the change applies. Questions:
        {' '}
        <a href={CONTACT_EMAIL_HREF}>{CONTACT_EMAIL}</a>
        . Updated on
        {' '}
        <time dateTime={UPDATED_ON.dateTime}>{UPDATED_ON.text}</time>
        .
      </p>
    )
  }
];

/**
 * Terms of use: using the site, the account, what a member publishes and proposes, the
 * moderation by the owner, the absence of warranty, and how the terms change.
 */
const Terms = () => <LegalPage title={PAGE_NAME} lede={LEDE_TEXT} sections={SECTIONS} />;

export default Terms;
