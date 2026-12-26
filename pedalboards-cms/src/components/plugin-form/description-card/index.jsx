// Components
import FormCard from '../form-card';
import TextField from '../text-field';

// Constants
import { FIELD_IDS } from '../constants';
import { DESCRIPTION_CARD, DESCRIPTION_FIELDS } from './constants';

// Utils
import { toCharacterCount } from './utils';

// Style
import './style.scss';

/**
 * @typedef {object} DescriptionCardProps
 * @property {Partial<import('../utils').PluginFormValues>} [values={}] - Values of the form.
 * @property {Partial<import('../utils').PluginFormErrors>} [errors={}] - Problems to show.
 * @property {(params: { field: string, value: string }) => void} [onFieldChange] - Called with a
 *   changed field.
 */

/**
 * Card of the description, with the count of its characters, and of the author of the plugin.
 *
 * @param {DescriptionCardProps} props
 * @returns {import('react').ReactElement} The card.
 */
const DescriptionCard = ({ values = {}, errors = {}, onFieldChange }) => {
  // Gives the props of the text field of a value of the form
  const fieldProps = field => ({
    id: FIELD_IDS[field],
    value: values[field],
    error: errors[field],
    onChange: value => {
      if (typeof onFieldChange === 'function') onFieldChange({ field, value });
    },
    ...DESCRIPTION_FIELDS[field]
  });

  return (
    <FormCard title={DESCRIPTION_CARD.title} description={DESCRIPTION_CARD.description}>
      <TextField
        {...fieldProps('description')}
        isMultiline
        footer={<p className="description-card-count">{toCharacterCount(values.description)}</p>}
      />
      <div className="description-card-author">
        <TextField {...fieldProps('authorName')} />
        <TextField {...fieldProps('authorAvatarUrl')} type="url" isMono />
      </div>
    </FormCard>
  );
};

export default DescriptionCard;
