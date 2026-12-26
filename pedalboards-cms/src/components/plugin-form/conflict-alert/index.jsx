// Dependencies
import { Link } from 'react-router';

// Components
import FormAlert from '../form-alert';

// Constants
import { CONFLICT_TEXTS } from '../constants';

// Utils
import { toEditPluginPath } from '../../../utils/admin-paths';

/**
 * @typedef {object} ConflictAlertProps
 * @property {string} [conflictId=''] - Id that the name of the new plugin gives, and that another
 *   plugin has.
 */

/**
 * Alert of a new plugin whose name gives the id of another, with a link to the form of that one.
 *
 * @param {ConflictAlertProps} props
 * @returns {import('react').ReactElement} The alert.
 */
const ConflictAlert = ({ conflictId = '' }) => (
  <FormAlert title={CONFLICT_TEXTS.title}>
    {CONFLICT_TEXTS.start}
    {' '}
    <code>{conflictId}</code>
    {CONFLICT_TEXTS.middle}
    {' '}
    <Link to={toEditPluginPath(conflictId)}>{CONFLICT_TEXTS.link}</Link>
    {CONFLICT_TEXTS.end}
  </FormAlert>
);

export default ConflictAlert;
