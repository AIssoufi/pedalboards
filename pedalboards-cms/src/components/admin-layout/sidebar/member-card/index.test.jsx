// Utils
import { render } from '../../../../test-utils';

// Components
import MemberCard from '.';

const LEA = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa Martin', role: 'owner'
};

const readCard = container => container.querySelector('.member-card');

const readAvatar = container => container.querySelector('.member-card-avatar');

const SITE_URL = 'https://pedalboards.issoufi.fr';

describe('MemberCard', () => {
  it.each([
    ['the owner', 'owner', 'Léa Martin, Owner: account settings'],
    ['an author', 'author', 'Léa Martin, Plugin author: account settings'],
    ['a member', 'member', 'Léa Martin, Member: account settings']
  ])('opens the account settings of the site for %s', (description, role, label) => {
    const { container } = render(<MemberCard member={{ ...LEA, role }} siteUrl={SITE_URL} />);

    const card = readCard(container);
    expect(card.tagName).toBe('A');
    expect(card.getAttribute('href')).toBe('https://pedalboards.issoufi.fr/me/settings');
    expect(card.getAttribute('aria-label')).toBe(label);
  });

  it('opens the settings of the local site from the local admin', () => {
    const { container } = render(<MemberCard member={LEA} siteUrl="http://localhost:3001" />);

    expect(readCard(container).getAttribute('href')).toBe('http://localhost:3001/me/settings');
  });

  it.each([['no address of the site', undefined], ['an address that is not one', 'not a url']])('stays a plain card with %s', (description, siteUrl) => {
    const { container } = render(<MemberCard member={LEA} siteUrl={siteUrl} />);

    expect(readCard(container).tagName).toBe('DIV');
    expect(container.querySelector('a')).toBeNull();
  });

  it('names the default card as a link without a member', () => {
    const { container } = render(<MemberCard siteUrl={SITE_URL} />);

    expect(readCard(container).getAttribute('aria-label')).toBe('Signed in: account settings');
  });

  it('shows the initials, the name and the role of the member', () => {
    const { container } = render(<MemberCard member={LEA} />);

    expect(readAvatar(container).textContent).toBe('LM');
    expect(readAvatar(container).getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.member-card-name').getAttribute('title')).toBe('Léa Martin');
    expect(readCard(container).textContent).toBe('LMLéa MartinOwner');
  });

  it('shows the email of a member who has no display name yet', () => {
    const { container } = render(<MemberCard member={{ ...LEA, name: '', role: 'author' }} />);

    expect(readCard(container).textContent).toBe('Llea@example.comPlugin author');
  });

  it.each([
    ['without a member', undefined],
    ['with an empty member', {}]
  ])('shows a person icon and a default name %s', (title, member) => {
    const { container } = render(<MemberCard member={member} />);

    expect(readAvatar(container).querySelector('.line-icon')).not.toBeNull();
    expect(readCard(container).textContent).toBe('Signed in');
    expect(container.querySelector('.member-card-role')).toBeNull();
  });
});
