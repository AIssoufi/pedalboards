// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import RackItem from '.';

const CHORUS = {
  _id: 'cs-chorus-1',
  label: 'CS Chorus 1',
  categories: ['Modulator', 'Chorus'],
  thumbnailUrl: '/chorus-small.png',
  screenshotUrl: '/chorus.png'
};

const renderItem = props => render(<ul><RackItem plugin={CHORUS} {...props} /></ul>);

describe('RackItem', () => {
  it('shows the thumbnail, the name and the first category of the plugin', () => {
    renderItem();

    const item = screen.getByRole('listitem');
    expect(item.querySelector('img').getAttribute('src')).toBe('/chorus-small.png');
    expect(item.querySelector('img').getAttribute('alt')).toBe('');
    expect(item.querySelector('.rack-item-title').textContent).toBe('CS Chorus 1');
    expect(item.querySelector('.rack-item-category').textContent).toBe('Modulator');
  });

  it('falls back on the screenshot, then on a drawn pedal', () => {
    const { rerender } = renderItem({ plugin: { ...CHORUS, thumbnailUrl: ' ' } });

    expect(screen.getByRole('listitem').querySelector('img').getAttribute('src')).toBe('/chorus.png');

    rerender(<ul><RackItem plugin={{ label: 'Wah' }} /></ul>);

    expect(screen.getByRole('listitem').querySelector('img')).toBeNull();
    expect(screen.getByRole('listitem').querySelector('.rack-item-drawn')).not.toBeNull();
    expect(screen.getByRole('listitem').querySelector('.rack-item-category')).toBeNull();
  });

  it('adds the plugin to the chain', () => {
    const onToggle = vi.fn();
    renderItem({ onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Add CS Chorus 1 to the chain', pressed: false }));

    expect(onToggle).toHaveBeenCalledWith({ id: 'cs-chorus-1', title: 'CS Chorus 1' });
  });

  it('marks a plugin that is on the board, whose button takes it out', () => {
    const onToggle = vi.fn();
    renderItem({ isOnBoard: true, onToggle });

    fireEvent.click(screen.getByRole('button', { name: 'Add CS Chorus 1 to the chain', pressed: true }));

    expect(onToggle).toHaveBeenCalledWith({ id: 'cs-chorus-1', title: 'CS Chorus 1' });
  });

  it.each([[undefined], [null]])('renders an unnamed plugin without crashing for %j', (plugin) => {
    render(<ul><RackItem plugin={plugin} /></ul>);

    fireEvent.click(screen.getByRole('button'));

    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('false');
  });
});
