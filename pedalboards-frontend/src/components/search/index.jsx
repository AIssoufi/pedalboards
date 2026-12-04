// Dependencies
import { useId, useRef, useState } from 'react';

// Components
import SelectMenu from '../select-menu';

// Hooks
import useDebouncedCallback from './hooks/useDebouncedCallback';

// Constants
import { MAX_SEARCH_TEXT_LENGTH } from '../../constants/search';
import { SELECT_MENU_VARIANTS } from '../select-menu/constants';
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_FIELD_FIELD,
  SEARCH_FIELD_MENU_TITLE,
  SEARCH_FIELD_OPTIONS,
  SEARCH_FIELD_PREFIX,
  SEARCH_ICON_HANDLE_PATH,
  SEARCH_ICON_SIZE,
  SEARCH_ICON_VIEW_BOX,
  SEARCH_TEXT_NAME,
  SEARCH_VALUE_FIELD
} from './constants';

// Utils
import { isTextOfValue, toSearchField, toSearchText } from './utils';

// Style
import './style.scss';

/**
 * Props of {@link Search}.
 *
 * @typedef {Object} SearchProps
 * @property {string} [value=''] - Value of the filter of the URL, shown in the text field.
 * @property {string} [field] - Field of the filter of the URL, shown in the menu. Name when the
 *   menu lacks it.
 * @property {(formData: FormData) => void} [onSubmit] - Called with the `FormData` of the form,
 *   its `value` and `label` fields.
 */

/**
 * Search bar of the plugins: a text field and the menu of the field of the plugins it searches in
 * ("in name", "in brand", "in category"), which show the filter of the URL (`value` and `field`)
 * and follow it when it changes. Calls `onSubmit` with the data of the form on Enter, once the
 * typing in the text field pauses, and at once when another field is picked.
 *
 * @param {SearchProps} props - Props of the component.
 */
const Search = ({ value, field, onSubmit }) => {
  const formRef = useRef(null);
  const inputId = useId();
  const urlText = toSearchText(value);
  const urlField = toSearchField(field);
  const [text, setText] = useState(urlText);
  const [selectedField, setSelectedField] = useState(urlField);
  // The filter of the URL that the form shows, to tell when the URL shows another one
  const [shownFilter, setShownFilter] = useState({ text: urlText, field: urlField });

  // A filter link or the back button changes the filter of the URL: the form shows it, but keeps
  // the text as typed when it searches the same value, such as with a space at its end
  const hasNewUrlFilter = shownFilter.text !== urlText || shownFilter.field !== urlField;
  if (hasNewUrlFilter) {
    setShownFilter({ text: urlText, field: urlField });
    setSelectedField(urlField);
    if (!isTextOfValue({ text, value: urlText })) setText(urlText);
  }

  /**
   * Reads the form when it submits, never an event, which may be gone after the debounce delay.
   *
   * @param {Object} [params]
   * @param {string} [params.pickedField] - Field just picked in the menu, which its hidden field
   *   holds only after the next render.
   */
  const submitForm = ({ pickedField } = {}) => {
    const isSubmittable = formRef.current && typeof onSubmit === 'function';
    if (!isSubmittable) return;

    const formData = new FormData(formRef.current);
    if (pickedField) formData.set(SEARCH_FIELD_FIELD, pickedField);
    onSubmit(formData);
  };
  const { run: submitLater, cancel: cancelLaterSubmit } = useDebouncedCallback({
    callback: submitForm,
    delayMs: SEARCH_DEBOUNCE_MS
  });

  const handleFormSubmit = (event) => {
    event.preventDefault();
    // The search runs now, so the pause of the typing has nothing left to submit
    cancelLaterSubmit();
    submitForm();
  };

  const handleTextChange = (event) => {
    setText(event.target.value);
    submitLater();
  };

  // A field picked in the menu searches the text at once, typed or not
  const handleFieldChange = (pickedField) => {
    setSelectedField(pickedField);
    cancelLaterSubmit();
    submitForm({ pickedField });
  };

  return (
    <form
      ref={formRef}
      role="search"
      className="search"
      onSubmit={handleFormSubmit}
    >
      <label htmlFor={inputId} className="visually-hidden">{SEARCH_TEXT_NAME}</label>
      <div className="search-field">
        <svg
          className="search-icon"
          width={SEARCH_ICON_SIZE}
          height={SEARCH_ICON_SIZE}
          viewBox={SEARCH_ICON_VIEW_BOX}
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="11" cy="11" r="7" />
          <path d={SEARCH_ICON_HANDLE_PATH} />
        </svg>
        <input
          id={inputId}
          className="search-input"
          type="search"
          name={SEARCH_VALUE_FIELD}
          placeholder={SEARCH_TEXT_NAME}
          maxLength={MAX_SEARCH_TEXT_LENGTH}
          value={text}
          onChange={handleTextChange}
        />
      </div>
      <SelectMenu
        name={SEARCH_FIELD_FIELD}
        options={SEARCH_FIELD_OPTIONS}
        value={selectedField}
        onChange={handleFieldChange}
        title={SEARCH_FIELD_MENU_TITLE}
        label={SEARCH_FIELD_MENU_TITLE}
        triggerPrefix={SEARCH_FIELD_PREFIX}
        variant={SELECT_MENU_VARIANTS.CONTROL}
      />
    </form>
  );
};

export default Search;
