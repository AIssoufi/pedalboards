// Utils
import { render } from '../../../test-utils';

// Components
import AuthorCard from '.';

const LEA = {
  id: 'member-lea', name: 'Léa Martin', role: 'author', status: 'active', pluginCount: 2
};

describe('AuthorCard', () => {
  it('shows the picture and the author, with their role and their live plugins', () => {
    const { container } = render(<AuthorCard pictureUrl="https://cdn/bitcrusher.png" author={LEA} />);

    expect(container.querySelector('img').getAttribute('src')).toBe('https://cdn/bitcrusher.png');
    expect(container.querySelector('img').getAttribute('alt')).toBe('');
    expect(container.querySelector('.author-card-avatar').textContent).toBe('LM');
    expect(container.querySelector('.author-card-avatar').getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.author-card-name').textContent).toBe('Léa Martin');
    expect(container.querySelector('.author-card-line').textContent).toBe('Plugin author, 2 live plugins');
    expect(container.querySelector('.status-pill')).toBeNull();
  });

  it('draws a pedal with the name of the plugin without a picture', () => {
    const { container } = render(<AuthorCard pedalName="TB Fuzz" author={LEA} />);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.author-card-pedal').textContent).toContain('TB Fuzz');
  });

  it('tells that the author is suspended', () => {
    const { container } = render(<AuthorCard author={{ ...LEA, status: 'suspended' }} />);

    expect(container.querySelector('.status-pill').textContent).toBe('Suspended');
  });

  it('shows an author without a name as a member, with an icon for an avatar', () => {
    const { container } = render(<AuthorCard author={null} />);

    expect(container.querySelector('.author-card-name').textContent).toBe('A member');
    expect(container.querySelector('.author-card-avatar .line-icon')).not.toBeNull();
  });
});
