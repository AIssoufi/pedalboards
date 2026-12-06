// Dependencies
import { useEffect, useState } from 'react';

// Services
import { SubmissionService } from '../../services';

// Helpers
import { RequestHelper } from '../../helpers';

/**
 * Plugins and proposals of the signed-in member, as the author space loads them.
 *
 * @typedef {Object} MyPluginsState
 * @property {Array<Object>} plugins - Plugins credited to the member, as the API gives them.
 * @property {Array<Object>} submissions - Their proposals that are not approved.
 * @property {boolean} hasLoaded - Whether an answer came, with the lists or with a failure.
 * @property {boolean} isLoading - Whether a load is on its way.
 * @property {{ message: string, isUnreachable: boolean, detail: string } | null} failure - Why the
 *   last load failed, or null.
 * @property {() => void} reload - Loads the lists again, such as after a withdrawal.
 */

/**
 * Keeps a list of an answer, or an empty one.
 *
 * @param {unknown} list - Value of the answer.
 * @returns {Array<Object>} The objects of the list.
 */
const toObjectList = list => (Array.isArray(list) ? list.filter(item => typeof item === 'object' && item !== null) : []);

/**
 * Loads the plugins credited to the signed-in member and their proposals, again on each reload.
 * An answer that comes after the page left, or after a later reload, is ignored.
 *
 * @returns {MyPluginsState} The lists, the state of the load and the reload.
 */
const useMyPlugins = () => {
  const [lists, setLists] = useState({ plugins: [], submissions: [] });
  const [failure, setFailure] = useState(null);
  // Loads asked for, and the last one that answered
  const [attempt, setAttempt] = useState(0);
  const [answeredAttempt, setAnsweredAttempt] = useState(-1);

  useEffect(() => {
    // False once a later load starts or the page is left: the answer is then ignored
    let isCurrent = true;

    SubmissionService.getMyPlugins().then((answer) => {
      if (!isCurrent) return;

      setLists({ plugins: toObjectList(answer?.data?.plugins), submissions: toObjectList(answer?.data?.submissions) });
      setFailure(null);
      setAnsweredAttempt(attempt);
    }, (error) => {
      if (!isCurrent) return;

      setFailure(RequestHelper.readRequestFailure(error));
      setAnsweredAttempt(attempt);
    });

    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  return {
    plugins: lists.plugins,
    submissions: lists.submissions,
    hasLoaded: answeredAttempt >= 0,
    isLoading: answeredAttempt !== attempt,
    failure,
    reload: () => setAttempt(currentAttempt => currentAttempt + 1)
  };
};

export default useMyPlugins;
