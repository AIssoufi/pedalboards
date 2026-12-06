// Dependencies
import { useCallback, useEffect, useState } from 'react';

// Services
import { AccountService, MemberService } from '../../../../services';

// Constants
import { LOAD_STATUSES } from '../../constants';

/**
 * Data of the account that the page shows, and where its reading stands.
 *
 * @typedef {Object} AccountData
 * @property {string} status - One of LOAD_STATUSES.
 * @property {import('../../../../services/member.service').MemberProfile | null} profile - Profile
 *   of the member, null until read.
 * @property {import('../../../../services/account.service').SignInMethod[]} methods - Their GitHub
 *   and Google accounts.
 * @property {() => void} reload - Reads the data again, after a failure.
 * @property {(profile: Object) => void} replaceProfile - Shows the profile that the API gave back.
 * @property {(methods: Object[]) => void} replaceMethods - Shows the sign-in methods left.
 */

/**
 * Reads the profile and the sign-in methods of the member together, once they are signed in. An
 * answer that comes after the page is left, or after another reading started, is ignored.
 *
 * @param {Object} params
 * @param {boolean} params.isEnabled - Whether the member is signed in, so that the data can be read.
 * @returns {AccountData} The data, and how to change it.
 */
const useAccountData = ({ isEnabled }) => {
  const [data, setData] = useState({ status: LOAD_STATUSES.LOADING, profile: null, methods: [] });
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    if (!isEnabled) return undefined;

    let isCurrent = true;
    Promise.all([MemberService.getProfile(), AccountService.listSignInMethods()])
      .then(([profile, methods]) => {
        if (!isCurrent) return;
        const hasProfile = typeof profile?.email === 'string';
        setData(hasProfile
          ? { status: LOAD_STATUSES.READY, profile, methods: Array.isArray(methods) ? methods : [] }
          : { status: LOAD_STATUSES.FAILED, profile: null, methods: [] });
      })
      .catch(() => {
        if (isCurrent) setData(previous => ({ ...previous, status: LOAD_STATUSES.FAILED }));
      });
    return () => {
      isCurrent = false;
    };
  }, [isEnabled, loadCount]);

  const reload = useCallback(() => {
    setData(previous => ({ ...previous, status: LOAD_STATUSES.LOADING }));
    setLoadCount(count => count + 1);
  }, []);

  const replaceProfile = useCallback((profile) => {
    if (typeof profile?.email !== 'string') return;
    setData(previous => ({ ...previous, profile }));
  }, []);

  const replaceMethods = useCallback((methods) => {
    if (!Array.isArray(methods)) return;
    setData(previous => ({ ...previous, methods }));
  }, []);

  return {
    ...data, reload, replaceProfile, replaceMethods
  };
};

export default useAccountData;
