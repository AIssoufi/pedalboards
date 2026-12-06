// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';
import { toMemberRow } from '../utils';

// Components
import MemberRow from '.';

const TOM = toMemberRow({
  id: 'member-tom',
  name: 'Tom Becker',
  email: 'tom.becker@example.com',
  role: 'member',
  status: 'active',
  createdAt: '2026-11-12T12:00:00.000Z',
  boardCount: 7,
  pluginCount: 0
});

const renderRow = props => render(<table><tbody><MemberRow {...props} /></tbody></table>);

const readCells = container => Array.from(container.querySelectorAll('tr > *'), cell => cell.textContent);

describe('MemberRow', () => {
  it('shows the member, their role, counts and status, and their actions', () => {
    const { container } = renderRow({ row: TOM });

    expect(readCells(container)).toEqual([
      'TBTom Beckertom.becker@example.com, joined Nov 2026', 'Member', '7', '0', 'Active', 'Make authorSuspend'
    ]);
    expect(container.querySelector('th').getAttribute('scope')).toBe('row');
    expect(container.querySelector('.member-row-avatar').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('button', { name: 'Suspend, Tom Becker' }).getAttribute('data-danger')).toBe('true');
    expect(screen.getByRole('button', { name: 'Make author, Tom Becker' }).getAttribute('data-danger')).toBe('false');
  });

  it('gives the action clicked with its row', () => {
    const onAction = vi.fn();
    renderRow({ row: TOM, onAction });

    fireEvent.click(screen.getByRole('button', { name: 'Make author, Tom Becker' }));

    expect(onAction).toHaveBeenCalledWith({ row: TOM, action: TOM.roleAction });
  });

  it('keeps the button clicked, and its focus, when its action changes', () => {
    const { rerender } = renderRow({ row: TOM });
    const button = screen.getByRole('button', { name: 'Make author, Tom Becker' });
    button.focus();

    rerender(<table><tbody><MemberRow row={toMemberRow({ id: 'member-tom', name: 'Tom Becker', role: 'author' })} /></tbody></table>);

    expect(button.textContent).toBe('Remove author role');
    expect(document.activeElement).toBe(button);
  });

  it('marks a row whose change waits', () => {
    const { container } = renderRow({ row: TOM, isChanging: true });

    expect(container.querySelector('tr').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('button', { name: 'Suspend, Tom Becker' }).getAttribute('aria-disabled')).toBe('true');
  });

  it('shows no action on the owner', () => {
    const { container } = renderRow({ row: { ...TOM, isOwner: true, roleAction: null, statusAction: null } });

    expect(container.querySelector('.member-row-you').textContent).toBe('You');
    expect(container.querySelector('button')).toBeNull();
  });

  it('ignores a click without a callback', () => {
    renderRow({ row: TOM, onAction: 'change' });

    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Suspend, Tom Becker' }))).not.toThrow();
  });

  it('renders nothing without a row', () => {
    const { container } = renderRow({});

    expect(container.querySelector('tr')).toBeNull();
  });
});
