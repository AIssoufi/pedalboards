// Dependencies
import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../../test-utils';

// Components
import PluginCard from '.';

const WITHDRAWAL = {
  id: 'proposal-1', name: 'LM Tape Echo', isRejected: false, text: 'Withdraw'
};

const CHANGES_CARD = {
  key: 'lm-tape-echo',
  name: 'LM Tape Echo',
  pictureUrl: 'https://example.com/tape-echo.png',
  status: 'changes',
  meta: 'Live since 3 November. Update sent 2 days ago: description.',
  note: 'Please explain what Wow and Flutter do.',
  sitePluginId: 'lm-tape-echo',
  action: { text: 'Fix and send again', to: '/my-plugins/proposals/proposal-1', isPrimary: true },
  withdrawal: WITHDRAWAL
};

const renderCard = props => render(
  <MemoryRouter>
    <ul>
      <PluginCard {...props} />
    </ul>
  </MemoryRouter>
);

describe('PluginCard', () => {
  it('shows the picture, the name, the status, where it stands and the note of the owner', () => {
    const { container } = renderCard({ card: CHANGES_CARD, siteUrl: 'https://pedalboards.example' });

    expect(container.querySelector('.plugin-card-picture img').getAttribute('src')).toBe('https://example.com/tape-echo.png');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('LM Tape Echo');
    expect(container.querySelector('.plugin-card-status').textContent).toBe('Changes requested');
    expect(container.querySelector('.plugin-card-status').dataset.status).toBe('changes');
    expect(container.querySelector('.plugin-card-meta').textContent).toBe(CHANGES_CARD.meta);
    expect(container.querySelector('.plugin-card-note').textContent).toBe('Owner: “Please explain what Wow and Flutter do.”');
  });

  it('names each action after the plugin, and opens the site in a new tab', () => {
    renderCard({ card: CHANGES_CARD, siteUrl: 'https://pedalboards.example' });

    const siteLink = screen.getByRole('link', { name: 'On the site, LM Tape Echo (new tab)' });
    const fixLink = screen.getByRole('link', { name: 'Fix and send again, LM Tape Echo' });

    expect(siteLink.getAttribute('href')).toBe('https://pedalboards.example/plugin/lm-tape-echo');
    expect(siteLink.getAttribute('target')).toBe('_blank');
    expect(siteLink.getAttribute('rel')).toBe('noopener noreferrer');
    expect(fixLink.getAttribute('href')).toBe('/my-plugins/proposals/proposal-1');
    expect(fixLink.className).toContain('bg-primary');
    expect(screen.getByRole('button', { name: 'Withdraw, LM Tape Echo' }).textContent).toBe('Withdraw');
  });

  it('gives the proposal to withdraw on a click', () => {
    const onWithdraw = vi.fn();
    renderCard({ card: CHANGES_CARD, onWithdraw });

    screen.getByRole('button', { name: 'Withdraw, LM Tape Echo' }).click();

    expect(onWithdraw).toHaveBeenCalledWith(WITHDRAWAL);
  });

  it('draws a pedal for a proposal without a picture, with neither a site link nor a note', () => {
    const { container } = renderCard({
      card: {
        ...CHANGES_CARD, pictureUrl: '', sitePluginId: '', note: '', action: null, withdrawal: null
      }
    });

    expect(container.querySelector('.plugin-card-picture img')).toBeNull();
    expect(container.querySelector('.plugin-card-pedal')).not.toBeNull();
    expect(container.querySelector('.plugin-card-note')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('draws a plain action when the card waits for no fix', () => {
    renderCard({ card: { ...CHANGES_CARD, action: { ...CHANGES_CARD.action, text: 'View the proposal', isPrimary: false } } });

    expect(screen.getByRole('link', { name: 'View the proposal, LM Tape Echo' }).className).not.toContain('bg-primary');
  });

  it('withdraws nothing without a handler', () => {
    renderCard({ card: CHANGES_CARD, onWithdraw: 'nope' });

    expect(() => screen.getByRole('button', { name: 'Withdraw, LM Tape Echo' }).click()).not.toThrow();
  });

  it.each([null, undefined])('shows nothing for a card %p', card => {
    const { container } = renderCard({ card });

    expect(container.querySelector('.plugin-card')).toBeNull();
  });
});
