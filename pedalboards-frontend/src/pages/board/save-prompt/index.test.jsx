// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import SavePrompt from '.';

// Constants
import { KEEP_HERE_TEXT, NO_ACCOUNT_NOTE, SIGN_IN_TEXT } from './constants';

// Utils
import { applyStylesheets } from '../../../test-utils/stylesheet';

/**
 * Renders the prompt inside a router.
 *
 * @param {import('.').SavePromptProps} [props] - Props of the prompt.
 */
const renderPrompt = props => render(
  <MemoryRouter>
    <SavePrompt {...props} />
  </MemoryRouter>
);

describe('SavePrompt', () => {
  it('offers to sign in, which comes back to My pedalboards, or to keep the board here', () => {
    renderPrompt({ boardName: ' Funky wah rig ' });

    const dialog = screen.getByRole('dialog', { name: 'Keep this board everywhere' });
    expect(dialog.getAttribute('aria-describedby')).not.toBeNull();
    expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent)
      .toMatch(/^Sign in to find Funky wah rig on all your devices/);
    expect(screen.getByRole('link', { name: SIGN_IN_TEXT }).getAttribute('href')).toBe('/signin?next=%2Fme%2Fboards');
    expect(screen.getByRole('button', { name: KEEP_HERE_TEXT })).toBeDefined();
    expect(screen.getByText(NO_ACCOUNT_NOTE)).toBeDefined();
  });

  it('gives the focus to the sign-in link', () => {
    renderPrompt();

    expect(document.activeElement).toBe(screen.getByRole('link', { name: SIGN_IN_TEXT }));
  });

  it('draws its two actions as tall buttons, with the corners of their size', () => {
    applyStylesheets('pages/board/save-prompt/style.scss');
    renderPrompt();

    [
      screen.getByRole('link', { name: SIGN_IN_TEXT }),
      screen.getByRole('button', { name: KEEP_HERE_TEXT })
    ].forEach((action) => {
      const { height, borderRadius } = getComputedStyle(action);

      expect({ height, borderRadius }).toEqual({ height: '48px', borderRadius: '12px' });
    });
  });

  it('names a board without a name by the default name', () => {
    renderPrompt({ boardName: '  ' });

    expect(screen.getByText(/^Sign in to find My pedalboard on/)).toBeDefined();
  });

  it('calls its handlers', () => {
    const onKeepHere = vi.fn();
    const onClose = vi.fn();
    renderPrompt({ onKeepHere, onClose });

    fireEvent.click(screen.getByRole('button', { name: KEEP_HERE_TEXT }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onKeepHere).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders without props nor handlers', () => {
    renderPrompt();

    fireEvent.click(screen.getByRole('button', { name: KEEP_HERE_TEXT }));

    expect(screen.getByRole('dialog')).toBeDefined();
  });
});
