// Dependencies
import { useEffect, useState } from 'react';

// Services
import { CommunityService } from '../../../../services';

// Helpers
import { RequestHelper } from '../../../../helpers';

/**
 * Members found by a search.
 *
 * @typedef {Object} MemberList
 * @property {Object[]} members - Members, as the API gives them, the owner first.
 * @property {number | null} total - Members that match the search.
 * @property {boolean} hasLoaded - Whether the API answered once.
 * @property {boolean} isLoading - Whether a load waits for its answer.
 * @property {{ message: string, isUnreachable: boolean, detail: string } | null} failure - Why the
 *   last load failed.
 * @property {() => void} reload - Loads the list again.
 * @property {(member: Object) => void} replaceMember - Puts a member that the API changed in the
 *   list, in place of the former one.
 */

/**
 * Loads the members whose name or email holds the search, again on each change of the search.
 * The answer of a former search, when it comes late, is ignored.
 *
 * @param {Object} [params]
 * @param {string} [params.query=''] - The search; every member without one.
 * @returns {MemberList} The members and the state of their load.
 */
const useMembers = ({ query = '' } = {}) => {
  const [list, setList] = useState({ members: [], total: null });
  const [failure, setFailure] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [answered, setAnswered] = useState(null);

  useEffect(() => {
    // False once a later load starts or the page is left: the answer is then ignored
    let isCurrent = true;
    const load = { query, attempt };

    CommunityService.listMembers(query).then((answer) => {
      if (!isCurrent) return;

      const members = Array.isArray(answer?.data?.members) ? answer.data.members : [];
      const total = Number.isInteger(answer?.data?.total) ? answer.data.total : null;
      setList({ members, total });
      setFailure(null);
      setAnswered(load);
    }, (error) => {
      if (!isCurrent) return;

      setFailure(RequestHelper.readRequestFailure(error));
      setAnswered(load);
    });

    return () => {
      isCurrent = false;
    };
  }, [query, attempt]);

  const replaceMember = (member) => {
    if (typeof member?.id !== 'string') return;

    setList(current => ({
      ...current,
      members: current.members.map(listed => (listed?.id === member.id ? member : listed))
    }));
  };

  return {
    members: list.members,
    total: list.total,
    hasLoaded: answered !== null,
    isLoading: answered?.query !== query || answered?.attempt !== attempt,
    failure,
    reload: () => setAttempt(currentAttempt => currentAttempt + 1),
    replaceMember
  };
};

export default useMembers;
