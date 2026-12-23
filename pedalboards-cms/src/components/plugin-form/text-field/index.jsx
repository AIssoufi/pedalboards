// Dependencies
import { useId } from 'react';

// Style
import './style.scss';

/**
 * @typedef {object} TextFieldProps
 * @property {string} [id] - Id of the input, which the form focuses when the field has a problem;
 *   one of its own without it.
 * @property {string} [label=''] - Visible name of the field.
 * @property {string} [value=''] - Text of the field.
 * @property {(value: string) => void} [onChange] - Called with each new text.
 * @property {boolean} [isRequired=false] - Whether the field is required, which a star tells.
 * @property {string} [hint=''] - Help under the field.
 * @property {string} [error=''] - Problem of the field, shown in place of the hint.
 * @property {boolean} [isErrorAnnounced=false] - Whether screen readers read the problem out as
 *   soon as it shows.
 * @property {string} [placeholder=''] - Example in the empty field.
 * @property {boolean} [isMono=false] - Whether the text is code, such as a version or a URI.
 * @property {boolean} [isMultiline=false] - Whether the field takes several lines.
 * @property {string} [type='text'] - Type of a one-line input, such as url.
 * @property {import('react').ReactNode} [footer] - Line under the field, such as a count.
 */

/**
 * Field of the plugin form: its label, its input and, under it, its problem or its hint, which
 * the input names as its description.
 *
 * @param {TextFieldProps} props
 * @returns {import('react').ReactElement} The field.
 */
const TextField = ({
  id,
  label = '',
  value = '',
  onChange,
  isRequired = false,
  hint = '',
  error = '',
  isErrorAnnounced = false,
  placeholder = '',
  isMono = false,
  isMultiline = false,
  type = 'text',
  footer = null
}) => {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const hasError = error !== '';
  const note = hasError ? error : hint;
  const noteRole = hasError && isErrorAnnounced ? 'alert' : undefined;
  const noteId = note ? `${fieldId}-note` : undefined;
  const Control = isMultiline ? 'textarea' : 'input';
  const controlProps = isMultiline ? { rows: 5 } : { type };

  const handleChange = event => {
    if (typeof onChange === 'function') onChange(event.target.value);
  };

  return (
    <div className="text-field">
      <label htmlFor={fieldId} className="text-field-label">
        {label}
        {isRequired && <span className="text-field-star" aria-hidden="true"> *</span>}
      </label>
      <Control
        id={fieldId}
        className="text-field-control"
        data-mono={isMono}
        value={typeof value === 'string' ? value : ''}
        placeholder={placeholder}
        required={isRequired}
        aria-invalid={hasError}
        aria-describedby={noteId}
        onChange={handleChange}
        {...controlProps}
      />
      {note && (
        // The key renders the problem in an element of its own, which screen readers announce
        <p
          key={hasError ? 'error' : 'hint'}
          id={noteId}
          className="text-field-note"
          role={noteRole}
          data-error={hasError}
        >
          {note}
        </p>
      )}
      {footer}
    </div>
  );
};

export default TextField;
