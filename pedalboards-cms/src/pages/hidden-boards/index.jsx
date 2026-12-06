// Components
import { ApiUnreachable, RequestError } from '../../components';
import HiddenBoardRow from './hidden-board-row';

// Hooks
import useHiddenBoards from './hooks/useHiddenBoards';

// Constants
import {
  COLUMN_NAMES,
  EMPTY_TEXT,
  FOOTER_TEXT,
  LOADING_TEXT,
  PAGE_EYEBROW,
  PAGE_LEDE,
  PAGE_TITLE,
  TABLE_CAPTION,
  UNREACHABLE_DESCRIPTION
} from './constants';

// Utils
import { Env } from '../../utils';
import { toCountText, toHiddenBoardRows } from './utils';

// Style
import './style.scss';

/**
 * Hidden boards page of the owner (decision P11 of the accounts design): the public boards that
 * they hid, the last hidden first, with their author, the reason and the day, so that none stays
 * hidden by oversight. "Open" opens a board on the site, where "Show it again" is; the list loads
 * again when the owner comes back to it.
 *
 * @returns {import('react').ReactElement} The page.
 */
const HiddenBoards = () => {
  const {
    boards, total, hasLoaded, isLoading, failure, reload
  } = useHiddenBoards();
  const rows = toHiddenBoardRows({ boards, siteUrl: Env.get('frontend') });
  const isUnreachable = failure?.isUnreachable === true;
  const isEmpty = hasLoaded && failure === null && rows.length === 0;

  return (
    <div className="hidden-boards-page">
      <header className="hidden-boards-header">
        <p className="hidden-boards-eyebrow">{PAGE_EYEBROW}</p>
        <h1 tabIndex={-1}>{PAGE_TITLE}</h1>
        <p className="hidden-boards-lede">{PAGE_LEDE}</p>
      </header>
      {!hasLoaded && <p className="hidden-boards-loading" role="status">{LOADING_TEXT}</p>}
      {isUnreachable ? (
        <ApiUnreachable
          description={UNREACHABLE_DESCRIPTION}
          detail={failure.detail}
          isRetrying={isLoading}
          onRetry={reload}
        />
      ) : (
        <RequestError message={failure?.message ?? ''} />
      )}
      <section className="hidden-boards-card" aria-busy={isLoading}>
        {hasLoaded && (
          <div className="hidden-boards-toolbar">
            <span className="hidden-boards-count">{toCountText({ shown: rows.length, total })}</span>
          </div>
        )}
        <div className="hidden-boards-scroll">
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
              {rows.map(row => <HiddenBoardRow key={row.slug} row={row} />)}
            </tbody>
          </table>
        </div>
        {isEmpty && <p className="hidden-boards-empty">{EMPTY_TEXT}</p>}
      </section>
      <p className="hidden-boards-footer">{FOOTER_TEXT}</p>
    </div>
  );
};

export default HiddenBoards;
