// Dependencies
import {
  useEffect, useId, useMemo, useState
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router';

// Components
import BoardToast from '../../components/board-toast';
import DetailsBreadcrumb from '../../components/pedalboard-details/details-breadcrumb';
import SignalChain from '../../components/signal-chain';
import NotFound from '../not-found';
import BoardActions from './board-actions';
import BoardAuthor from './board-author';
import OtherBoards from './other-boards';

// Hooks
import usePluginsOfIds from '../../hooks/usePluginsOfIds';
import useBoardCopy from './hooks/useBoardCopy';
import usePublicBoard from './hooks/usePublicBoard';

// Redux
import { loadAccount, selectAccount } from '../../redux/account/slice';

// Constants
import { PUBLIC_BOARD_PATHNAME } from '../../constants/routes';
import { ACCOUNT_STATUS } from '../../redux/account/constants';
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
  PEDALS_ERROR_TEXT,
  PEDALS_LOADING_TEXT,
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

/**
 * Page of a public pedalboard, `/b/:slug`, for anyone with its link: its name, its author, its
 * chain read only, whose pedals link to their plugins, its description and the other public boards
 * of its author. The link of the page copies in one click; a signed-in member copies the board to
 * their account, and a signed-out visitor is asked to sign in first. A private, deleted or unknown
 * board shows the missing page. Must be rendered inside a router and inside the Redux store.
 */
const PublicBoard = () => {
  const { slug = '' } = useParams();
  const dispatch = useDispatch();
  const { status: accountStatus } = useSelector(selectAccount);
  const { status, board, reload } = usePublicBoard(slug);
  const { copy, isCopying } = useBoardCopy();
  const pedalIds = useMemo(() => (board ? board.pedals.map(({ id }) => id) : NO_IDS), [board]);
  const { plugins, isLoading, hasFailed, missingIds } = usePluginsOfIds(pedalIds);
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

  useEffect(() => {
    if (accountStatus === ACCOUNT_STATUS.UNKNOWN) dispatch(loadAccount());
  }, [accountStatus, dispatch]);

  if (status === BOARD_STATUSES.NOT_FOUND) return <NotFound />;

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

  const renderChainMessage = (slots) => {
    if (hasFailed) return <p className="signal-chain-message" role="alert">{PEDALS_ERROR_TEXT}</p>;

    const isChainEmpty = board.pedals.length === 0;
    const isWaiting = slots.length === 0 && isLoading;
    return (
      <>
        {isChainEmpty && <p className="signal-chain-message">{EMPTY_CHAIN_TEXT}</p>}
        {isWaiting && <p className="signal-chain-message">{PEDALS_LOADING_TEXT}</p>}
        {missingIds.length > 0 && <p className="signal-chain-message">{buildMissingNote(missingIds.length)}</p>}
      </>
    );
  };

  const renderBoard = () => {
    const slots = toChainSlots({ pedals: board.pedals, plugins });
    const hasDescription = isNonBlankText(board.description);

    return (
      <>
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
        <SignalChain slots={slots} isReadOnly hasPedalLinks>
          {renderChainMessage(slots)}
        </SignalChain>
        <div className="public-board-panels">
          {hasDescription && (
            <section className="public-board-about" aria-labelledby={aboutId}>
              <h2 id={aboutId} className="public-board-about-title">{ABOUT_TITLE}</h2>
              <p className="public-board-description">{board.description.trim()}</p>
            </section>
          )}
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
    return (
      <>
        {PLACEHOLDER_HEADING}
        <p className="public-board-loading" role="status">{LOADING_TEXT}</p>
      </>
    );
  };

  return (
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
    </div>
  );
};

export default PublicBoard;
