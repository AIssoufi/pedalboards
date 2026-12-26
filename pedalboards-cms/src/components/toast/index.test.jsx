// Dependencies
import { fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../test-utils';
import { applyStylesheets } from '../../test-utils/stylesheet';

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

describe('the look of Toast', () => {
  /**
   * Renders a toast with its styles.
   *
   * @param {Object} [props] - Props of the toast, besides its message.
   * @returns {CSSStyleDeclaration} The style of its live region, which places it.
   */
  const readPlace = (props = {}) => {
    applyStylesheets('components/toast/style.scss');
    renderToast({ message: 'Saved', ...props });

    return getComputedStyle(screen.getByRole('status'));
  };

  it.each([
    ['by default', {}],
    ['for a value that is not true', { isAboveParent: 'yes' }]
  ])('stands 24 px above the bottom of the window %s', (label, props) => {
    const { position, right, bottom } = readPlace(props);

    expect({ position, right, bottom }).toEqual({ position: 'fixed', right: '24px', bottom: '24px' });
  });

  it('stands 24 px above the whole height of its parent', () => {
    const { position, right, bottom } = readPlace({ isAboveParent: true });

    expect({ position, right, bottom })
      .toEqual({ position: 'absolute', right: '24px', bottom: 'calc(100% + 24px)' });
  });

  it('underlines its link at rest', () => {
    readPlace({ actionText: 'Back to the list', actionTo: '/plugins' });

    const { textDecoration, fontWeight } = getComputedStyle(screen.getByRole('link'));

    expect(textDecoration).toContain('underline');
    expect(fontWeight).toBe('600');
  });
});
