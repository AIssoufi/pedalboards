// Dependencies
import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router';

// Components
import { ApiUnreachable, PluginForm, RequestError } from '../../components';

// Hooks
import useSavedMessage from '../../hooks/useSavedMessage';

// Services
import { PedalboardService } from '../../services';

// Helpers
import { RequestHelper } from '../../helpers';

// Constants
import { FIELD_IDS } from '../../components/plugin-form/constants';
import {
  LOADING_TEXT, NO_PLUGIN_FAILURE, PAGE_TITLE, UNREACHABLE_DESCRIPTION
} from './constants';

// Utils
import { readSavedMessage } from '../../utils/saved-message';
import { readPlugin } from './utils';

// Style
import './style.scss';

/**
 * Page that edits the plugin of the route id: it loads the plugin, then fills the plugin form
 * with it. A new route id empties the page, then loads its plugin, and an answer for a previous
 * id is ignored. The message of a save that the navigation carries, such as the creation of the
 * plugin, shows in a toast once, then leaves the history, so that a reload does not show it again.
 * When the API gives no answer, a banner says so with "Try again"; once the plugin loads, its
 * name takes the focus from the banner that leaves.
 *
 * @returns {import('react').ReactElement} The page.
 */
const EditPlugin = () => {
  const { id } = useParams();
  const location = useLocation();
  const [plugin, setPlugin] = useState(null);
  const [failure, setFailure] = useState(null);
  // Tries to load the plugin of the route, and the last one that answered
  const [attempt, setAttempt] = useState(0);
  const [answeredAttempt, setAnsweredAttempt] = useState(0);
  // Whether the owner asked to try again, until the answer of that try comes
  const isRetryingRef = useRef(false);
  const [shownId, setShownId] = useState(id);
  const [savedMessage, setSavedMessage] = useSavedMessage();

  // A new route id empties the page during the render, so that the plugin of the previous id
  // never shows for a frame
  if (shownId !== id) {
    setShownId(id);
    setPlugin(null);
    setFailure(null);
    setSavedMessage(readSavedMessage(location.state));
  }

  useEffect(() => {
    if (!id) return undefined;

    // False once the route names another plugin or the page is left: the answer is then ignored
    let isRoutePlugin = true;

    PedalboardService.getPlugin(id)
      .then((response) => {
        if (!isRoutePlugin) return;

        const loadedPlugin = readPlugin(response);
        setPlugin(loadedPlugin);
        setFailure(loadedPlugin ? null : NO_PLUGIN_FAILURE);
        setAnsweredAttempt(attempt);
      }, (error) => {
        if (!isRoutePlugin) return;

        isRetryingRef.current = false;
        setFailure(RequestHelper.readRequestFailure(error));
        setAnsweredAttempt(attempt);
      });

    return () => {
      isRoutePlugin = false;
    };
  }, [id, attempt]);

  // The plugin of a try loaded: its name takes the focus from the banner that left
  useEffect(() => {
    const hasRetryAnswer = isRetryingRef.current && plugin !== null;
    if (!hasRetryAnswer) return;

    isRetryingRef.current = false;
    document.getElementById(FIELD_IDS.name)?.focus();
  }, [plugin]);

  const handleRetry = () => {
    isRetryingRef.current = true;
    setAttempt(currentAttempt => currentAttempt + 1);
  };

  if (plugin) {
    // The key mounts a new form for each plugin: the form reads its plugin once
    return <PluginForm key={plugin._id} plugin={plugin} savedMessage={savedMessage} />;
  }

  return (
    <div className="edit-plugin">
      <h1>{PAGE_TITLE}</h1>
      {failure === null && <p className="edit-plugin-loading" role="status">{LOADING_TEXT}</p>}
      {failure?.isUnreachable === true ? (
        <ApiUnreachable
          description={UNREACHABLE_DESCRIPTION}
          detail={failure.detail}
          isRetrying={attempt !== answeredAttempt}
          onRetry={handleRetry}
        />
      ) : (
        <RequestError message={failure?.message ?? ''} />
      )}
    </div>
  );
};

export default EditPlugin;
