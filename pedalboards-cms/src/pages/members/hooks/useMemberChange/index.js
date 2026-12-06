// Dependencies
import { useRef, useState } from 'react';

// Services
import { CommunityService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

/**
 * Changes the role or the status of a member, one change at a time, and keeps why the last one
 * failed.
 *
 * @returns {{
 *   change: (params: { id: string, change: Object }) => Promise<Object | null>,
 *   changingId: string | null,
 *   failure: { message: string, isUnreachable: boolean, detail: string } | null,
 *   clearFailure: () => void
 * }} The function that sends a change and gives the changed member, or null when it failed; the
 *   id of the member whose change waits for its answer; and why the last change failed.
 */
const useMemberChange = () => {
  const [changingId, setChangingId] = useState(null);
  const [failure, setFailure] = useState(null);
  // Set at once, before the render, so that a second click of the same render sends nothing
  const isChangingRef = useRef(false);

  const change = async (params) => {
    const { id, change: asked } = params ?? {};
    if (isChangingRef.current) return null;

    isChangingRef.current = true;
    setChangingId(id ?? '');
    setFailure(null);
    try {
      const answer = await CommunityService.changeMember({ id, change: asked });
      const member = answer?.data;

      return typeof member === 'object' && member !== null ? member : null;
    } catch (error) {
      setFailure(RequestHelper.readRequestFailure(error));

      return null;
    } finally {
      isChangingRef.current = false;
      setChangingId(null);
    }
  };

  return {
    change, changingId, failure, clearFailure: () => setFailure(null)
  };
};

export default useMemberChange;
