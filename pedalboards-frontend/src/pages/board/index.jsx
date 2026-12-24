// Dependencies
import {
  useEffect, useMemo, useRef, useState
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router';

// Components
import BoardHead from './board-head';
import BoardRack from './board-rack';
import ExportDialog from './export-dialog';
import InstallLink from './install-link';
import SavePrompt from './save-prompt';
import BoardToast from '../../components/board-toast';
import InstallList from '../../components/install-list';
import SelectedPedal from './selected-pedal';
import ShareDialog from './share-dialog';
import SignalChain from '../../components/signal-chain';

// Hooks
import useLiveRegionText from '../../hooks/useLiveRegionText';
import usePluginsOfIds from '../../hooks/usePluginsOfIds';
import useAccountSave from './hooks/useAccountSave';

// Redux
import { selectAccount } from '../../redux/account/slice';
import {
  moveBoardPedal,
  removeBoardPedal,
  renameBoard,
  replaceBoard,
  selectBoard,
  selectBoardPedalIds,
  toggleBoardPedal,
  togglePedalBypass
} from '../../redux/board/slice';

// Constants
import { ACCOUNT_STATUS } from '../../redux/account/constants';
import { BOARD_STORAGE_KEY } from '../../redux/board/constants';
import { BOARD_PATHNAME } from '../../constants/routes';
import { REMOVE_BUTTON_CLASS } from '../../components/signal-chain/chain-slot/constants';
import { LOADING_TEXT } from '../../components/signal-chain/constants';
import {
  BOARD_DIALOGS,
  EMPTY_OWN_TEXT,
  EMPTY_SHARED_TEXT,
  PAGE_NAME,
  FAILED_OUTCOMES,
  REMOVE_MISSING_TEXT,
  SAVE_OUTCOMES,
  SAVED_OUTCOMES,
  SHARED_PAGE_NAME,
  TOAST_CONTENTS
} from './constants';

// Utils
import { buildBoardLink, isBoardLink, parseBoardLink } from '../../utils/board-link';
import { buildCanonicalUrl } from '../../utils/canonical-url';
import { buildPageTitle } from '../../utils/page-title';
import { pickFocusAfterRemoval } from '../../utils/removal-focus';
import { writeStoredValue } from '../../utils/stored-value';
import {
  buildBoardExport, buildChainSummary, buildMissingNote, toBoardFileName
} from './utils';
import { toChainSlots } from '../../components/signal-chain/utils';

// Style
import './style.scss';

// Address of the page for search engines, the same whatever board a link shares
const CANONICAL_URL = buildCanonicalUrl(BOARD_PATHNAME);

/**
 * Pedalboard builder: the visitor names a board and chains pedals from the rack, then moves,
 * bypasses or removes them, and the browser keeps the board between visits, which the header
 * counts. Saving it keeps it in the account of a signed-in member; a signed-out visitor is offered
 * to sign in or to keep it in this browser. A pedal clicked in the chain shows in the side panel,
 * and a list says what to install to play the chain. The board exports as JSON and shares as a
 * link, such as `/board?name=Rig&chain=abgate,rkr-distortion~off`, which shows that chain read
 * only, without touching the visitor's own board, until the visitor copies it. A link edited by
 * hand degrades without a crash: invalid pedals are dropped, and those that the API does not know
 * are counted apart. While pedals load, the chain holds their places; when they fail to load, it
 * offers to ask again, and the board does not export until they are there. It renders inside a
 * router and inside the Redux store.
 */
const BoardPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const ownBoard = useSelector(selectBoard);
  const ownIds = useSelector(selectBoardPedalIds);
  const { status: accountStatus } = useSelector(selectAccount);
  const { save: saveToAccount, isSaving } = useAccountSave();
  const headingRef = useRef(null);
  const chainRef = useRef(null);
  // Id and index of the pedal just taken out, whose neighbour takes the focus once it is gone
  const removedSlotRef = useRef(null);
  const noticeCountRef = useRef(0);
  const [selectedId, setSelectedId] = useState(null);
  const [openDialog, setOpenDialog] = useState(null);
  const [notice, setNotice] = useState(null);
  // Titles of the pedals added from the rack, by id, which name one that then fails to load
  const [addedTitles, setAddedTitles] = useState({});

  const isShared = isBoardLink(searchParams);
  const search = searchParams.toString();
  const sharedBoard = useMemo(() => parseBoardLink(new URLSearchParams(search)), [search]);
  const board = isShared ? sharedBoard : ownBoard;
  const pedalIds = board.pedals.map(({ id }) => id);
  const {
    plugins, isLoading, loadingIds, hasFailed, missingIds, retry
  } = usePluginsOfIds(pedalIds);
  // The places of the pedals that load are in the chain alone: the rest of the page reads the others
  const chainSlots = toChainSlots({ pedals: board.pedals, plugins, loadingIds });
  const slots = chainSlots.filter(slot => !slot.isLoading);
  const knownPedals = board.pedals.filter(({ id }) => !missingIds.includes(id));
  const selectedSlot = slots.find(slot => slot.id === selectedId) ?? null;
  const selectedIndex = Math.max(chainSlots.indexOf(selectedSlot), 0);
  const hasInstallLines = slots.length > 0 || missingIds.length > 0;
  const pageName = isShared ? SHARED_PAGE_NAME : PAGE_NAME;
  // The pedals load from the first render: the region enters the page empty, then reads the waiting
  const statusText = useLiveRegionText({ text: isLoading ? LOADING_TEXT : '' });

  // Runs after each render: it waits for the one without the removed pedal, then finds the remove
  // buttons left
  useEffect(() => {
    const removedSlot = removedSlotRef.current;
    const isSlotGone = removedSlot !== null && !slots.some(slot => slot.id === removedSlot.id);
    if (!isSlotGone) return;

    removedSlotRef.current = null;
    const buttons = chainRef.current?.querySelectorAll(`.${REMOVE_BUTTON_CLASS}`);
    pickFocusAfterRemoval({ buttons, index: removedSlot.index, fallback: chainRef.current })?.focus();
  });

  const showNotice = (outcome) => {
    noticeCountRef.current += 1;
    setNotice({ outcome, count: noticeCountRef.current });
  };

  const handleRename = (name) => {
    dispatch(renameBoard(name));
    setNotice(null);
  };

  const keepInBrowser = () => {
    const isKept = writeStoredValue({ key: BOARD_STORAGE_KEY, value: ownBoard });
    showNotice(isKept ? SAVE_OUTCOMES.SAVED : SAVE_OUTCOMES.FAILED);
  };

  const handleSave = async () => {
    const isSignedIn = accountStatus === ACCOUNT_STATUS.SIGNED_IN;
    if (!isSignedIn) {
      setOpenDialog(BOARD_DIALOGS.SAVE_PROMPT);
      return;
    }

    const outcome = await saveToAccount(ownBoard);
    if (outcome) showNotice(outcome);
  };

  const handleKeepHere = () => {
    setOpenDialog(null);
    keepInBrowser();
  };

  // The shared board becomes the visitor's own, without the pedals that the API does not know
  const handleCopy = () => {
    dispatch(replaceBoard({ name: sharedBoard.name, pedals: knownPedals }));
    navigate(BOARD_PATHNAME);
    showNotice(SAVE_OUTCOMES.COPIED);
    // The button is gone with the link: the heading, which now names the visitor's board, takes over
    headingRef.current?.focus();
  };

  const handleRemove = (id) => {
    removedSlotRef.current = { id, index: slots.findIndex(slot => slot.id === id) };
    dispatch(removeBoardPedal(id));
  };

  const handleRackToggle = ({ id, title }) => {
    const isAdded = !ownIds.includes(id);
    dispatch(toggleBoardPedal(id));
    if (!isAdded) return;

    setSelectedId(id);
    setAddedTitles(previous => ({ ...previous, [id]: title }));
  };

  const handleRetry = () => {
    retry();
    // The button is gone with the failure: the chain, whose pedals load again, takes over
    chainRef.current?.focus();
  };

  const renderChainMessage = () => {
    // The chain says it by itself
    if (hasFailed) return null;

    const isEmpty = board.pedals.length === 0;
    const hasMissing = missingIds.length > 0;
    return (
      <>
        {isEmpty && <p className="signal-chain-message">{isShared ? EMPTY_SHARED_TEXT : EMPTY_OWN_TEXT}</p>}
        {hasMissing && (
          <div className="board-page-missing">
            <p className="signal-chain-message">{buildMissingNote({ count: missingIds.length, isShared })}</p>
            {!isShared && (
              <button
                type="button"
                className="board-page-missing-button"
                onClick={() => missingIds.forEach(id => dispatch(removeBoardPedal(id)))}
              >
                {REMOVE_MISSING_TEXT}
              </button>
            )}
          </div>
        )}
      </>
    );
  };

  const selectedPedal = <SelectedPedal slot={selectedSlot} index={selectedIndex} />;
  const installList = (
    <InstallList
      className="board-page-install"
      ids={pedalIds}
      plugins={plugins}
      missingIds={missingIds}
      isLoading={isLoading}
      hasFailed={hasFailed}
      names={addedTitles}
    />
  );

  return (
    <div className="board-page">
      <title>{buildPageTitle(pageName)}</title>
      <link rel="canonical" href={CANONICAL_URL} />
      <h1 ref={headingRef} className="visually-hidden" tabIndex={-1}>{pageName}</h1>
      <BoardHead
        name={board.name}
        summary={buildChainSummary(board.pedals)}
        isShared={isShared}
        ownPedalCount={ownIds.length}
        isSaved={SAVED_OUTCOMES.includes(notice?.outcome)}
        isSaving={isSaving}
        isExportDisabled={isLoading || hasFailed}
        onRename={handleRename}
        onExport={() => setOpenDialog(BOARD_DIALOGS.EXPORT)}
        onShare={() => setOpenDialog(BOARD_DIALOGS.SHARE)}
        onSave={handleSave}
        onCopy={handleCopy}
      />
      <p className="visually-hidden" role="status">{statusText}</p>
      <SignalChain
        ref={chainRef}
        slots={chainSlots}
        selectedId={selectedId}
        isReadOnly={isShared}
        hasFailed={hasFailed}
        onSelect={setSelectedId}
        onToggleBypass={id => dispatch(togglePedalBypass(id))}
        onMove={move => dispatch(moveBoardPedal(move))}
        onRemove={handleRemove}
        onRetry={handleRetry}
      >
        {renderChainMessage()}
        {!isShared && hasInstallLines && <InstallLink />}
      </SignalChain>
      {isShared ? (
        <div className="board-page-panels">
          {selectedPedal}
          {installList}
        </div>
      ) : (
        <div className="board-page-panels">
          <BoardRack boardIds={ownIds} onToggle={handleRackToggle} />
          <div className="board-page-side">
            {selectedPedal}
            {installList}
          </div>
        </div>
      )}
      {openDialog === BOARD_DIALOGS.SHARE && (
        <ShareDialog
          link={buildBoardLink({ origin: window.location.origin, name: board.name, pedals: knownPedals })}
          onClose={() => setOpenDialog(null)}
        />
      )}
      {openDialog === BOARD_DIALOGS.SAVE_PROMPT && (
        <SavePrompt boardName={ownBoard.name} onKeepHere={handleKeepHere} onClose={() => setOpenDialog(null)} />
      )}
      {openDialog === BOARD_DIALOGS.EXPORT && (
        <ExportDialog
          json={buildBoardExport({ name: board.name, slots })}
          fileName={toBoardFileName(board.name)}
          onClose={() => setOpenDialog(null)}
        />
      )}
      <BoardToast
        notice={notice}
        boardName={ownBoard.name}
        contents={TOAST_CONTENTS}
        failedOutcomes={FAILED_OUTCOMES}
        onDismiss={() => setNotice(null)}
      />
    </div>
  );
};

export default BoardPage;
