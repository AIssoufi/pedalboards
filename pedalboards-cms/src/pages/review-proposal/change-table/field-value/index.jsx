// Constants
import { EMPTY_FIELD_NAME } from './constants';
import { NONE_TEXT } from '../constants';
import { PAGE_SIDES } from '../open-page-link/constants';

// Style
import './style.scss';

/**
 * Props of FieldValue.
 *
 * @typedef {Object} FieldValueProps
 * @property {string} [text=''] - Value, as the table shows it; an empty text for an empty field.
 * @property {string} [side=PAGE_SIDES.proposed] - Side of the table, one of PAGE_SIDES.
 */

/**
 * Value of a field in the table of the changes, in the tinted box of its side. An empty field looks
 * the same on both sides, a dashed box that screen readers call "Empty field", so that it differs
 * from a value typed as "(none)".
 *
 * @param {FieldValueProps} props
 * @returns {import('react').ReactElement} The value.
 */
const FieldValue = ({ text = '', side = PAGE_SIDES.proposed }) => {
  if (text === '') {
    return (
      <span className="field-value field-value-empty">
        <span aria-hidden="true">{NONE_TEXT}</span>
        <span className="visually-hidden">{EMPTY_FIELD_NAME}</span>
      </span>
    );
  }

  const sideClass = side === PAGE_SIDES.now ? 'field-value-now' : 'field-value-proposed';
  return <span className={`field-value ${sideClass}`}>{text}</span>;
};

export default FieldValue;
