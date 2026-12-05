// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../test-utils';

// Hooks
import useSavedMessage from './index';

// Renders the hook on a page, and gives its last result and the router
const renderSavedMessage = entry => {
  const result = {};
  const Page = () => {
    result.current = useSavedMessage();

    return null;
  };
  const router = createMemoryRouter([{ path: '/plugins', element: <Page /> }], {
    initialEntries: [entry]
  });
  render(<RouterProvider router={router} />);

  return { result, router };
};

describe('useSavedMessage', () => {
  it('keeps the message that the navigation carried, then drops it from the history', () => {
    const { result, router } = renderSavedMessage({
      pathname: '/plugins', search: '?q=gate', state: { savedMessage: 'Gate deleted' }
    });

    expect(result.current[0]).toBe('Gate deleted');
    expect(router.state.location.state).toBeNull();
    expect(`${router.state.location.pathname}${router.state.location.search}`)
      .toBe('/plugins?q=gate');
  });

  it('changes the message, such as after a save on the page', () => {
    const { result } = renderSavedMessage('/plugins');

    expect(result.current[0]).toBe('');

    act(() => result.current[1]('Changes to Gate saved'));

    expect(result.current[0]).toBe('Changes to Gate saved');
  });

  it('shows the message of a later navigation, and keeps it across one without', async () => {
    const { result, router } = renderSavedMessage('/plugins');

    await act(() => router.navigate('/plugins', { state: { savedMessage: 'Reverb deleted' } }));

    expect(result.current[0]).toBe('Reverb deleted');

    await act(() => router.navigate('/plugins?page=2'));

    expect(result.current[0]).toBe('Reverb deleted');
  });

  it.each([{ savedMessage: 42 }, 'Gate deleted', null])('shows no message for %p', state => {
    const { result, router } = renderSavedMessage({ pathname: '/plugins', state });

    expect(result.current[0]).toBe('');
    expect(router.state.location.state).toEqual(state);
  });
});
