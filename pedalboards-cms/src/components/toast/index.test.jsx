// Dependencies
import { fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../test-utils';

// Components
import Toast from '.';

const renderToast = props => render(
  <MemoryRouter>
    <Toast {...props} />
  </MemoryRouter>
);

describe('Toast', () => {
  it('confirms a success in a live region, with a link that follows up', () => {
    renderToast({
      message: 'Changes to AutoFilter saved', actionText: 'Back to the list', actionTo: '/plugins'
    });

    expect(screen.getByRole('status').textContent).toContain('Changes to AutoFilter saved');
    expect(screen.getByRole('link', { name: 'Back to the list' }).getAttribute('href'))
      .toBe('/plugins');
  });

  it('closes with its dismiss button', () => {
    const onDismiss = vi.fn();
    renderToast({ message: 'Saved', onDismiss });

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it.each([
    ['without a text', { actionTo: '/plugins' }],
    ['without a path', { actionText: 'Back to the list' }]
  ])('shows no link %s', (label, props) => {
    renderToast({ message: 'Saved', ...props });

    expect(screen.queryByRole('link')).toBeNull();
  });

  it.each(['', undefined, 42])('keeps its live region empty for the message %p', message => {
    renderToast({ message });

    expect(screen.getByRole('status').innerHTML).toBe('');
  });

  it('ignores the dismiss button without a callback', () => {
    renderToast({ message: 'Saved', onDismiss: 'close' });

    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))).not.toThrow();
  });

  it('renders an empty live region without props', () => {
    renderToast({});

    expect(screen.getByRole('status').innerHTML).toBe('');
  });
});
