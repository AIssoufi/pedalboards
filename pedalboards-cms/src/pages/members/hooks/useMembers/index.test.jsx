// Dependencies
import { act } from 'react';

// Services
import { CommunityService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';

// Hooks
import useMembers from '.';

const LEA = {
  id: 'member-lea', name: 'Léa Martin', role: 'author', status: 'active'
};
const TOM = {
  id: 'member-tom', name: 'Tom Becker', role: 'member', status: 'active'
};

// Renders the hook in a component and keeps its last result in `result.current`
const renderMembers = (params) => {
  const result = {};
  const Probe = ({ hookParams }) => {
    result.current = useMembers(hookParams);

    return null;
  };
  const view = render(<Probe hookParams={params} />);

  return { result, rerender: nextParams => view.rerender(<Probe hookParams={nextParams} />) };
};

describe('useMembers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads every member without a search', async () => {
    const listMembers = vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [LEA, TOM], total: 2 } });
    const { result } = renderMembers();

    expect(result.current).toMatchObject({ hasLoaded: false, isLoading: true, members: [] });

    await flushPromises();

    expect(listMembers).toHaveBeenCalledWith('');
    expect(result.current).toMatchObject({
      hasLoaded: true, isLoading: false, failure: null, members: [LEA, TOM], total: 2
    });
  });

  it('loads the members of each search, and ignores the answer of a former one', async () => {
    let answerFirst;
    const listMembers = vi.spyOn(CommunityService, 'listMembers')
      .mockReturnValueOnce(new Promise((resolve) => {
        answerFirst = resolve;
      }))
      .mockResolvedValue({ data: { members: [TOM], total: 1 } });
    const { result, rerender } = renderMembers({ query: 'l' });

    rerender({ query: 'tom' });
    await flushPromises();
    answerFirst({ data: { members: [LEA], total: 1 } });
    await flushPromises();

    expect(listMembers).toHaveBeenLastCalledWith('tom');
    expect(result.current.members).toEqual([TOM]);
  });

  it.each([
    ['no data', {}],
    ['values of other types', { data: { members: 'x', total: '2' } }],
    ['no answer', undefined]
  ])('reads an answer with %s as no member', async (title, answer) => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue(answer);
    const { result } = renderMembers();
    await flushPromises();

    expect(result.current).toMatchObject({ members: [], total: null, failure: null });
  });

  it('puts a changed member in place of the former one', async () => {
    vi.spyOn(CommunityService, 'listMembers').mockResolvedValue({ data: { members: [LEA, TOM], total: 2 } });
    const { result } = renderMembers();
    await flushPromises();

    act(() => result.current.replaceMember({ ...TOM, role: 'author' }));
    act(() => result.current.replaceMember(null));
    act(() => result.current.replaceMember({ id: 'member-unknown' }));

    expect(result.current.members).toEqual([LEA, { ...TOM, role: 'author' }]);
  });

  it('tells why the members could not load, and loads them again on reload', async () => {
    const listMembers = vi.spyOn(CommunityService, 'listMembers')
      .mockRejectedValueOnce(Object.assign(new Error('only the owner can do this'), { status: 403 }))
      .mockResolvedValue({ data: { members: [LEA], total: 1 } });
    const { result } = renderMembers();
    await flushPromises();

    expect(result.current.failure).toMatchObject({ message: 'only the owner can do this' });

    act(() => result.current.reload());
    await flushPromises();

    expect(listMembers).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ failure: null, members: [LEA] });
  });
});
