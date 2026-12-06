// Dependencies
import { act } from 'react';

// Services
import { CommunityService } from '../../../../services';

// Utils
import { render } from '../../../../test-utils';

// Hooks
import useMemberChange from '.';

const TOM = {
  id: 'member-tom', name: 'Tom Becker', role: 'author', status: 'active'
};

// Renders the hook in a component and keeps its last result in `result.current`
const renderChange = () => {
  const result = {};
  const Probe = () => {
    result.current = useMemberChange();

    return null;
  };
  render(<Probe />);

  return result;
};

describe('useMemberChange', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the change and gives the changed member', async () => {
    const changeMember = vi.spyOn(CommunityService, 'changeMember').mockResolvedValue({ data: TOM });
    const result = renderChange();

    let member;
    await act(async () => {
      member = await result.current.change({ id: 'member-tom', change: { role: 'author' } });
    });

    expect(changeMember).toHaveBeenCalledWith({ id: 'member-tom', change: { role: 'author' } });
    expect(member).toEqual(TOM);
    expect(result.current).toMatchObject({ changingId: null, failure: null });
  });

  it('tells whose change waits, and sends one change at a time', async () => {
    let answer;
    const changeMember = vi.spyOn(CommunityService, 'changeMember').mockReturnValue(new Promise((resolve) => {
      answer = resolve;
    }));
    const result = renderChange();

    let first;
    act(() => {
      first = result.current.change({ id: 'member-tom', change: { status: 'suspended' } });
    });
    expect(result.current.changingId).toBe('member-tom');

    let second;
    await act(async () => {
      second = await result.current.change({ id: 'member-lea', change: { status: 'suspended' } });
    });
    expect(second).toBeNull();

    await act(async () => {
      answer({ data: TOM });
      await first;
    });
    expect(changeMember).toHaveBeenCalledTimes(1);
    expect(result.current.changingId).toBeNull();
  });

  it.each([{}, { data: null }, undefined])('gives no member for the answer %j', async (response) => {
    vi.spyOn(CommunityService, 'changeMember').mockResolvedValue(response);
    const result = renderChange();

    let member;
    await act(async () => {
      member = await result.current.change({ id: 'member-tom', change: { role: 'member' } });
    });

    expect(member).toBeNull();
  });

  it('keeps why a change failed, until it is cleared', async () => {
    vi.spyOn(CommunityService, 'changeMember').mockRejectedValue(
      Object.assign(new Error('the owner keeps their role and their status'), { status: 403 })
    );
    const result = renderChange();

    let member;
    await act(async () => {
      member = await result.current.change({ id: 'member-tom', change: { role: 'member' } });
    });

    expect(member).toBeNull();
    expect(result.current.failure).toMatchObject({ message: 'the owner keeps their role and their status' });

    act(() => result.current.clearFailure());
    expect(result.current.failure).toBeNull();
  });
});
