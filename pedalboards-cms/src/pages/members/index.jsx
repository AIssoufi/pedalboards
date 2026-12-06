// Dependencies
import { useState } from 'react';

// Components
import {
  ApiUnreachable, RequestError, SearchField, Toast
} from '../../components';
import MemberRow from './member-row';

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
 * that role, suspend a member or restore them. Each saved change shows in its row and in a toast.
 *
 * @returns {import('react').ReactElement} The page.
 */
const Members = () => {
  const [text, setText] = useState('');
  const [toastMessage, setToastMessage] = useState('');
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

  const handleAction = async ({ row, action }) => {
    setToastMessage('');
    const changed = await change({ id: row.id, change: action.change });
    if (!changed) return;

    replaceMember(changed);
    setToastMessage(action.toast);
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
        <RequestError message={failure?.message ?? changeFailure?.message ?? ''} />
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
      <Toast message={toastMessage} onDismiss={() => setToastMessage('')} />
    </div>
  );
};

export default Members;
