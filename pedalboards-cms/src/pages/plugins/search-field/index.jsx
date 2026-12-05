// Dependencies
import { useId } from 'react';

// Components
import LineIcon from '../../../components/line-icon';

// Constants
import { LINE_ICONS } from '../../../components/line-icon/constants';
import { SEARCH_ICON_SIZE, SEARCH_LABEL, SEARCH_PLACEHOLDER } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} SearchFieldProps
 * @property {string} [value=''] - Searched text, as typed.
 * @property {(text: string) => void} [onSearch] - Called with the text on each change.
 */

/**
 * Search field of the plugin list, which searches as the owner types. Escape, or the clear button
 * of the browser, empties it.
 *
 * @param {SearchFieldProps} props - The text and the callback that searches it.
 * @returns {import('react').ReactElement} The field.
 */
const SearchField = ({ value = '', onSearch }) => {
  const fieldId = useId();
  const text = typeof value === 'string' ? value : '';

  const handleChange = event => {
    if (typeof onSearch === 'function') onSearch(event.target.value);
  };

  return (
    <div className="search-field">
      <LineIcon path={LINE_ICONS.search} size={SEARCH_ICON_SIZE} />
      <label htmlFor={fieldId} className="visually-hidden">{SEARCH_LABEL}</label>
      <input
        id={fieldId}
        type="search"
        value={text}
        placeholder={SEARCH_PLACEHOLDER}
        autoComplete="off"
        spellCheck={false}
        onChange={handleChange}
      />
    </div>
  );
};

export default SearchField;
