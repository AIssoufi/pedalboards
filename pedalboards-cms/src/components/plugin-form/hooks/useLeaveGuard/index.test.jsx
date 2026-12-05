// Dependencies
import { act } from 'react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router';
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../../../test-utils';

// Hooks
import useLeaveGuard from './index';

// Renders the hook on a form page, with a link to the list, and gives the address of the router
const renderLeaveGuard = ({ when }) => {
  const result = {};
  const FormPage = () => {
    result.current = useLeaveGuard({ when });

    return <Link to="/plugins">Plugins</Link>;
  };
  const router = createMemoryRouter([
    { path: '/plugins/new', element: <FormPage /> },
    { path: '/plugins', element: <p>List</p> }
  ], { initialEntries: ['/plugins/new'] });
  render(<RouterProvider router={router} />);

  return { result, readPath: () => router.state.location.pathname };
};

const clickPluginsLink = () => act(() => {
  fireEvent.click(screen.getByRole('link', { name: 'Plugins' }));
});

// Sends the event that the browser sends before a reload, and tells whether the page cancelled it
const sendBeforeUnload = () => {
  const event = new window.Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);

  return event.defaultPrevented;
};

describe('useLeaveGuard', () => {
  it('holds a navigation away from a form with unsaved changes', async () => {
    const { result, readPath } = renderLeaveGuard({ when: true });

    await clickPluginsLink();

    expect(result.current.isAsking).toBe(true);
    expect(readPath()).toBe('/plugins/new');
  });

  it('stays on the form when the owner stays', async () => {
    const { result, readPath } = renderLeaveGuard({ when: true });
    await clickPluginsLink();

    await act(() => result.current.stay());

    expect(result.current.isAsking).toBe(false);
    expect(readPath()).toBe('/plugins/new');
  });

  it('goes on when the owner leaves', async () => {
    const { result, readPath } = renderLeaveGuard({ when: true });
    await clickPluginsLink();

    await act(() => result.current.leave());

    expect(readPath()).toBe('/plugins');
  });

  it('lets a form without changes go', async () => {
    const { result, readPath } = renderLeaveGuard({ when: false });

    await clickPluginsLink();

    expect(result.current.isAsking).toBe(false);
    expect(readPath()).toBe('/plugins');
  });

  it('asks the browser before a reload only with unsaved changes', () => {
    renderLeaveGuard({ when: true });

    expect(sendBeforeUnload()).toBe(true);
  });

  it.each([false, 'yes', undefined])('lets the browser reload for when %p', when => {
    renderLeaveGuard({ when });

    expect(sendBeforeUnload()).toBe(false);
  });

  it('ignores stay and leave while nothing waits', () => {
    const { result, readPath } = renderLeaveGuard({ when: true });

    expect(() => {
      result.current.stay();
      result.current.leave();
    }).not.toThrow();
    expect(readPath()).toBe('/plugins/new');
  });
});
