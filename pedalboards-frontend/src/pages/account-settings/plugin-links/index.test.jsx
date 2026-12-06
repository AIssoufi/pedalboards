// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import PluginLinks from '.';

const ADMIN_ORIGIN = 'https://admin.pedalboards.issoufi.fr';

// Text and address of each link shown
const readLinks = () => screen.getAllByRole('link').map(link => [link.textContent, link.getAttribute('href')]);

describe('PluginLinks', () => {
  it('links a member to the form that proposes a plugin', () => {
    render(<PluginLinks adminOrigin={ADMIN_ORIGIN} />);

    expect(readLinks()).toEqual([['Propose a plugin', 'https://admin.pedalboards.issoufi.fr/my-plugins/new']]);
  });

  it('also links an author to their plugins in the author space', () => {
    render(<PluginLinks adminOrigin={ADMIN_ORIGIN} isAuthor />);

    expect(readLinks()).toEqual([
      ['Propose a plugin', 'https://admin.pedalboards.issoufi.fr/my-plugins/new'],
      ['My plugins', 'https://admin.pedalboards.issoufi.fr/my-plugins']
    ]);
  });

  it('hides the plus from screen readers', () => {
    render(<PluginLinks adminOrigin={ADMIN_ORIGIN} />);

    expect(screen.getByRole('link', { name: 'Propose a plugin' }).querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  it.each(['yes', 1])('keeps the link to the plugins for a true author, not %j', (isAuthor) => {
    render(<PluginLinks adminOrigin={ADMIN_ORIGIN} isAuthor={isAuthor} />);

    expect(screen.queryByRole('link', { name: 'My plugins' })).toBeNull();
  });

  it.each(['', null, undefined])('shows no link without an address of the admin (%j)', (adminOrigin) => {
    const { container } = render(<PluginLinks adminOrigin={adminOrigin} isAuthor />);

    expect(container.querySelector('.plugin-links')).toBeNull();
  });
});
