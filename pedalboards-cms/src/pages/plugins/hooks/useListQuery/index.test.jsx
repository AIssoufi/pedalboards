// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Utils
import { render } from '../../../../test-utils';

// Hooks
import useListQuery from './index';

// Renders the hook on the last of the given addresses, and gives its last result, the address
// that the router shows and a function that goes back
const renderListQuery = (...initialEntries) => {
  const result = {};
  const Probe = () => {
    result.current = useListQuery();

    return null;
  };
  const router = createMemoryRouter([{ path: '*', element: <Probe /> }], {
    initialEntries: initialEntries.length > 0 ? initialEntries : ['/plugins']
  });
  render(<RouterProvider router={router} />);

  const readAddress = () => `${router.state.location.pathname}${router.state.location.search}`;
  const goBack = () => act(async () => {
    await router.navigate(-1);
  });

  return { result, readAddress, goBack };
};

describe('useListQuery', () => {
  it('reads the search and the page of the address', () => {
    const { result } = renderListQuery('/plugins?q=gate%20&page=2');

    expect(result.current).toMatchObject({ text: 'gate ', query: 'gate', page: 2 });
  });

  it('reads no search on the first page from a plain address', () => {
    const { result } = renderListQuery();

    expect(result.current).toMatchObject({ text: '', query: '', page: 1 });
  });

  it('reads the first page for a page that names none', () => {
    const { result } = renderListQuery('/plugins?page=last');

    expect(result.current.page).toBe(1);
  });

  it('searches from the first page, in place of the current address', async () => {
    const { result, readAddress, goBack } = renderListQuery('/elsewhere', '/plugins?page=3');

    act(() => result.current.search('ga'));
    act(() => result.current.search('gate '));

    expect(readAddress()).toBe('/plugins?q=gate+');
    expect(result.current).toMatchObject({ text: 'gate ', query: 'gate', page: 1 });

    // Back leaves the list at once, rather than replaying each letter typed
    await goBack();

    expect(readAddress()).toBe('/elsewhere');
  });

  it('keeps the plain address for a search of spaces', () => {
    const { result, readAddress } = renderListQuery('/plugins?q=gate');

    act(() => result.current.search('   '));

    expect(readAddress()).toBe('/plugins');
  });

  it('shows another page of the same search as a new entry of the history', async () => {
    const { result, readAddress, goBack } = renderListQuery('/plugins?q=gate');

    act(() => result.current.goToPage(2));

    expect(readAddress()).toBe('/plugins?q=gate&page=2');

    await goBack();

    expect(readAddress()).toBe('/plugins?q=gate');
  });

  it('replaces a page past the last one with the page given', () => {
    const { result, readAddress } = renderListQuery('/plugins?q=gate&page=9');

    act(() => result.current.replacePage(3));

    expect(readAddress()).toBe('/plugins?q=gate&page=3');
    expect(result.current.page).toBe(3);
  });

  it('empties the search and goes back to the first page', () => {
    const { result, readAddress } = renderListQuery('/plugins?q=fuzz&page=2');

    act(() => result.current.clearSearch());

    expect(readAddress()).toBe('/plugins');
    expect(result.current).toMatchObject({ text: '', query: '', page: 1 });
  });

  it('leaves the first page out of the address', () => {
    const { result, readAddress } = renderListQuery('/plugins?page=2');

    act(() => result.current.goToPage(1));

    expect(readAddress()).toBe('/plugins');
  });
});
