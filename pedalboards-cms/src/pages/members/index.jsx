// Dependencies
import { useState } from 'react';

// Components
import {
  ApiUnreachable, RequestError, SearchField, Toast
} from '../../components';
import MemberRow from './member-row';
import SuspendDialog from './suspend-dialog';

// Hooks
import useMemberChange from './hooks/useMemberChange';
import useMembers from './hooks/useMembers';

// Constants
import {
  COLUMN_NAMES,
  EMPTY_TEXT,
  FOOTER_TEXT,
  LOADING_TEXT,
  MAX_SEARCH_LENGTH,
  PAGE_EYEBROW,
  PAGE_LEDE,
  PAGE_TITLE,
  SEARCH_LABEL,
  SEARCH_PLACEHOLDER,
  TABLE_CAPTION,
  UNREACHABLE_DESCRIPTION
} from './constants';

// Utils
import { toCountText, toMemberRows } from './utils';

// Style
import './style.scss';

/**
 * Members page of the owner: the members whose name or email holds the search, with their role,
 * their boards and plugins and their status, and the actions that make a member an author, remove
 * that role, suspend a member or restore them. A suspension first asks for its reason in a window,
 * which stays open with the error when it fails. Each saved change shows in its row and in a toast.
 *
 * @returns {import('react').ReactElement} The page.
 */
const Members = () => {
  const [text, setText] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  // The member being suspended, with the action of their row, while the window asks for a reason
  const [suspension, setSuspension] = useState(null);
  const [reason, setReason] = useState('');
  const query = text.trim().slice(0, MAX_SEARCH_LENGTH);
  const {
    members, total, hasLoaded, isLoading, failure, reload, replaceMember
  } = useMembers({ query });
  const {
    change, changingId, failure: changeFailure, clearFailure
  } = useMemberChange();
  const rows = toMemberRows(members);
  const isUnreachable = failure?.isUnreachable === true;
  const isEmpty = hasLoaded && !isLoading && failure === null && rows.length === 0;
  const isSuspending = suspension !== null;
  // While the window is open, it tells why the suspension failed, rather than the page
  const pageChangeFailure = isSuspending ? undefined : changeFailure?.message;

  const saveChange = async ({ row, action, asked }) => {
    setToastMessage('');
    const changed = await change({ id: row.id, change: asked });
    if (!changed) return false;

    replaceMember(changed);
    setToastMessage(action.toast);
    return true;
  };

  const handleAction = async ({ row, action }) => {
    if (action.needsReason === true) {
      clearFailure();
      setReason('');
      setSuspension({ row, action });
      return;
    }
    await saveChange({ row, action, asked: action.change });
  };

  const handleSuspend = async () => {
    if (!isSuspending) return;

    const { row, action } = suspension;
    const isSaved = await saveChange({ row, action, asked: { ...action.change, reason: reason.trim() } });
    if (isSaved) setSuspension(null);
  };

  const handleSuspendCancel = () => {
    clearFailure();
    setSuspension(null);
  };

  const handleSearch = (nextText) => {
    clearFailure();
    setText(nextText);
  };

  return (
    <div className="members-page">
      <header className="members-header">
        <p className="members-eyebrow">{PAGE_EYEBROW}</p>
        <h1 tabIndex={-1}>{PAGE_TITLE}</h1>
        <p className="members-lede">{PAGE_LEDE}</p>
      </header>
      {!hasLoaded && <p className="members-loading" role="status">{LOADING_TEXT}</p>}
      {isUnreachable ? (
        <ApiUnreachable
          description={UNREACHABLE_DESCRIPTION}
          detail={failure.detail}
          isRetrying={isLoading}
          onRetry={reload}
        />
      ) : (
        <RequestError message={failure?.message ?? pageChangeFailure ?? ''} />
      )}
      <section className="members-card" aria-busy={isLoading}>
        <div className="members-toolbar">
          <SearchField label={SEARCH_LABEL} placeholder={SEARCH_PLACEHOLDER} value={text} onSearch={handleSearch} />
          {hasLoaded && <span className="members-count">{toCountText({ shown: rows.length, total })}</span>}
        </div>
        <div className="members-scroll">
          <table>
            <caption className="visually-hidden">{TABLE_CAPTION}</caption>
            <colgroup>
              {COLUMN_NAMES.map(name => <col key={name} />)}
            </colgroup>
            <thead>
              <tr>
                {COLUMN_NAMES.map(name => <th key={name} scope="col">{name}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <MemberRow key={row.id} row={row} isChanging={changingId === row.id} onAction={handleAction} />
              ))}
            </tbody>
          </table>
        </div>
        {isEmpty && <p className="members-empty">{EMPTY_TEXT}</p>}
      </section>
      <p className="members-footer">{FOOTER_TEXT}</p>
      <SuspendDialog
        isOpen={isSuspending}
        name={suspension?.row.name}
        reason={reason}
        isBusy={isSuspending && changingId === suspension.row.id}
        error={isSuspending ? changeFailure?.message : ''}
        onReasonChange={setReason}
        onConfirm={handleSuspend}
        onCancel={handleSuspendCancel}
      />
      <Toast message={toastMessage} onDismiss={() => setToastMessage('')} />
    </div>
  );
};

export default Members;
