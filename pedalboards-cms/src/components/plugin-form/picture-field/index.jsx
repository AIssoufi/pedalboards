// Dependencies
import { useId, useState } from 'react';

// Components
import LineIcon from '../../line-icon';

// Constants
import { LINE_ICONS } from '../../line-icon/constants';
import {
  PICTURE_ACCEPT, PICTURE_TITLE, PICTURE_TYPES_TEXT, UPLOAD_ICON_SIZE
} from './constants';

// Utils
import { readFirstFile, toPictureAction, toPictureHint } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} PictureFieldProps
 * @property {string} [id] - Id of the file input, which the form focuses on a problem.
 * @property {File|null} [picture=null] - Chosen file.
 * @property {boolean} [isNew=false] - Whether the form creates a plugin, which needs a picture.
 * @property {string} [error=''] - Problem of the picture, shown in place of the hint.
 * @property {(picture: File) => void} [onChange] - Called with a chosen or dropped file.
 */

/**
 * Field of the pedal picture: a zone that opens the file picker on a click and takes a dropped
 * file, with what it takes and, under it, the hint or the problem.
 *
 * @param {PictureFieldProps} props
 * @returns {import('react').ReactElement} The field.
 */
const PictureField = ({
  id, picture = null, isNew = false, error = '', onChange
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const titleId = useId();
  const typesId = useId();
  const noteId = useId();
  const hasError = typeof error === 'string' && error !== '';

  const choose = files => {
    const file = readFirstFile(files);
    if (file && typeof onChange === 'function') onChange(file);
  };

  const handleChange = event => {
    choose(event.target.files);
    // The same file chosen again after a save is a change again
    event.target.value = '';
  };

  const handleDragOver = event => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDrop = event => {
    event.preventDefault();
    setIsDragging(false);
    choose(event.dataTransfer?.files);
  };

  return (
    <section className="picture-field" aria-labelledby={titleId}>
      <h2 id={titleId} className="preview-card-title">
        {PICTURE_TITLE}
        {isNew && <span className="text-field-star" aria-hidden="true"> *</span>}
      </h2>
      <label
        className="picture-field-zone"
        data-dragging={isDragging}
        data-error={hasError}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <span className="picture-field-icon">
          <LineIcon path={LINE_ICONS.upload} size={UPLOAD_ICON_SIZE} />
        </span>
        <span className="picture-field-action">{toPictureAction({ picture, isNew })}</span>
        <span id={typesId} className="picture-field-types">{PICTURE_TYPES_TEXT}</span>
        <input
          id={id}
          type="file"
          className="visually-hidden"
          accept={PICTURE_ACCEPT}
          aria-labelledby={titleId}
          aria-describedby={`${typesId} ${noteId}`}
          aria-invalid={hasError}
          onChange={handleChange}
        />
      </label>
      <p id={noteId} className="text-field-note" data-error={hasError}>
        {hasError ? error : toPictureHint({ picture, isNew })}
      </p>
    </section>
  );
};

export default PictureField;
