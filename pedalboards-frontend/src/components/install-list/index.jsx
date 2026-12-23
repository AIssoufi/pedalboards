// Dependencies
import { useId } from 'react';

// Components
import InstallLine from './install-line';

// Constants
import {
  ERROR_TEXT, INSTALL_LIST_ID, INSTALL_LIST_TITLE, INTRO_TEXT, LOADING_TEXT
} from './constants';

// Utils
import { buildIncompleteText, findAwaitedIds, toInstallLines } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link InstallList}. `plugins`, `missingIds`, `isLoading` and `hasFailed` are what
 * `usePluginsOfIds` gives for the ids.
 *
 * @typedef {Object} InstallListProps
 * @property {Array<string>} [ids=[]] - Ids of the pedals of the chain, in its order, bypassed ones
 *   included. Nothing is shown without any.
 * @property {Array<Object>} [plugins=[]] - Plugins of the pedals, as the API gives them.
 * @property {Array<string>} [missingIds=[]] - Ids that the catalogue does not have.
 * @property {boolean} [isLoading=false] - Whether some pedals wait for their plugin.
 * @property {boolean} [hasFailed=false] - Whether some pedals failed to load: a sentence above the
 *   lines then says that the list leaves them out.
 * @property {Record<string, string>} [names={}] - Names of pedals that the page knows without their
 *   plugin, by id, such as one just added from the rack. Without its name, a pedal that failed to
 *   load is counted.
 * @property {string} [className=''] - Class added to the section, to place it and draw its panel.
 */

/**
 * Section of a pedalboard that says what to install to play its chain: one line per plugin, in the
 * order of the chain, with its systems, its price and its official page. It goes with the chain,
 * the visitor's own as a shared or a public one. The lines already there stay while a new pedal
 * loads, and the list is then busy; when that pedal fails to load, a sentence says that the list is
 * not complete. Without any line, a sentence replaces the list. The section takes four columns or
 * stacks its lines according to its own width.
 *
 * @param {InstallListProps} props
 */
const InstallList = ({
  ids = [],
  plugins = [],
  missingIds = [],
  isLoading = false,
  hasFailed = false,
  names = {},
  className = ''
}) => {
  const headingId = useId();
  if (ids.length === 0) return null;

  const lines = toInstallLines({ ids, plugins, missingIds });
  const hasList = lines.length > 0;
  const failedIds = hasFailed ? findAwaitedIds({ ids, plugins, missingIds }) : [];
  const isIncomplete = hasList && failedIds.length > 0;
  const waitingText = hasFailed ? ERROR_TEXT : LOADING_TEXT;

  return (
    <section id={INSTALL_LIST_ID} className={`install-list ${className}`.trim()} aria-labelledby={headingId}>
      <h2 id={headingId} className="install-list-title">{INSTALL_LIST_TITLE}</h2>
      {isIncomplete && (
        <p className="install-list-text install-list-incomplete">{buildIncompleteText({ ids: failedIds, names })}</p>
      )}
      <p className="install-list-text">{hasList ? INTRO_TEXT : waitingText}</p>
      {hasList && (
        // Safari takes a list without its bullets for plain text, unless it carries its role
        // eslint-disable-next-line jsx-a11y-x/no-redundant-roles -- see above
        <ul className="install-list-lines" role="list" aria-busy={isLoading}>
          {lines.map(({ id, ...line }) => <InstallLine key={id} {...line} />)}
        </ul>
      )}
    </section>
  );
};

export default InstallList;
