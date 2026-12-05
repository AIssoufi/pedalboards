// Components
import LineIcon from '../../line-icon';

// Constants
import { LINE_ICONS } from '../../line-icon/constants';
import { ALERT_ICON_SIZE } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} FormAlertProps
 * @property {string} [title=''] - Bold first line, such as "This plugin already exists".
 * @property {import('react').ReactNode} [children] - What happened and what to do.
 */

/**
 * Red banner above the form that tells why it cannot be saved, read at once by screen readers.
 *
 * @param {FormAlertProps} props
 * @returns {import('react').ReactElement} The banner.
 */
const FormAlert = ({ title = '', children = null }) => (
  <div className="form-alert" role="alert">
    <span className="form-alert-icon">
      <LineIcon path={LINE_ICONS.warning} size={ALERT_ICON_SIZE} />
    </span>
    <div>
      {title && <p className="form-alert-title">{title}</p>}
      <p className="form-alert-text">{children}</p>
    </div>
  </div>
);

export default FormAlert;
