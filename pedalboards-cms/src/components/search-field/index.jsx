// Dependencies
import { useId } from 'react';

// Components
import LineIcon from '../line-icon';

// Constants
import { LINE_ICONS } from '../line-icon/constants';
import { SEARCH_ICON_SIZE } from './constants';

// Style
import './style.scss';

/**
 * @typedef {object} SearchFieldProps
 * @property {string} [label=''] - Accessible name of the field, such as "Search the plugins".
 * @property {string} [placeholder=''] - Hint that tells the fields the search reads.
 * @property {string} [value=''] - Searched text, as typed.
 * @property {(text: string) => void} [onSearch] - Called with the text on each change.
 */

/**
 * Search field of a list of the admin, such as the plugins or the members, which searches as the
 * owner types. Escape, or the clear button of the browser, empties it.
 *
 * @param {SearchFieldProps} props - The text and the callback that searches it.
 * @returns {import('react').ReactElement} The field.
 */
const SearchField = ({
  label = '', placeholder = '', value = '', onSearch
}) => {
  const fieldId = useId();
  const text = typeof value === 'string' ? value : '';

  const handleChange = event => {
    if (typeof onSearch === 'function') onSearch(event.target.value);
  };

  return (
    <div className="search-field">
      <LineIcon path={LINE_ICONS.search} size={SEARCH_ICON_SIZE} />
      <label htmlFor={fieldId} className="visually-hidden">{label}</label>
      <input
        id={fieldId}
        type="search"
        value={text}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={handleChange}
      />
    </div>
  );
};

export default SearchField;
