// Utils
import { render } from '../../../../test-utils';

// Components
import MemberCard from '.';

const LEA = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa Martin', role: 'owner'
};

const readCard = container => container.querySelector('.member-card');

const readAvatar = container => container.querySelector('.member-card-avatar');

describe('MemberCard', () => {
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
