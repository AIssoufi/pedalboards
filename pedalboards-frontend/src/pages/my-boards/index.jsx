// Dependencies
import {
  useCallback, useEffect, useMemo, useRef, useState
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useNavigate } from 'react-router';

// Components
import ConfirmDialog from '../../components/confirm-dialog';
import BoardCard from './board-card';
import EmptyBoards from './empty-boards';
import ImportBanner from './import-banner';
import SignBoardDialog from './sign-board-dialog';

// Hooks
import usePluginsOfIds from '../../hooks/usePluginsOfIds';
import useBoardSigning from './hooks/useBoardSigning';
import useMemberBoards from './hooks/useMemberBoards';

// Redux
import { loadAccount, memberRenamed, selectAccount } from '../../redux/account/slice';
import { linkBoardToAccount, replaceBoard, selectBoard } from '../../redux/board/slice';

// Constants
import { ACCOUNT_STATUS } from '../../redux/account/constants';
import { BOARD_PATHNAME, MY_BOARDS_PATHNAME } from '../../constants/routes';
import {
  DELETE_TEXTS,
  EYEBROW_TEXT,
  ICON_VIEW_BOX,
  IMPORT_OUTCOMES,
  LIST_STATUSES,
  LOAD_ERROR_TEXT,
  LOADING_TEXT,
  MESSAGES,
  NEW_BOARD_TEXT,
  PAGE_NAME,
  PLUS_ICON_PATH,
  PLUS_ICON_SIZE,
  REPLACE_TEXTS,
  RETRY_TEXT
} from './constants';

// Utils
import { toShownBoardName } from '../../redux/board/utils';
import { buildPageTitle } from '../../utils/page-title';
import { pickFocusAfterRemoval } from '../../utils/removal-focus';
import { buildSignInHref } from '../../utils/sign-in-link';
import {
  buildCountText, hasUnsavedWork, isBoardToImport, isShownToPublic, pickPreviewIds
} from './utils';

// Style
import './style.scss';

// Title of the tab
const PAGE_TITLE = buildPageTitle(PAGE_NAME);

// Where a signed-out visitor goes: the sign-in page, which comes back here
const SIGN_IN_HREF = buildSignInHref(MY_BOARDS_PATHNAME);

// Selector of the delete buttons of the cards, one of which takes the focus after a deletion
const DELETE_BUTTON_SELECTOR = '.board-card-delete';

/**
 * My pedalboards, `/me/boards`: the pedalboards kept in the account of the signed-in member, each
 * on a card that opens it in the builder, makes it public or private, or deletes it after an
 * alert dialog. A member without a display name is offered to sign a board before it goes public.
 * A banner offers to add the board that the browser keeps, when the account lacks it, and opening
 * a board asks first when the builder holds changes that the account lacks. A
 * signed-out visitor goes to the sign-in page, which comes back here. Must be rendered inside a
 * router and inside the Redux store.
 */
