// Dependencies
import {
  useEffect, useId, useMemo, useRef, useState
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';

// Components
import BoardToast from '../../components/board-toast';
import InstallList from '../../components/install-list';
import DetailsBreadcrumb from '../../components/pedalboard-details/details-breadcrumb';
import SignalChain from '../../components/signal-chain';
import NotFound from '../not-found';
import BoardActions from './board-actions';
import BoardAuthor from './board-author';
import HiddenBoardBanner from './hidden-board-banner';
import HideBoardButton from './hide-board-button';
import HideBoardDialog from './hide-board-dialog';
import OtherBoards from './other-boards';
import ReportLink from '../../components/report-link';

// Hooks
import useLiveRegionText from '../../hooks/useLiveRegionText';
import usePluginsOfIds from '../../hooks/usePluginsOfIds';
import useBoardCopy from './hooks/useBoardCopy';
import useBoardHiding from './hooks/useBoardHiding';
import usePublicBoard from './hooks/usePublicBoard';

// Redux
import { loadAccount, selectAccount } from '../../redux/account/slice';

// Constants
import { LOADING_TEXT as PEDALS_LOADING_TEXT } from '../../components/signal-chain/constants';
import { PUBLIC_BOARD_PATHNAME } from '../../constants/routes';
import { ACCOUNT_STATUS, MEMBER_ROLES } from '../../redux/account/constants';
import {
  ABOUT_TITLE,
  BOARD_STATUSES,
  COPY_OUTCOMES,
  EMPTY_CHAIN_TEXT,
  FAILED_COPY_OUTCOMES,
  LINK_COPIED_MESSAGE,
  LINK_FAILED_TEXT,
  LINK_STATES,
  LOAD_ERROR_TEXT,
  LOADING_TEXT,
  PAGE_NAME,
  REPORT_TEXT,
  RETRY_TEXT
} from './constants';

// Utils
import { toChainSlots } from '../../components/signal-chain/utils';
import { toShownBoardName } from '../../redux/board/utils';
import { buildBoardMeta } from '../../utils/board-meta';
import { buildCanonicalUrl } from '../../utils/canonical-url';
import { buildPageTitle } from '../../utils/page-title';
import { buildPublicBoardPathname } from '../../utils/public-board-link';
import { buildSignInHref } from '../../utils/sign-in-link';
import { isNonBlankText } from '../../utils/text';
import { buildMissingNote, buildToastContents } from './utils';

// Style
import './style.scss';

// Title of the tab while the board loads
const LOADING_TITLE = buildPageTitle(PAGE_NAME);

// Heading that stands in for the name of the board until it is read, so that the focus waits for it
const PLACEHOLDER_HEADING = <h1 className="visually-hidden" tabIndex={-1}>{PAGE_NAME}</h1>;

// No pedal to read before the board is read
const NO_IDS = Object.freeze([]);

// Steps of the session before it is known, during which a missing board may still be the owner's
const PENDING_ACCOUNT_STATUSES = Object.freeze([ACCOUNT_STATUS.UNKNOWN, ACCOUNT_STATUS.LOADING]);

/**
 * Page of a public pedalboard, `/b/:slug`, for anyone with its link: its name, its author, its
 * chain read only, whose pedals link to their plugins, its description and the other public boards
 * of its author. The link of the page copies in one click; a signed-in member copies the board to
 * their account, and a signed-out visitor is asked to sign in first. A private, deleted or unknown
 * board shows the missing page, as does a board that the owner hid, to anyone but the owner. Under
 * the description, everyone may report the board by email, but the owner, who hides the board of
 * another member there with a reason (decision 0024, P8 and C3). A banner above
 * the board they hid gives the reason and shows it again. A visually hidden status region, which
 * enters the page empty and stays there, reads the waiting while the board loads, then while its
 * pedals do; when they fail to load, the chain offers to ask again. Must be rendered inside a
 * router and inside the Redux store.
 */
const PublicBoard = () => {
  const { slug = '' } = useParams();
  const dispatch = useDispatch();
  const { status: accountStatus, member } = useSelector(selectAccount);
  const isOwner = accountStatus === ACCOUNT_STATUS.SIGNED_IN && member?.role === MEMBER_ROLES.OWNER;
  const isAccountPending = PENDING_ACCOUNT_STATUSES.includes(accountStatus);
  const {
    status, board, reload, replaceBoard, isOwnerView
  } = usePublicBoard({ slug, isOwner });
  const hiding = useBoardHiding({ slug, onChanged: replaceBoard });
  const { copy, isCopying } = useBoardCopy();
  const pedalIds = useMemo(() => (board ? board.pedals.map(({ id }) => id) : NO_IDS), [board]);
  const {
    plugins, isLoading, loadingIds, hasFailed, missingIds, retry
  } = usePluginsOfIds(pedalIds);
  const chainRef = useRef(null);
  const aboutId = useId();
  // The time of the visit, from which the page tells when the board changed
  const [now] = useState(() => new Date());
  // What became of the copies of the link and of the board, with the slug of their board
  const [linkCopy, setLinkCopy] = useState(null);
  const [copiedSlug, setCopiedSlug] = useState(null);
  const [notice, setNotice] = useState(null);

  const pathname = buildPublicBoardPathname(slug) ?? PUBLIC_BOARD_PATHNAME;
  const toastContents = useMemo(() => buildToastContents(pathname), [pathname]);
  const linkState = linkCopy?.slug === slug ? linkCopy.state : null;
  // A board missing for anyone may be one that the owner hid: the page waits for the session
  const isMissing = status === BOARD_STATUSES.NOT_FOUND;
  const isNotFoundShown = isMissing && !isAccountPending;
  const isBoardWaiting = status === BOARD_STATUSES.LOADING || (isMissing && isAccountPending);
  const pedalsWaitingText = isLoading ? PEDALS_LOADING_TEXT : '';
  // The board loads from the first render: the region enters the page empty, then reads the waiting
  const statusText = useLiveRegionText({ text: isBoardWaiting ? LOADING_TEXT : pedalsWaitingText });

  useEffect(() => {
    if (accountStatus === ACCOUNT_STATUS.UNKNOWN) dispatch(loadAccount());
  }, [accountStatus, dispatch]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(buildCanonicalUrl(pathname));
      setLinkCopy({ slug, state: LINK_STATES.COPIED });
    } catch {
      // No clipboard, or a refused one: the visitor copies the address of the page
      setLinkCopy({ slug, state: LINK_STATES.FAILED });
    }
  };

  const copyBoard = async () => {
    const outcome = await copy(board);
    if (outcome === null) return;
    if (outcome === COPY_OUTCOMES.COPIED) setCopiedSlug(slug);
    setNotice(previous => ({ outcome, count: (previous?.count ?? 0) + 1, boardName: board?.name ?? '' }));
  };

  const retryPedals = () => {
    retry();
    // The button is gone with the failure: the chain, whose pedals load again, takes over
    chainRef.current?.focus();
  };

  const renderChainMessage = () => {
    // The chain says it by itself
    if (hasFailed) return null;

    const isChainEmpty = board.pedals.length === 0;
    return (
      <>
        {isChainEmpty && <p className="signal-chain-message">{EMPTY_CHAIN_TEXT}</p>}
        {missingIds.length > 0 && <p className="signal-chain-message">{buildMissingNote(missingIds.length)}</p>}
      </>
    );
  };

  // Under the description: the report link for everyone, but the owner on a board of another member
  const renderReportAction = () => {
    const isModerated = isOwnerView && !board.isOwnBoard;
    if (!isModerated) return <ReportLink text={REPORT_TEXT} name={toShownBoardName(board.name)} pathname={pathname} />;
    if (board.isHidden) return null;
    return <HideBoardButton changeCount={hiding.changeCount} onHide={hiding.openDialog} />;
  };

  const renderBoard = () => {
    const slots = toChainSlots({ pedals: board.pedals, plugins, loadingIds });
    const hasDescription = isNonBlankText(board.description);
    const hasHiddenBanner = isOwnerView && !board.isOwnBoard && board.isHidden;

    return (
      <>
        {hasHiddenBanner && (
          <HiddenBoardBanner
            reason={board.hiddenReason}
            isShowing={hiding.isShowing}
            error={hiding.showError}
            changeCount={hiding.changeCount}
            onShow={hiding.show}
          />
        )}
        <div className="public-board-head">
          <div className="public-board-title">
            <p className="public-board-eyebrow">{PAGE_NAME}</p>
            <h1 className="public-board-heading" tabIndex={-1}>{toShownBoardName(board.name)}</h1>
            <BoardAuthor name={board.authorName} meta={buildBoardMeta({ board, now })} />
          </div>
          <BoardActions
            accountStatus={accountStatus}
            signInHref={buildSignInHref(pathname)}
            isLinkCopied={linkState === LINK_STATES.COPIED}
            isCopying={isCopying}
            isCopied={copiedSlug === slug}
            onCopyLink={copyLink}
            onCopyBoard={copyBoard}
          />
        </div>
        <p className="visually-hidden" role="status">{linkState === LINK_STATES.COPIED ? LINK_COPIED_MESSAGE : ''}</p>
        <p className="public-board-error" role="alert">{linkState === LINK_STATES.FAILED ? LINK_FAILED_TEXT : ''}</p>
        <p className="visually-hidden" role="status">{hiding.message}</p>
        <SignalChain
          ref={chainRef}
          slots={slots}
          isReadOnly
          hasPedalLinks
          hasFailed={hasFailed}
          onRetry={retryPedals}
        >
          {renderChainMessage()}
        </SignalChain>
        <div className="public-board-panels">
          <div className="public-board-main-panel">
            <InstallList
              className="public-board-install"
              ids={pedalIds}
              plugins={plugins}
              missingIds={missingIds}
              isLoading={isLoading}
              hasFailed={hasFailed}
            />
            {hasDescription && (
              <section className="public-board-about" aria-labelledby={aboutId}>
                <h2 id={aboutId} className="public-board-about-title">{ABOUT_TITLE}</h2>
                <p className="public-board-description">{board.description.trim()}</p>
              </section>
            )}
            {renderReportAction()}
          </div>
          <OtherBoards authorName={board.authorName} boards={board.otherBoards} />
        </div>
      </>
    );
  };

  const renderContent = () => {
    if (status === BOARD_STATUSES.READY) return renderBoard();
    if (status === BOARD_STATUSES.FAILED) {
      return (
        <>
          {PLACEHOLDER_HEADING}
          <div className="public-board-failed">
            <p className="public-board-failed-text" role="alert">{LOAD_ERROR_TEXT}</p>
            <button type="button" className="public-board-retry" onClick={reload}>{RETRY_TEXT}</button>
          </div>
        </>
      );
    }
    // The status region of the page reads the waiting
    return (
      <>
        {PLACEHOLDER_HEADING}
        <p className="public-board-loading">{LOADING_TEXT}</p>
      </>
    );
  };

  // The region stays in the page beside the missing page too, so that the board of the next slug
  // changes the text of a region already there rather than one born with its text
  return (
    <>
      <p className="visually-hidden" role="status">{statusText}</p>
      {isNotFoundShown ? <NotFound /> : (
        <div className="public-board-page">
          <title>{board ? buildPageTitle(toShownBoardName(board.name)) : LOADING_TITLE}</title>
          <link rel="canonical" href={buildCanonicalUrl(pathname)} />
          <DetailsBreadcrumb title={PAGE_NAME} />
          {renderContent()}
          <BoardToast
            notice={notice}
            boardName={notice?.boardName}
            contents={toastContents}
            failedOutcomes={FAILED_COPY_OUTCOMES}
            onDismiss={() => setNotice(null)}
          />
          {hiding.dialog && (
            <HideBoardDialog
              reason={hiding.dialog.reason}
              isBusy={hiding.dialog.isBusy}
              error={hiding.dialog.error}
              onReasonChange={hiding.changeReason}
              onConfirm={hiding.hide}
              onCancel={hiding.cancel}
            />
          )}
        </div>
      )}
    </>
  );
};

export default PublicBoard;
