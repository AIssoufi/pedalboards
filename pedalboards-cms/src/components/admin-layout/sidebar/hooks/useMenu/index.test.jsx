// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../../../../test-utils';

// Hooks
import useMenu from '.';

// Renders the hook on a page, keeps its last result in `result.current`, and gives a function that
// moves it to another page
const renderMenu = () => {
  const result = {};
  const Probe = () => {
    result.current = useMenu();

    return null;
  };
  const router = createMemoryRouter([{ path: '*', element: <Probe /> }], {
    initialEntries: ['/plugins']
  });
  const view = render(<RouterProvider router={router} />);
  const goTo = path => act(() => router.navigate(path));

  return { result, goTo, unmount: view.unmount };
};

const pressKey = key => act(() => {
  document.dispatchEvent(new window.KeyboardEvent('keydown', { key }));
});

describe('useMenu', () => {
  it('starts closed', () => {
    const { result } = renderMenu();

    expect(result.current.isOpen).toBe(false);
  });

  it('opens on a toggle and closes on the next one', () => {
    const { result } = renderMenu();

    act(() => result.current.toggle());
    expect(result.current.isOpen).toBe(true);

    act(() => result.current.toggle());
    expect(result.current.isOpen).toBe(false);
  });

  it('closes on Escape only', () => {
    const { result } = renderMenu();
    act(() => result.current.toggle());

    pressKey('Enter');
    expect(result.current.isOpen).toBe(true);

    pressKey('Escape');
    expect(result.current.isOpen).toBe(false);
  });

  it('ignores Escape while closed', () => {
    const { result } = renderMenu();

    pressKey('Escape');

    expect(result.current.isOpen).toBe(false);
  });

  it('closes when the page changes, and opens on the new page with one toggle', async () => {
    const { result, goTo } = renderMenu();
    act(() => result.current.toggle());

    await goTo('/plugins/new');
    expect(result.current.isOpen).toBe(false);

    act(() => result.current.toggle());
    expect(result.current.isOpen).toBe(true);
  });

  it('stays closed when the page changes while it is closed', async () => {
    const { result, goTo } = renderMenu();

    await goTo('/plugins/new');

    expect(result.current.isOpen).toBe(false);
  });

  it('stops listening to the keyboard once unmounted', () => {
    const removeListener = vi.spyOn(document, 'removeEventListener');
    const { result, unmount } = renderMenu();
    act(() => result.current.toggle());

    unmount();

    expect(removeListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    removeListener.mockRestore();
  });
});