const MyBoards = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { status: accountStatus, member } = useSelector(selectAccount);
  const browserBoard = useSelector(selectBoard);
  const isSignedIn = accountStatus === ACCOUNT_STATUS.SIGNED_IN;
  const hasDisplayName = member?.hasDisplayName === true;
  const {
    status, boards, busyIds, reload, toggleVisibility, removeBoard, importBoard
  } = useMemberBoards({ isEnabled: isSignedIn });
  const { plugins } = usePluginsOfIds(pickPreviewIds(boards));
  const pluginsById = useMemo(() => Object.fromEntries(plugins.map(plugin => [plugin._id, plugin])), [plugins]);
  // The time of the visit, from which the cards tell when each board changed
  const [now] = useState(() => new Date());
  const headingRef = useRef(null);
  const listRef = useRef(null);
  const newBoardRef = useRef(null);
  // Index of the card just deleted, whose neighbour takes the focus once the dialog is gone
  const removedIndexRef = useRef(null);
  const [isImportSkipped, setIsImportSkipped] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [deletion, setDeletion] = useState(null);
  const [pendingOpen, setPendingOpen] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleToggle = async (board) => {
    setError('');
    const isDone = await toggleVisibility(board);
    if (isDone === null) return;
    if (!isDone) {
      setError(MESSAGES.VISIBILITY_FAILED);
      return;
    }
    setMessage(`${toShownBoardName(board.name)} ${board.isPublic ? MESSAGES.MADE_PRIVATE : MESSAGES.MADE_PUBLIC}`);
  };

  const handleRenamed = useCallback(name => dispatch(memberRenamed(name)), [dispatch]);
  const boardSigning = useBoardSigning({ onRenamed: handleRenamed, onSigned: handleToggle });

  const isReady = status === LIST_STATUSES.READY;
  const browserBoardName = toShownBoardName(browserBoard.name);
  const showsImport = isReady && !isImportSkipped && isBoardToImport({ board: browserBoard, accountBoards: boards });

  useEffect(() => {
    if (accountStatus === ACCOUNT_STATUS.UNKNOWN) dispatch(loadAccount());
  }, [accountStatus, dispatch]);

  // Runs after each render: it waits for the one without the dialog, then finds the cards left
  useEffect(() => {
    const index = removedIndexRef.current;
    if (index === null || deletion !== null) return;

    removedIndexRef.current = null;
    const buttons = listRef.current?.querySelectorAll(DELETE_BUTTON_SELECTOR);
    pickFocusAfterRemoval({ buttons, index, fallback: newBoardRef.current })?.focus();
  });

  if (accountStatus === ACCOUNT_STATUS.SIGNED_OUT) return <Navigate to={SIGN_IN_HREF} replace />;

  // The builder shows a pedalboard of the account, or a new one without it
  const openInBuilder = (board) => {
    const payload = board ? { name: board.name, pedals: board.pedals, accountId: board.id } : undefined;
    dispatch(replaceBoard(payload));
    navigate(BOARD_PATHNAME);
  };

  const requestOpen = (board) => {
    if (hasUnsavedWork({ board: browserBoard, accountBoards: boards })) {
      setPendingOpen({ board });
      return;
    }
    openInBuilder(board);
  };

  // A board goes public at once, unless it would show no author: the member may sign it first
  const requestToggle = (board) => {
    const isGoingPublicUnsigned = !board.isPublic && !hasDisplayName;
    if (isGoingPublicUnsigned) {
      boardSigning.open(board);
      return;
    }
    handleToggle(board);
  };

  const confirmDelete = async () => {
    const { board } = deletion;
    const index = boards.findIndex(item => item.id === board.id);
    setDeletion({ board, isBusy: true, error: '' });
    const isGone = await removeBoard(board);
    if (!isGone) {
      setDeletion({ board, isBusy: false, error: DELETE_TEXTS.FAILED });
      return;
    }
    removedIndexRef.current = index;
    setDeletion(null);
    setMessage(`${toShownBoardName(board.name)} ${MESSAGES.DELETED}`);
  };

  const handleImport = async () => {
    setIsImporting(true);
    setImportError('');
    const { outcome, id } = await importBoard(browserBoard);
    setIsImporting(false);
    if (outcome !== IMPORT_OUTCOMES.IMPORTED) {
      setImportError(outcome === IMPORT_OUTCOMES.FULL ? MESSAGES.IMPORT_FULL : MESSAGES.IMPORT_FAILED);
      return;
    }
    dispatch(linkBoardToAccount(id));
    setMessage(`${browserBoardName} ${MESSAGES.IMPORTED}`);
    // The banner goes with its buttons: the heading keeps the focus in the page
    headingRef.current?.focus();
  };

  const skipImport = () => {
    setIsImportSkipped(true);
    headingRef.current?.focus();
  };

  const renderBoards = () => {
    if (status === LIST_STATUSES.FAILED) {
      return (
        <div className="my-boards-failed">
          <p className="my-boards-failed-text" role="alert">{LOAD_ERROR_TEXT}</p>
          <button type="button" className="my-boards-retry" onClick={reload}>{RETRY_TEXT}</button>
        </div>
      );
    }
    if (!isReady) return <p className="my-boards-loading">{LOADING_TEXT}</p>;
    if (boards.length === 0) return <EmptyBoards />;

    return (
      <ul ref={listRef} className="my-boards-list" aria-label={PAGE_NAME}>
        {boards.map(board => (
          <BoardCard
            key={board.id}
            board={board}
            pluginsById={pluginsById}
            now={now}
            isBusy={busyIds.includes(board.id)}
            onOpen={requestOpen}
            onToggleVisibility={requestToggle}
            onDelete={target => setDeletion({ board: target, isBusy: false, error: '' })}
          />
        ))}
      </ul>
    );
  };

  return (
    <div className="my-boards-page">
      <title>{PAGE_TITLE}</title>
      <meta name="robots" content="noindex" />
      <div className="my-boards-head">
        <div>
          <p className="my-boards-eyebrow">{EYEBROW_TEXT}</p>
          <h1 ref={headingRef} className="my-boards-heading" tabIndex={-1}>{PAGE_NAME}</h1>
          {isReady && <p className="my-boards-count">{buildCountText(boards)}</p>}
        </div>
        <button ref={newBoardRef} type="button" className="my-boards-new" onClick={() => requestOpen(null)}>
          <svg width={PLUS_ICON_SIZE} height={PLUS_ICON_SIZE} viewBox={ICON_VIEW_BOX} aria-hidden="true" focusable="false">
            <path d={PLUS_ICON_PATH} />
          </svg>
          {NEW_BOARD_TEXT}
        </button>
      </div>
      {showsImport && (
        <ImportBanner
          count={1}
          isBusy={isImporting}
          error={importError}
          onSkip={skipImport}
          onImport={handleImport}
        />
      )}
      <p className="visually-hidden" role="status">{message}</p>
      <p className="my-boards-error" role="alert">{error}</p>
      {renderBoards()}
      {deletion && (
        <ConfirmDialog
          title={`${DELETE_TEXTS.TITLE_START} ${toShownBoardName(deletion.board.name)}?`}
          description={isShownToPublic(deletion.board) ? DELETE_TEXTS.PUBLIC_DESCRIPTION : DELETE_TEXTS.PRIVATE_DESCRIPTION}
          cancelText={DELETE_TEXTS.CANCEL}
          confirmText={DELETE_TEXTS.CONFIRM}
          busyText={DELETE_TEXTS.BUSY}
          isDanger
          isBusy={deletion.isBusy}
          error={deletion.error}
          onConfirm={confirmDelete}
          onCancel={() => setDeletion(null)}
        />
      )}
      {boardSigning.signing && (
        <SignBoardDialog
          name={boardSigning.signing.name}
          isBusy={boardSigning.signing.isBusy}
          error={boardSigning.signing.error}
          onNameChange={boardSigning.changeName}
          onConfirm={boardSigning.confirm}
          onCancel={boardSigning.cancel}
        />
      )}
      {pendingOpen && (
        <ConfirmDialog
          title={REPLACE_TEXTS.TITLE}
          description={`${browserBoardName} ${REPLACE_TEXTS.DESCRIPTION_END}`}
          cancelText={REPLACE_TEXTS.CANCEL}
          confirmText={REPLACE_TEXTS.CONFIRM}
          onConfirm={() => openInBuilder(pendingOpen.board)}
          onCancel={() => setPendingOpen(null)}
        />
      )}
    </div>
  );
};

export default MyBoards;
