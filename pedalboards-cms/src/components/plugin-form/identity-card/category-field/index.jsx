// Dependencies
import { useState } from 'react';

// Components
import LineIcon from '../../../line-icon';

// Constants
import { LINE_ICONS } from '../../../line-icon/constants';
import { ADD_KEYS, CATEGORY_PLACEHOLDER, REMOVE_ICON_SIZE } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} CategoryFieldProps
 * @property {string} [id] - Id of the input.
 * @property {string} [label=''] - Visible name of the field.
 * @property {string} [hint=''] - Help under the field.
 * @property {string} [error=''] - Problem of the categories, shown in place of the hint.
 * @property {string[]} [categories=[]] - Categories of the plugin, shown as chips.
 * @property {(text: string) => void} [onAdd] - Called with a typed text, which may hold several
 *   categories separated by commas.
 * @property {(category: string) => void} [onRemove] - Called with the category to remove.
 */

/**
 * Field of the categories: a chip for each, with a cross that removes it, and an input where Enter
 * or a comma adds the typed one. Backspace in the empty input removes the last chip, and the text
 * left when the field loses the focus is added.
 *
 * @param {CategoryFieldProps} props
 * @returns {import('react').ReactElement} The field.
 */
const CategoryField = ({
  id, label = '', hint = '', error = '', categories = [], onAdd, onRemove
}) => {
  const [draft, setDraft] = useState('');
  const chips = Array.isArray(categories) ? categories : [];
  const hasError = error !== '';
  const note = hasError ? error : hint;
  const noteId = note && id ? `${id}-note` : undefined;

  const add = () => {
    if (draft.trim() !== '' && typeof onAdd === 'function') onAdd(draft);
    setDraft('');
  };

  const remove = category => {
    if (typeof onRemove === 'function') onRemove(category);
  };

  const handleKeyDown = event => {
    const isAddKey = ADD_KEYS.includes(event.key);
    const removesLastChip = event.key === 'Backspace' && draft === '' && chips.length > 0;

    if (isAddKey) {
      event.preventDefault();
      add();
      return;
    }
    if (removesLastChip) remove(chips[chips.length - 1]);
  };

  return (
    <div className="category-field">
      <label htmlFor={id} className="text-field-label">{label}</label>
      <div className="category-field-box" data-error={hasError}>
        {chips.length > 0 && (
          <ul className="category-field-chips">
            {chips.map(category => (
              <li key={category} className="category-field-chip">
                <span className="category-field-name">{category}</span>
                <button
                  type="button"
                  aria-label={`Remove ${category}`}
                  onClick={() => remove(category)}
                >
                  <LineIcon path={LINE_ICONS.close} size={REMOVE_ICON_SIZE} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          id={id}
          type="text"
          value={draft}
          placeholder={CATEGORY_PLACEHOLDER}
          aria-invalid={hasError}
          aria-describedby={noteId}
          onChange={event => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={add}
        />
      </div>
      {note && <p id={noteId} className="text-field-note" data-error={hasError}>{note}</p>}
    </div>
  );
};

export default CategoryField;
