// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import BoardActions from '.';

// Constants
import { ACCOUNT_STATUS } from '../../../redux/account/constants';

const SIGN_IN_HREF = '/signin?next=%2Fb%2Fk7mq2x9pa4re';

/**
 * Renders the actions inside a router, with spies for their handlers.
 *
 * @param {Object} [props] - Props of the actions.
 * @returns {{ onCopyLink: Function, onCopyBoard: Function }} The spies.
 */
const renderActions = (props = {}) => {
  const handlers = { onCopyLink: vi.fn(), onCopyBoard: vi.fn() };
  render(<BoardActions signInHref={SIGN_IN_HREF} {...handlers} {...props} />, { wrapper: MemoryRouter });
  return handlers;
};

describe('BoardActions', () => {
  it('copies the link, then says it is copied', () => {
    const { onCopyLink } = renderActions({ accountStatus: ACCOUNT_STATUS.SIGNED_OUT });

    fireEvent.click(screen.getByRole('button', { name: 'Copy the link' }));

    expect(onCopyLink).toHaveBeenCalledTimes(1);
  });

  it('reads "Link copied" once the link is copied', () => {
    renderActions({ isLinkCopied: true });

    expect(screen.getByRole('button', { name: 'Link copied' })).toBeDefined();
  });

  it('offers a signed-in member to copy the board', () => {
    const { onCopyBoard } = renderActions({ accountStatus: ACCOUNT_STATUS.SIGNED_IN });

    fireEvent.click(screen.getByRole('button', { name: 'Copy to my pedalboards' }));

    expect(onCopyBoard).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it.each([
    [{ isCopying: true }, 'Copying…'],
    [{ isCopied: true }, 'Copied']
  ])('marks the copy %j as disabled, and ignores its clicks', (state, name) => {
    const { onCopyBoard } = renderActions({ accountStatus: ACCOUNT_STATUS.SIGNED_IN, ...state });

    const button = screen.getByRole('button', { name });
    fireEvent.click(button);

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(onCopyBoard).not.toHaveBeenCalled();
  });

  it('asks a signed-out visitor to sign in, then come back', () => {
    renderActions({ accountStatus: ACCOUNT_STATUS.SIGNED_OUT });

    expect(screen.getByRole('link', { name: 'Sign in to copy it' }).getAttribute('href')).toBe(SIGN_IN_HREF);
    expect(screen.queryByRole('button', { name: 'Copy to my pedalboards' })).toBeNull();
  });

  it.each([[ACCOUNT_STATUS.UNKNOWN], [ACCOUNT_STATUS.LOADING], [undefined], ['other']])('offers no copy while the session is %s', (accountStatus) => {
    renderActions({ accountStatus });

    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Copy the link']);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('offers no sign-in link without its address', () => {
    renderActions({ accountStatus: ACCOUNT_STATUS.SIGNED_OUT, signInHref: '' });

    expect(screen.queryByRole('link')).toBeNull();
  });

  it('ignores clicks without handlers', () => {
    render(<BoardActions accountStatus={ACCOUNT_STATUS.SIGNED_IN} />, { wrapper: MemoryRouter });

    screen.getAllByRole('button').forEach(button => fireEvent.click(button));

    expect(screen.getAllByRole('button')).toHaveLength(2);
  });
});
