// Dependencies
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

// Components
import {
  ApiUnreachable, LineIcon, RequestError, Toast
} from '../../components';
import PluginCard from './plugin-card';
import WithdrawDialog from './withdraw-dialog';

// Hooks
import useMyPlugins from '../../hooks/useMyPlugins';
import useSavedMessage from '../../hooks/useSavedMessage';

// Constants
import { LINE_ICONS } from '../../components/line-icon/constants';
import { PROPOSE_PLUGIN_PATH } from '../../utils/admin-paths/constants';
import {
  EMPTY_TEXTS,
  FOOTER_TEXT,
  LIST_LABEL,
  LOADING_TEXT,
  PAGE_EYEBROW,
  PAGE_LEDE,
  PAGE_TITLE,
  PROPOSE_TEXT,
  UNREACHABLE_DESCRIPTION
} from './constants';

// Utils
import { Env } from '../../utils';
import { toPluginCards } from './utils';
import { toWithdrawnMessage } from './withdraw-dialog/utils';

// Style
import './style.scss';

/**
 * First page of the author space: the plugins of the member and their proposals, each with where
 * it stands and what the member can do with it, and the way to propose a plugin.
 *
 * @returns {import('react').ReactElement} The page.
 */
const MyPlugins = () => {
  const siteUrl = Env.get('frontend');
  const titleRef = useRef(null);
  const [withdrawal, setWithdrawal] = useState(null);
  const [withdrawCount, setWithdrawCount] = useState(0);
  const [toastMessage, setToastMessage] = useSavedMessage();
  const {
    plugins, submissions, hasLoaded, isLoading, failure, reload
  } = useMyPlugins();
  const cards = toPluginCards({ plugins, submissions });
  const isUnreachable = failure?.isUnreachable === true;
  const isEmpty = hasLoaded && !isLoading && failure === null && cards.length === 0;

  // Runs once the dialog closed on a withdrawal: the card of the button is gone, so the heading
  // takes the focus
  useEffect(() => {
    if (withdrawCount === 0) return;

    titleRef.current?.focus();
  }, [withdrawCount]);

  const handleWithdrawn = (withdrawn) => {
    setWithdrawal(null);
    setToastMessage(toWithdrawnMessage(withdrawn));
    setWithdrawCount(currentCount => currentCount + 1);
    reload();
  };

  return (
    <div className="my-plugins-page">
      <header className="my-plugins-header">
        <div>
          <p className="my-plugins-eyebrow">{PAGE_EYEBROW}</p>
          <h1 ref={titleRef} tabIndex={-1}>{PAGE_TITLE}</h1>
          <p className="my-plugins-lede">{PAGE_LEDE}</p>
        </div>
        <Link to={PROPOSE_PLUGIN_PATH} className="btn bg-primary my-plugins-propose">
          <LineIcon path={LINE_ICONS.plus} />
          {PROPOSE_TEXT}
        </Link>
      </header>
      {!hasLoaded && <p className="my-plugins-loading" role="status">{LOADING_TEXT}</p>}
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
      {cards.length > 0 && (
        <ul className="my-plugins-list" aria-label={LIST_LABEL} aria-busy={isLoading}>
          {cards.map(card => (
            <PluginCard key={card.key} card={card} siteUrl={siteUrl} onWithdraw={setWithdrawal} />
          ))}
        </ul>
      )}
      {isEmpty && (
        <section className="my-plugins-empty">
          <h2>{EMPTY_TEXTS.title}</h2>
          <p>{EMPTY_TEXTS.text}</p>
        </section>
      )}
      <p className="my-plugins-footer">{FOOTER_TEXT}</p>
      <WithdrawDialog
        withdrawal={withdrawal}
        onKeep={() => setWithdrawal(null)}
        onWithdrawn={handleWithdrawn}
      />
      <Toast message={toastMessage} onDismiss={() => setToastMessage('')} />
    </div>
  );
};

export default MyPlugins;
